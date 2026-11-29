import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import {
  AllocationDonut,
  CategoryBars,
  DonationBars,
  StatusDonut,
  TrendLine,
} from '../../components/charts/Charts'
import { api } from '../../services/api'
import { formatTime, timeAgo } from '../../utils/format'
import './Dashboard.css'
import './DashboardMoney.css'

const RANGES = [
  ['weekly', 'Weekly'],
  ['monthly', 'Monthly'],
  ['yearly', 'Yearly'],
  ['custom', 'Custom'],
]

const RANGE_LABELS = {
  weekly: 'Last 7 days',
  monthly: 'Last 30 days',
  yearly: 'Last 12 months',
  custom: 'Custom range',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  all: 'All time',
}

const URGENCY_COLORS = {
  High: '#B3122B',
  Medium: '#E5A12B',
  Low: '#2FA36B',
}

const URGENCY_PILLS = {
  High: 'high',
  Medium: 'med',
  Low: 'low',
}

const OFFER_PILLS = {
  Pending: 'lt',
  Accepted: 'ok',
  Rejected: 'bad',
}

const AREA_COLORS = ['#D92B2B', '#EBDCDB', '#3A0A0E']
const CATEGORY_COLORS = ['#D92B2B', '#3A0A0E']

const NO_RESOURCES = { recentOffers: [] }

const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0)
const peso = (amount) => `₱${Number(amount || 0).toLocaleString('en-PH')}`

function dayOffset(offset) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function formatDay(day, withYear) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: withYear ? 'numeric' : undefined,
    timeZone: 'UTC',
  })
}

function trendUnit(days) {
  if (days <= 14) return 'Daily'
  if (days <= 70) return 'Weekly'
  return 'Monthly'
}

function deltaText(current, previous) {
  if (previous === null) return 'All time'
  if (previous === 0) return current > 0 ? '▲ new this period' : 'No change vs previous period'

  const change = Math.round(((current - previous) / previous) * 100)
  if (change > 0) return `▲ ${change}% vs previous period`
  if (change < 0) return `▼ ${Math.abs(change)}% vs previous period`
  return 'No change vs previous period'
}

function shortDate(value) {
  if (!value) return ''
  const text = String(value)
  const date = /^\d{4}-\d{2}-\d{2}$/.test(text)
    ? new Date(`${text}T00:00:00`)
    : new Date(`${text.replace(' ', 'T')}${/[Z+]/.test(text) ? '' : 'Z'}`)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function activityColor(text) {
  if (/accepted|resolved/i.test(text)) return '#2FA36B'
  if (/money|donation/i.test(text)) return '#D92B2B'
  if (/rejected|declined/i.test(text)) return '#B3122B'
  return '#3B82C4'
}

function Gauge({ value }) {
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const filled = circumference * value

  return (
    <svg viewBox="0 0 140 140" role="img" aria-label={`Resolution rate ${Math.round(value * 100)} percent`}>
      <circle cx="70" cy="70" r={radius} fill="none" stroke="#EBDCDB" strokeWidth="14" />
      <circle
        cx="70"
        cy="70"
        r={radius}
        fill="none"
        stroke="#2FA36B"
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray={`${filled.toFixed(2)} ${(circumference - filled).toFixed(2)}`}
        transform="rotate(-90 70 70)"
      />
      <text x="70" y="78" textAnchor="middle" fontSize="28" fontWeight="700" fill="#3A0A0E">
        {Math.round(value * 100)}%
      </text>
    </svg>
  )
}

function KpiCard({ tone, label, value, note, icon }) {
  return (
    <div className={`k ${tone}`}>
      <div className="t">{label}</div>
      <div className="ci">
        <Icon name={icon} />
      </div>
      <div className="n">{value}</div>
      <span className="sp">{note}</span>
    </div>
  )
}

function Empty({ children }) {
  return <div className="nod">{children}</div>
}

function Dashboard() {
  const [range, setRange] = useState('monthly')
  const [draft, setDraft] = useState(() => ({ from: dayOffset(-13), to: dayOffset(0) }))
  const [applied, setApplied] = useState(null)
  const [rangeError, setRangeError] = useState('')
  const [result, setResult] = useState({ query: null, data: null, error: '' })
  const [resources, setResources] = useState(null)
  const [communityTab, setCommunityTab] = useState('needs')

  const query =
    range === 'custom' && applied
      ? `custom&from=${applied.from}&to=${applied.to}`
      : range

  useEffect(() => {
    let ignore = false

    api
      .get(`/dashboard?range=${query}`)
      .then((data) => {
        if (!ignore) setResult({ query, data, error: '' })
      })
      .catch((err) => {
        if (!ignore) setResult({ query, data: null, error: err.message })
      })

    return () => {
      ignore = true
    }
  }, [query])

  useEffect(() => {
    let ignore = false

    api
      .get('/dashboard/resources')
      .then((data) => {
        if (!ignore) setResources(data)
      })
      .catch(() => {})

    return () => {
      ignore = true
    }
  }, [])

  const chooseRange = (key) => {
    setRangeError('')
    setRange(key)
    if (key === 'custom' && !applied) setApplied({ ...draft })
  }

  const applyCustom = () => {
    if (!draft.from || !draft.to) return setRangeError('Choose both dates.')
    if (draft.from > draft.to) return setRangeError('The start date must be before the end date.')
    if (draft.to > dayOffset(0)) return setRangeError('The end date cannot be in the future.')
    if ((Date.parse(draft.to) - Date.parse(draft.from)) / 86400000 > 1830) {
      return setRangeError('Choose a range of 5 years or less.')
    }

    setRangeError('')
    setApplied({ ...draft })
  }

  const loading = result.query !== query
  const { data, error } = result
  const res = resources ?? NO_RESOURCES
  const offers = res.recentOffers.slice(0, 3)

  const reported = data ? data.kpis.reported : 0
  const rate = data && reported ? data.kpis.resolved / reported : 0
  const previousRate =
    data && data.kpis.previousReported
      ? data.kpis.previousResolved / data.kpis.previousReported
      : 0
  const points = Math.round((rate - previousRate) * 100)

  return (
    <div className="dx">
      <div className="top">
        <div>
          <h1 className="pt">Dashboard</h1>
          <p className="ps">
            Overview of needs, donations and recovery progress
            {data && ` · Live · updated ${formatTime(data.generatedAt)}`}
          </p>
        </div>
        <Link className="btn" to="/admin/inventory">
          Open Inventory →
        </Link>
      </div>

      <div className="pbar">
        <div className="seg" role="group" aria-label="Date range">
          {RANGES.map(([key, name]) => (
            <button
              key={key}
              className={range === key ? 'on' : ''}
              aria-pressed={range === key}
              onClick={() => chooseRange(key)}
            >
              {name}
            </button>
          ))}
        </div>

        {range === 'custom' && (
          <span className="cr">
            <label className="sr" htmlFor="dash-from">
              From
            </label>
            <input
              type="date"
              id="dash-from"
              value={draft.from}
              max={dayOffset(0)}
              onChange={(event) => setDraft({ ...draft, from: event.target.value })}
            />
            <span>to</span>
            <label className="sr" htmlFor="dash-to">
              To
            </label>
            <input
              type="date"
              id="dash-to"
              value={draft.to}
              max={dayOffset(0)}
              onChange={(event) => setDraft({ ...draft, to: event.target.value })}
            />
            <button className="btn sm" onClick={applyCustom}>
              Apply
            </button>
          </span>
        )}

        {data && (
          <span className="pl2">
            {RANGE_LABELS[data.range.key]} · {formatDay(data.range.from, data.range.days > 300)} –{' '}
            {formatDay(data.range.to, data.range.days > 300)}
          </span>
        )}
        <span className="err" role="alert">
          {rangeError}
        </span>
      </div>

      {error && (
        <div className="form-error list-error" role="alert">
          {error}
        </div>
      )}
      {!data && !error && <p className="ps">Loading…</p>}

      {data && (
        <div className={loading ? 'dg is-loading' : 'dg'}>
          <div>
            <div className="kz">
              <div className="k big">
                <div className="t">Donations Received</div>
                <div className="ci">
                  <Icon name="banknote" />
                </div>
                <div className="n">{peso(data.money.period.received)}</div>
                <span className="sp">
                  {data.money.period.receivedCount} transactions ·{' '}
                  {deltaText(data.money.period.received, data.money.period.previousReceived)
                    .replace(' vs previous period', '')
                    .replace('▲ new this period', '▲ new')}
                </span>
                <hr />
                <div className="two">
                  <div>
                    <small>Distributed</small>
                    <b>{peso(data.money.period.distributed)}</b>
                    <span className="sp">
                      {data.money.period.share}% of received · {data.money.period.releases} releases
                    </span>
                  </div>
                  <div>
                    <small>Remaining</small>
                    <b>{peso(data.money.period.remaining)}</b>
                  </div>
                </div>
              </div>
              <KpiCard
                tone="blue"
                label="Total Reported"
                value={data.kpis.reported}
                note={deltaText(data.kpis.reported, data.kpis.previousReported)}
                icon="fileChart"
              />
              <KpiCard
                tone="green"
                label="Resolved Cases"
                value={data.kpis.resolved}
                note={`${pct(data.kpis.resolved, data.kpis.reported)}% resolution rate`}
                icon="circleCheck"
              />
              <KpiCard
                tone="amber"
                label="In-Progress Cases"
                value={data.kpis.inProgress}
                note={`${pct(data.kpis.inProgress, data.kpis.reported)}% being assisted`}
                icon="ellipsis"
              />
              <KpiCard
                tone="pink"
                label="Pending Cases"
                value={data.kpis.pending}
                note={`${pct(data.kpis.pending, data.kpis.reported)}% awaiting action`}
                icon="clock"
              />
            </div>

            <div className="r2">
              <div className="cd">
                <div className="hd">
                  <h3>Reported vs. Resolved Cases</h3>
                </div>
                {data.kpis.reported ? (
                  <CategoryBars data={data.byCategory} />
                ) : (
                  <Empty>No reports in this period.</Empty>
                )}
              </div>

              <div className="cd">
                <div className="hd">
                  <h3>Case Status Distribution</h3>
                </div>
                {data.kpis.reported ? (
                  <StatusDonut
                    total={data.kpis.reported}
                    data={[
                      { name: 'Pending', value: data.kpis.pending },
                      { name: 'In Progress', value: data.kpis.inProgress },
                      { name: 'Resolved', value: data.kpis.resolved },
                    ]}
                  />
                ) : (
                  <Empty>No reports in this period.</Empty>
                )}
              </div>
            </div>

            <div className="cd">
              <div className="hd">
                <h3>Report Trends</h3>
                <span className="sm2">{trendUnit(data.range.days)} · reported and resolved</span>
              </div>
              {data.trend.some((item) => item.reported || item.resolved) ? (
                <TrendLine data={data.trend} />
              ) : (
                <Empty>No activity in this period.</Empty>
              )}
            </div>

            <div className="r2">
              <div className="cd">
                <div className="hd">
                  <h3>Donation Overview</h3>
                  <span className="sm2">Received vs. distributed</span>
                </div>
                {data.money.overview.some((item) => item.received || item.distributed) ? (
                  <DonationBars data={data.money.overview} />
                ) : (
                  <Empty>No donations in this period.</Empty>
                )}
              </div>

              <div className="cd">
                <div className="hd">
                  <h3>Donation Allocation</h3>
                </div>
                {data.money.allocation.length ? (
                  <AllocationDonut data={data.money.allocation} />
                ) : (
                  <Empty>No distributions in this period.</Empty>
                )}
              </div>
            </div>

            <div className="cd">
              <div className="hd">
                <h3>Needs by Area</h3>
              </div>
              {data.areas.length ? (
                (() => {
                  const most = Math.max(1, ...data.areas.map((area) => area.value))
                  return (
                    <div className="bars" role="img" aria-label="Needs by area bar chart">
                      {data.areas.map((area, index) => (
                        <div key={area.barangay}>
                          <i
                            title={`${area.barangay}: ${area.value} reports`}
                            style={{
                              height: `${Math.max(8, Math.round((area.value / most) * 130))}px`,
                              background: AREA_COLORS[index % 3],
                            }}
                          >
                            <b>{area.value}</b>
                          </i>
                          <span>{area.barangay}</span>
                        </div>
                      ))}
                    </div>
                  )
                })()
              ) : (
                <Empty>No reports in this period.</Empty>
              )}
            </div>

            <div className="cd">
              <div className="hd">
                <h3>Recent Offer</h3>
                <span className="hd-actions">
                  <Link className="btn lt sm" to="/admin/inventory">
                    Inventory
                  </Link>
                  <Link className="ib" to="/admin/offers" aria-label="Open Recent Offer" title="Open Recent Offer">
                    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4" />
                    </svg>
                  </Link>
                </span>
              </div>
              {offers.map((offer) => (
                <div className="ofr" key={offer.id}>
                  <b>
                    {offer.quantity} {offer.unit} {offer.item}
                  </b>
                  <span className="m">{offer.donor}</span>
                  <span className="m">{shortDate(offer.createdAt)}</span>
                  <span>
                    <span className={`pl ${OFFER_PILLS[offer.status] ?? 'lt'}`}>{offer.status}</span>
                  </span>
                </div>
              ))}
              {offers.length === 0 && <Empty>No offers yet.</Empty>}
            </div>
          </div>

          <div>
            <div className="cd">
              <div className="hd">
                <h3>Resolution Rate</h3>
              </div>
              <div className="gau">
                <Gauge value={rate} />
                <div className="gi">
                  <div>
                    <b>{data.kpis.resolved}</b> of <b>{data.kpis.reported}</b> cases resolved
                  </div>
                  {data.kpis.previousReported !== null && (
                    <div className={points >= 0 ? 'up' : 'dn'}>
                      {points >= 0 ? '▲' : '▼'} {Math.abs(points)} pts vs previous period
                    </div>
                  )}
                  <div>
                    Avg. time to resolve:{' '}
                    <b>{data.avgResolveDays === null ? '—' : `${data.avgResolveDays.toFixed(1)} days`}</b>
                  </div>
                </div>
              </div>
            </div>

            <div className="cd">
              <div className="hd">
                <h3>Open Cases by Urgency</h3>
              </div>
              {data.urgency.some((item) => item.value) ? (
                (() => {
                  const max = Math.max(1, ...data.urgency.map((item) => item.value))
                  return data.urgency.map((item) => (
                    <div className="hb" key={item.level}>
                      <span>
                        <span className={`pl ${URGENCY_PILLS[item.level]}`}>{item.level}</span>
                      </span>
                      <div className="bar">
                        <i
                          style={{
                            width: `${(item.value / max) * 100}%`,
                            background: URGENCY_COLORS[item.level],
                          }}
                        />
                      </div>
                      <b>{item.value}</b>
                    </div>
                  ))
                })()
              ) : (
                <Empty>No open cases.</Empty>
              )}
            </div>

            <div className="cd">
              <div className="hd">
                <h3>Recent Activity</h3>
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                </svg>
              </div>
              {data.activity.slice(0, 6).map((item) => (
                <div className="act" key={item.id}>
                  <span className="d" style={{ background: activityColor(item.text) }} />
                  <div>
                    {item.text}
                    <small>{timeAgo(item.at)}</small>
                  </div>
                </div>
              ))}
              {data.activity.length === 0 && <Empty>No activity yet.</Empty>}
            </div>

            <div className="cd">
              <div className="hd">
                <h3>Community Needs Distribution</h3>
              </div>
              {data.kpis.reported ? (
                (() => {
                  const rows = data.byCategory
                    .filter((item) => item.reported > 0)
                    .sort((a, b) => b.reported - a.reported)
                  const most = Math.max(1, ...rows.map((item) => item.reported))
                  return rows.map((item, index) => (
                    <div className="hb" key={item.category}>
                      <span className="nm" title={item.category}>
                        {item.category}
                      </span>
                      <div className="bar">
                        <i
                          style={{
                            width: `${(item.reported / most) * 100}%`,
                            background: CATEGORY_COLORS[index % 2],
                          }}
                        />
                      </div>
                      <b>{item.reported}</b>
                    </div>
                  ))
                })()
              ) : (
                <Empty>No reports in this period.</Empty>
              )}
            </div>

            <div className="cd">
              <div className="hd">
                <h3>Top Communities</h3>
                <div className="seg sm" role="group" aria-label="Top communities by">
                  <button
                    className={communityTab === 'needs' ? 'on' : ''}
                    aria-pressed={communityTab === 'needs'}
                    onClick={() => setCommunityTab('needs')}
                  >
                    Most needs
                  </button>
                  <button
                    className={communityTab === 'donations' ? 'on' : ''}
                    aria-pressed={communityTab === 'donations'}
                    onClick={() => setCommunityTab('donations')}
                  >
                    Donations
                  </button>
                </div>
              </div>
              {communityTab === 'donations' ? (
                data.money.allocation.length ? (
                  (() => {
                    const most = Math.max(1, ...data.money.allocation.map((item) => item.amount))
                    return data.money.allocation.slice(0, 5).map((item, index) => (
                      <div className="hb money" key={item.barangay}>
                        <span className="nm">
                          <em className="rk">{index + 1}</em>
                          {item.barangay}
                        </span>
                        <div className="bar">
                          <i
                            style={{
                              width: `${(item.amount / most) * 100}%`,
                              background: index ? '#D92B2B' : '#3A0A0E',
                            }}
                          />
                        </div>
                        <b>{peso(item.amount)}</b>
                      </div>
                    ))
                  })()
                ) : (
                  <Empty>No distributions in this period.</Empty>
                )
              ) : data.topAreas.length ? (
                (() => {
                  const max = Math.max(1, ...data.topAreas.map((item) => item.value))
                  return data.topAreas.map((item, index) => (
                    <div className="hb" key={item.barangay}>
                      <span className="nm">
                        <em className="rk">{index + 1}</em>
                        {item.barangay}
                      </span>
                      <div className="bar">
                        <i
                          style={{
                            width: `${(item.value / max) * 100}%`,
                            background: index ? '#D92B2B' : '#3A0A0E',
                          }}
                        />
                      </div>
                      <b>{item.value}</b>
                    </div>
                  ))
                })()
              ) : (
                <Empty>No reports in this period.</Empty>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard