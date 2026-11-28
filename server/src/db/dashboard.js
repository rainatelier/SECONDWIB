import db from './index.js'
import { listLoggedActivity } from './notifications.js'
import { CATEGORIES } from './needs.js'

const DAY = 86400000
const RANGES = {
  weekly: 7,
  monthly: 30,
  yearly: 365,
  '7d': 7,
  '30d': 30,
  '90d': 90,
  all: null,
}
const MAX_CUSTOM_DAYS = 1830
const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/
const IN_RANGE = "date(created_at, '+8 hours') BETWEEN ? AND ?"

const earliestDay = db.prepare(
  "SELECT MIN(date(created_at, '+8 hours')) AS day FROM needs"
)

const statusCounts = db.prepare(`
  SELECT status, COUNT(*) AS value, COALESCE(SUM(people_affected), 0) AS people
  FROM needs
  WHERE ${IN_RANGE}
  GROUP BY status
`)

const categoryCounts = db.prepare(`
  SELECT category,
         COUNT(*) AS reported,
         COALESCE(SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END), 0) AS resolved
  FROM needs
  WHERE ${IN_RANGE}
  GROUP BY category
`)

const urgencyCounts = db.prepare(`
  SELECT urgency, COUNT(*) AS value
  FROM needs
  WHERE status != 'Resolved' AND ${IN_RANGE}
  GROUP BY urgency
`)

const areaCounts = db.prepare(`
  SELECT barangay, COUNT(*) AS value
  FROM needs
  WHERE ${IN_RANGE}
  GROUP BY barangay
  ORDER BY value DESC, barangay
  LIMIT 5
`)

const areaTen = db.prepare(`
  SELECT barangay, COUNT(*) AS value
  FROM needs
  WHERE ${IN_RANGE}
  GROUP BY barangay
  ORDER BY value DESC, barangay
  LIMIT 10
`)

const resolveTime = db.prepare(`
  SELECT AVG(julianday(resolved_at) - julianday(created_at)) AS days
  FROM needs
  WHERE status = 'Resolved' AND resolved_at IS NOT NULL AND ${IN_RANGE}
`)

const rangeCount = db.prepare(
  `SELECT COUNT(*) AS value FROM needs WHERE ${IN_RANGE}`
)

const trendRows = db.prepare(`
  SELECT date(created_at, '+8 hours') AS created_day,
         date(resolved_at, '+8 hours') AS resolved_day
  FROM needs
  WHERE (date(created_at, '+8 hours') BETWEEN ? AND ?)
     OR (date(resolved_at, '+8 hours') BETWEEN ? AND ?)
`)

const recentActivity = db.prepare(`
  SELECT h.id, h.status, h.changed_at, n.id AS need_id, n.category, n.barangay, u.name AS actor
  FROM need_status_history h
  JOIN needs n ON n.id = h.need_id
  LEFT JOIN users u ON u.id = h.changed_by
  ORDER BY h.changed_at DESC, h.id DESC
  LIMIT 8
`)

const toDay = (ms) => new Date(ms).toISOString().slice(0, 10)
const dayMs = (day) => Date.parse(`${day}T00:00:00Z`)
const addDays = (day, count) => toDay(dayMs(day) + count * DAY)
const diffDays = (from, to) => Math.round((dayMs(to) - dayMs(from)) / DAY)
const todayPh = () => toDay(Date.now() + 8 * 3600000)
const toIso = (value) => `${value.replace(' ', 'T')}Z`

const label = (day) =>
  new Date(dayMs(day)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })

const monthLabel = (day) =>
  new Date(dayMs(day)).toLocaleDateString('en-US', {
    month: 'short',
    timeZone: 'UTC',
  })

function nextMonthStart(day) {
  const date = new Date(dayMs(day))
  return toDay(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1))
}

export function makeBuckets(from, to) {
  const length = diffDays(from, to) + 1
  const buckets = []

  if (length <= 14) {
    for (let day = from; day <= to; day = addDays(day, 1)) {
      buckets.push({ start: day, end: day, label: label(day), title: label(day) })
    }
    return buckets
  }

  if (length <= 70) {
    for (let start = from; start <= to; start = addDays(start, 7)) {
      const weekEnd = addDays(start, 6)
      const end = weekEnd < to ? weekEnd : to
      buckets.push({
        start,
        end,
        label: label(start),
        title: `${label(start)} – ${label(end)}`,
      })
    }
    return buckets
  }

  let cursor = `${from.slice(0, 7)}-01`
  while (cursor <= to) {
    const next = nextMonthStart(cursor)
    const lastDay = addDays(next, -1)
    buckets.push({
      start: cursor < from ? from : cursor,
      end: lastDay < to ? lastDay : to,
      label: monthLabel(cursor),
      title: `${monthLabel(cursor)} ${cursor.slice(0, 4)}`,
    })
    cursor = next
  }
  return buckets
}

function describeActivity(row) {
  const actor = row.actor ?? 'Someone'

  if (row.status === 'Reported') {
    return `${actor} reported a ${row.category.toLowerCase()} need in ${row.barangay}`
  }
  return `${actor} marked SW-${row.need_id} as ${row.status}`
}

function validDay(day) {
  return (
    DATE_FORMAT.test(String(day)) &&
    !Number.isNaN(dayMs(day)) &&
    toDay(dayMs(day)) === day
  )
}

function parseCustom(from, to) {
  if (!validDay(from) || !validDay(to)) {
    return { error: ['BAD_RANGE', 'Choose both dates.'] }
  }
  if (from > to) {
    return { error: ['BAD_RANGE', 'The start date must be before the end date.'] }
  }
  if (to > todayPh()) {
    return { error: ['BAD_RANGE', 'The end date cannot be in the future.'] }
  }
  if (diffDays(from, to) > MAX_CUSTOM_DAYS) {
    return { error: ['BAD_RANGE', 'Choose a range of 5 years or less.'] }
  }
  return { from, to }
}

export function getDashboard(rangeKey, customFrom, customTo) {
  let key = Object.hasOwn(RANGES, rangeKey) ? rangeKey : 'monthly'
  let to = todayPh()
  let from

  if (rangeKey === 'custom') {
    const custom = parseCustom(customFrom, customTo)
    if (custom.error) return custom
    key = 'custom'
    from = custom.from
    to = custom.to
  } else {
    from =
      key === 'all' ? (earliestDay.get().day ?? to) : addDays(to, -(RANGES[key] - 1))
  }

  const length = diffDays(from, to) + 1
  const previousFrom = addDays(from, -length)
  const previousTo = addDays(from, -1)
  const hasPrevious = key !== 'all'

  const previousReported = hasPrevious ? rangeCount.get(previousFrom, previousTo).value : null
  const previousResolved = hasPrevious
    ? (statusCounts.all(previousFrom, previousTo).find((row) => row.status === 'Resolved')
        ?.value ?? 0)
    : null

  const statusRows = statusCounts.all(from, to)
  const byStatus = Object.fromEntries(statusRows.map((row) => [row.status, row.value]))
  const resolved = byStatus.Resolved ?? 0
  const inProgress = byStatus['In Progress'] ?? 0
  const pending = (byStatus.Reported ?? 0) + (byStatus.Verified ?? 0)
  const peopleAwaiting = statusRows
    .filter((row) => row.status !== 'Resolved')
    .reduce((sum, row) => sum + row.people, 0)

  const categoryRows = categoryCounts.all(from, to)
  const byCategory = CATEGORIES.map((category) => {
    const row = categoryRows.find((item) => item.category === category)
    return {
      category,
      reported: row?.reported ?? 0,
      resolved: row?.resolved ?? 0,
    }
  })

  const urgencyRows = urgencyCounts.all(from, to)
  const urgency = ['High', 'Medium', 'Low'].map((level) => ({
    level,
    value: urgencyRows.find((row) => row.urgency === level)?.value ?? 0,
  }))

  const rows = trendRows.all(from, to, from, to)
  const trend = makeBuckets(from, to).map((bucket) => ({
    label: bucket.label,
    title: bucket.title,
    reported: rows.filter(
      (row) => row.created_day >= bucket.start && row.created_day <= bucket.end
    ).length,
    resolved: rows.filter(
      (row) =>
        row.resolved_day &&
        row.resolved_day >= bucket.start &&
        row.resolved_day <= bucket.end
    ).length,
  }))

  const averageDays = resolveTime.get(from, to).days

  return {
    range: { key, from, to, days: length },
    kpis: {
      reported: resolved + inProgress + pending,
      resolved,
      inProgress,
      pending,
      peopleAwaiting,
      previousReported,
      previousResolved,
    },
    avgResolveDays: averageDays === null ? null : Math.round(averageDays * 10) / 10,
    byCategory,
    urgency,
    trend,
    topAreas: areaCounts.all(from, to),
    areas: areaTen.all(from, to),
        activity: [
      ...recentActivity.all().map((row) => ({
        id: `need-${row.id}`,
        text: describeActivity(row),
        at: toIso(row.changed_at),
      })),
      ...listLoggedActivity(),
    ]
      .sort((a, b) => (a.at < b.at ? 1 : -1))
      .slice(0, 8),
    generatedAt: new Date().toISOString(),
  }
}