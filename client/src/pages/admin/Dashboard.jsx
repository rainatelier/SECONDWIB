import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import {
  CategoryBars,
  StatusDonut,
  TrendLine,
} from '../../components/charts/Charts'
import { api } from '../../services/api'
import { formatTime, timeAgo } from '../../utils/format'
import './Dashboard.css'
import './DashboardDesign.css'

const RANGES = [
  ['7d', 'Last 7 days', 7],
  ['30d', 'Last 30 days', 30],
  ['90d', 'Last 90 days', 90],
  ['all', 'All time', null],
]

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

const NO_RESOURCES = {
  donations: { received: 0, pending: 0, receivedCount: 0, pendingCount: 0 },
  distributions: 0,
  recentOffers: [],
}

const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0)
const peso = (amount) => `₱${Number(amount || 0).toLocaleString('en-PH')}`

function deltaText(current, previous) {
  if (previous === null) return 'All time'
  if (previous === 0) return current > 0 ? '▲ new this period' : 'No change vs previous period'

  const change = Math.round(((current - previous) / previous) * 100)
  if (change > 0) return `▲ ${change}% vs previous period`
  if (change < 0) return `▼ ${Math.abs(change)}% vs previous period`
  return 'No change vs previous period'
}

function periodLabel(range) {
  const [, name, days] = RANGES.find((item) => item[0] === range)
  if (!days) return name

  const to = new Date()
  const from = new Date(to.getFullYear(), to.getMonth(), to.getDate() - (days - 1))
  const format = (date) =>
    date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  return `${name} · ${format(from)} – ${format(to)}`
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
  const [range, setRange] = useState('30d')
  const [result, setResult] = useState({ range: null, data: null, error: '' })
  const [resources, setResources] = useState(null)

  useEffect(() => {
    let ignore = false

    api
      .get(`/dashboard?range=${range}`)
      .then((data) => {
        if (!ignore) setResult({ range, data, error: '' })
      })
      .catch((err) => {
        if (!ignore) setResult({ range, data: null, error: err.message })
      })

    return () => {
      ignore = true
    }
  }, [range])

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

  const loading = result.range !== range
  const { data, error } = result
  const res = resources ?? NO_RESOURCES
  const offers = res.recentOffers.slice(0, 3)

  return (
    <div className="dx">
      <div className="top">
        <div>
          <h1 className="pt">Dashboard</h1>
          <p className="ps">
            Overview of needs, donations and recovery progress
            {data && ` · updated ${formatTime(data.generatedAt)}`}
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
              onClick={() => setRange(key)}
            >
              {name}
            </button>
          ))}
        </div>
        <span className="pl2">{periodLabel(range)}</span>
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
                <div className="n">{peso(res.donations.received)}</div>
                <span className="sp">{res.donations.receivedCount} transactions</span>
                <hr />
                <div className="two">
                  <div>
                    <small>Pending confirmation</small>
                    <b>{peso(res.donations.pending)}</b>
                    <span className="sp">{res.donations.pendingCount} to confirm</span>
                  </div>
                  <div>
                    <small>Goods distributed</small>
                    <b>{res.distributions}</b>
                    <span className="sp">from inventory</span>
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
                <span className="sm2">Reported and resolved</span>
              </div>
              {data.trend.some((item) => item.reported || item.resolved) ? (
                <TrendLine data={data.trend} />
              ) : (
                <Empty>No activity in this period.</Empty>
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
                  <span className="m">
                    {offer.anonymous
                      ? 'Anonymous'
                      : (offer.donorName ?? offer.donor_name ?? offer.donor ?? '')}
                  </span>
                  <span className="m">
                    {shortDate(
                      offer.createdAt ?? offer.created_at ?? offer.preferredDate ?? offer.preferred_date
                    )}
                  </span>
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
                <Gauge value={data.kpis.reported ? data.kpis.resolved / data.kpis.reported : 0} />
                <div className="gi">
                  <div>
                    <b>{data.kpis.resolved}</b> of <b>{data.kpis.reported}</b> cases resolved
                  </div>
                  <div>{deltaText(data.kpis.reported, data.kpis.previousReported)}</div>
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
                <h3>Top Communities</h3>
                <span className="sm2">By reported needs</span>
              </div>
              {data.topAreas.length ? (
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