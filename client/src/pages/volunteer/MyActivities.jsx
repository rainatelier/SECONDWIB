import { useEffect, useState } from 'react'
import { announcementsApi as api } from '../../services/announcementsApi'
import { dateParts, fmtTime, toIso } from '../../utils/announcementHelpers'
import '../../styles/activities.css'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const CELL_CLASS = { Joined: 'acc', Completed: 'cmp' }
const PILL_CLASS = { Joined: 'ok', Completed: 'ver' }

const parseIso = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const longDate = (iso) =>
  parseIso(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

const shortDate = (iso) =>
  parseIso(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

function Icon({ name }) {
  const paths = {
    flag: 'M4 22V4m0 0h13l-2 4 2 4H4',
    clock: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    check: 'M9 12l2 2 4-4M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    left: 'm15 18-6-6 6-6',
    right: 'm9 18 6-6-6-6',
  }
  return (
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}

function Kpi({ title, value, icon }) {
  return (
    <div className="kp">
      <div className="t">{title}</div>
      <div className="ci">
        <Icon name={icon} />
      </div>
      <div className="n">{value}</div>
      <div className="s" />
    </div>
  )
}

function MyActivities() {
  const [events, setEvents] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [today] = useState(() => toIso(new Date()))
  const [selected, setSelected] = useState(() => toIso(new Date()))
  const [view, setView] = useState(() => {
    const now = new Date()
    return { y: now.getFullYear(), m: now.getMonth() }
  })

  useEffect(() => {
    let active = true
    api
      .listJoined()
      .then((list) => {
        if (!active) return
        setEvents(list)
        setLoading(false)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message)
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const activities = events.map((e) => ({
    id: e.id,
    title: e.title,
    organization: 'SECOND WAVE',
    barangay: e.location,
    date: e.date,
    time: fmtTime(e.time),
    status: e.date < today ? 'Completed' : 'Joined',
  }))

  const byDate = (iso) => activities.find((a) => a.date === iso)
  const picked = byDate(selected)
  const upcoming = activities.filter((a) => a.status === 'Joined')
  const joinedCount = upcoming.length

  const firstDay = new Date(view.y, view.m, 1).getDay()
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate()
  const monthLabel = new Date(view.y, view.m, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  function shiftMonth(step) {
    setView(({ y, m }) => {
      const next = new Date(y, m + step, 1)
      return { y: next.getFullYear(), m: next.getMonth() }
    })
  }

  function pickDate(iso) {
    const d = parseIso(iso)
    setView({ y: d.getFullYear(), m: d.getMonth() })
    setSelected(iso)
  }

  function goToday() {
    pickDate(today)
  }

  async function leave(activity) {
    const ok = window.confirm(`Leave "${activity.title}"? (${shortDate(activity.date)})`)
    if (!ok) return
    setError('')
    try {
      await api.joinEvent(activity.id)
      setEvents((list) => list.filter((e) => e.id !== activity.id))
    } catch (err) {
      setError(err.message)
    }
  }

  const cells = []
  for (let i = 0; i < firstDay; i += 1) cells.push(<span key={`b${i}`} />)
  for (let d = 1; d <= daysInMonth; d += 1) {
    const iso = toIso(new Date(view.y, view.m, d))
    const found = byDate(iso)
    const cls = [found ? CELL_CLASS[found.status] : '', iso === today ? 'tdy' : '', iso === selected ? 'slc' : '']
      .filter(Boolean)
      .join(' ')
    cells.push(
      <button
        type="button"
        key={iso}
        className={cls}
        aria-label={`${monthLabel.split(' ')[0]} ${d}`}
        onClick={() => setSelected(iso)}
      >
        {d}
      </button>
    )
  }

  return (
    <div className="act-page">
      <h1 className="pt" style={{ marginBottom: 22 }}>
        My Activities
      </h1>

      {error && (
        <div className="er2" role="alert">
          {error}
        </div>
      )}

      <div className="kg" style={{ marginBottom: 18 }}>
        <Kpi title="Total Activities" value={activities.length} icon="flag" />
        <Kpi title="Pending Approval" value={0} icon="clock" />
        <Kpi title="Joined" value={joinedCount} icon="check" />
      </div>

      <div className="cw" style={{ marginBottom: 18 }}>
        <div className="cd">
          <div className="hd" style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: 22, fontWeight: 700 }}>{monthLabel}</h2>
            <span style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn out sm" onClick={goToday}>
                Today
              </button>
              <button type="button" className="ib" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
                <Icon name="left" />
              </button>
              <button type="button" className="ib" aria-label="Next month" onClick={() => shiftMonth(1)}>
                <Icon name="right" />
              </button>
            </span>
          </div>
          <div className="cal">
            {WEEKDAYS.map((w) => (
              <div className="w" key={w}>
                {w}
              </div>
            ))}
            {cells}
          </div>
          <div className="legend">
            <span>
              <i className="lg-joined" />
              Joined: you are volunteering
            </span>
            <span>
              <i className="lg-pending" />
              Pending approval
            </span>
            <span>
              <i className="lg-done" />
              Completed
            </span>
            <span>
              <i className="lg-today" />
              Today
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 18 }}>
          <div className="cd">
            <div style={{ fontSize: 12, fontWeight: 600 }}>{longDate(selected)}</div>
            {picked ? (
              <>
                <div className="pick-head">
                  <h3 style={{ fontSize: 19 }}>{picked.title}</h3>
                  <span className={`pl ${PILL_CLASS[picked.status]}`}>{picked.status}</span>
                </div>
                <div className="kv">
                  <div>
                    <small>ORGANIZATION</small>
                    <b>{picked.organization}</b>
                  </div>
                  <div>
                    <small>BARANGAY</small>
                    <b>{picked.barangay}</b>
                  </div>
                  <div>
                    <small>TIME</small>
                    <b>{picked.time}</b>
                  </div>
                </div>
              </>
            ) : (
              <p style={{ marginTop: 10, color: 'var(--mut)' }}>No volunteer activity on this date.</p>
            )}
          </div>

          <div className="cd">
            <h3 style={{ marginBottom: 14 }}>Upcoming activities</h3>
            {upcoming.map((a) => {
              const { mon, day } = dateParts(a.date)
              return (
                <div
                  className="item"
                  key={a.id}
                  tabIndex={0}
                  role="button"
                  onClick={() => pickDate(a.date)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') pickDate(a.date)
                  }}
                >
                  <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                    <div className="dtile">
                      <i>{mon}</i>
                      <b>{day}</b>
                    </div>
                    <div>
                      <b>{a.title}</b>
                      <small>
                        {a.organization} · {a.barangay} · {a.time}
                      </small>
                    </div>
                  </div>
                  <span className={`pl ${PILL_CLASS[a.status]}`}>{a.status}</span>
                </div>
              )
            })}
            {!loading && upcoming.length === 0 && (
              <p style={{ color: 'var(--mut)' }}>No upcoming activities.</p>
            )}
          </div>
        </div>
      </div>

      <div className="cd tw">
        <h3 style={{ marginBottom: 8 }}>Joined activities</h3>
        <table className="tb">
          <thead>
            <tr>
              <th>Opportunity</th>
              <th>Organization</th>
              <th>Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {activities.map((a) => (
              <tr key={a.id}>
                <td>
                  <b>{a.title}</b>
                </td>
                <td>{a.organization}</td>
                <td>{shortDate(a.date)}</td>
                <td>
                  <span className={`pl ${PILL_CLASS[a.status]}`}>{a.status}</span>
                </td>
                <td>
                  {a.status === 'Joined' && (
                    <button type="button" className="btn sm" onClick={() => leave(a)}>
                      Leave
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {!loading && activities.length === 0 && (
              <tr>
                <td colSpan={5}>
                  You have not joined any activity yet. Open the Dashboard and press Join.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default MyActivities