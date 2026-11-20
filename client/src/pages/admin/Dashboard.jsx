import { useEffect, useState } from 'react'
import Icon from '../../components/Icon'
import ResourceOverview from '../../components/ui/ResourceOverview'
import {
  CategoryBars,
  StatusDonut,
  TrendLine,
} from '../../components/charts/Charts'
import { api } from '../../services/api'
import { formatTime, timeAgo } from '../../utils/format'
import './Dashboard.css'

const RANGES = [
  ['7d', 'Last 7 days'],
  ['30d', 'Last 30 days'],
  ['90d', 'Last 90 days'],
  ['all', 'All time'],
]

const URGENCY_COLORS = {
  High: '#d92b2b',
  Medium: '#e5a12b',
  Low: '#2fa36b',
}

const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0)

function deltaText(current, previous) {
  if (previous === null) return 'All time'

  const diff = current - previous
  if (diff > 0) return `▲ ${diff} vs previous period`
  if (diff < 0) return `▼ ${Math.abs(diff)} vs previous period`
  return 'No change vs previous period'
}

function KpiCard({ tone, label, value, note, icon }) {
  return (
    <div className={`kpi kpi-${tone}`}>
      <div className="kpi-head">
        <span>{label}</span>
        <span className="kpi-icon">
          <Icon name={icon} />
        </span>
      </div>
      <b>{value}</b>
      <small>{note}</small>
    </div>
  )
}

function BarList({ rows, empty }) {
  const max = Math.max(1, ...rows.map((row) => row.value))

  if (!rows.some((row) => row.value)) {
    return <div className="empty">{empty}</div>
  }

  return (
    <ul className="bar-list">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="bar-label">
            <span>{row.label}</span>
            <b>{row.value}</b>
          </div>
          <div className="bar-track">
            <span
              style={{
                width: `${(row.value / max) * 100}%`,
                background: row.color ?? 'var(--maroon)',
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

function Dashboard() {
  const [range, setRange] = useState('30d')
  const [result, setResult] = useState({ range: null, data: null, error: '' })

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

  const loading = result.range !== range
  const { data, error } = result

  return (
    <>
      <div className="admin-top">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">
            Overview of needs and recovery progress
            {data && ` · updated ${formatTime(data.generatedAt)}`}
          </p>
        </div>
      </div>

      <div className="period-bar">
        <div className="segment" role="group" aria-label="Period">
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
      </div>

      {error && (
        <div className="form-error list-error" role="alert">
          {error}
        </div>
      )}
      {!data && !error && <p className="page-sub">Loading…</p>}

      {data && (
        <div className={loading ? 'dash-grid is-loading' : 'dash-grid'}>
          <div className="dash-main">
            <div className="kpi-grid">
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

            <ResourceOverview />   
            
            <div className="chart-row">
              <section className="card">
                <div className="card-head">
                  <h3>Reported vs. Resolved Cases</h3>
                </div>
                {data.kpis.reported ? (
                  <CategoryBars data={data.byCategory} />
                ) : (
                  <div className="empty">No reports in this period.</div>
                )}
              </section>

              <section className="card">
                <div className="card-head">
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
                  <div className="empty">No reports in this period.</div>
                )}
              </section>
            </div>

            <section className="card">
              <div className="card-head">
                <h3>Report Trends</h3>
                <span className="card-note">Reported and resolved</span>
              </div>
              {data.trend.some((item) => item.reported || item.resolved) ? (
                <TrendLine data={data.trend} />
              ) : (
                <div className="empty">No activity in this period.</div>
              )}
            </section>
          </div>

          <aside className="dash-side">
            <section className="card">
              <div className="card-head">
                <h3>Open needs by urgency</h3>
              </div>
              <BarList
                empty="No open needs."
                rows={data.urgency.map((item) => ({
                  label: item.level,
                  value: item.value,
                  color: URGENCY_COLORS[item.level],
                }))}
              />
            </section>

            <section className="card">
              <div className="card-head">
                <h3>Top communities</h3>
                <span className="card-note">By reported needs</span>
              </div>
              <BarList
                empty="No reports in this period."
                rows={data.topAreas.map((item) => ({
                  label: item.barangay,
                  value: item.value,
                }))}
              />
            </section>

            <section className="card">
              <div className="card-head">
                <h3>Recent activity</h3>
              </div>
              {data.activity.length ? (
                <ul className="activity">
                  {data.activity.map((item) => (
                    <li key={item.id}>
                      <p>{item.text}</p>
                      <small>{timeAgo(item.at)}</small>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="empty">No activity yet.</div>
              )}
            </section>
          </aside>
        </div>
      )}
    </>
  )
}

export default Dashboard