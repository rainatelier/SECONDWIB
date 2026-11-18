import db from './index.js'
import { CATEGORIES } from './needs.js'

const DAY = 86400000
const RANGES = { '7d': 7, '30d': 30, '90d': 90, all: null }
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

function makeBuckets(from, to) {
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

export function getDashboard(rangeKey) {
  const key = Object.hasOwn(RANGES, rangeKey) ? rangeKey : '30d'
  const to = todayPh()
  const from =
    key === 'all' ? (earliestDay.get().day ?? to) : addDays(to, -(RANGES[key] - 1))
  const length = diffDays(from, to) + 1

  const previousReported =
    key === 'all'
      ? null
      : rangeCount.get(addDays(from, -length), addDays(from, -1)).value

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

  return {
    range: { key, from, to, days: length },
    kpis: {
      reported: resolved + inProgress + pending,
      resolved,
      inProgress,
      pending,
      peopleAwaiting,
      previousReported,
    },
    byCategory,
    urgency,
    trend,
    topAreas: areaCounts.all(from, to),
    activity: recentActivity.all().map((row) => ({
      id: row.id,
      text: describeActivity(row),
      at: toIso(row.changed_at),
    })),
    generatedAt: new Date().toISOString(),
  }
}