import { useEffect, useState } from 'react'
import { programsApi } from '../../services/programsApi'
import { dateParts } from '../../utils/announcementHelpers'
import '../../styles/activities.css'

const FILTERS = [
  ['all', 'All programs'],
  ['mine', 'Joined'],
]

function Programs() {
  const [programs, setPrograms] = useState([])
  const [filter, setFilter] = useState('all')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    programsApi
      .list()
      .then((list) => {
        if (!active) return
        setPrograms(list)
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

  async function toggle(id) {
    setError('')
    try {
      const updated = await programsApi.join(id)
      setPrograms((list) => list.map((p) => (p.id === id ? updated : p)))
    } catch (err) {
      setError(err.message)
    }
  }

  const shown = programs.filter((p) => filter === 'all' || p.isJoined)

  return (
    <div className="act-page">
      <h1 className="pt" style={{ marginBottom: 6 }}>
        Programs
      </h1>
      <p className="ps">Community programs and activities you can take part in.</p>

      <div className="flt">
        <div className="seg" role="group" aria-label="Filter programs">
          {FILTERS.map(([key, label]) => (
            <button
              type="button"
              key={key}
              className={filter === key ? 'on' : ''}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="er2" role="alert">
          {error}
        </div>
      )}

      <div className="pgg">
        {shown.map((p) => {
          const { mon, day } = dateParts(p.date)
          const full = !p.isJoined && p.joined >= p.slots
          return (
            <div className="cd pgc" key={p.id}>
              <div style={{ display: 'flex', gap: 14 }}>
                <div className="dtile">
                  <i>{mon}</i>
                  <b>{day}</b>
                </div>
                <div>
                  <h3 style={{ fontSize: 15 }}>{p.title}</h3>
                  <div className="sm2">
                    {p.barangay} · {p.time}
                  </div>
                </div>
              </div>
              <p className="pgd">{p.description}</p>
              <div className="bar">
                <i style={{ width: `${Math.min(100, (p.joined / p.slots) * 100)}%` }} />
              </div>
              <div className="pgf">
                <span className="sm2">
                  {p.joined} of {p.slots} joined
                </span>
                <button
                  type="button"
                  className={`btn sm ${p.isJoined ? 'out' : ''}`}
                  disabled={full}
                  onClick={() => toggle(p.id)}
                >
                  {p.isJoined ? 'Leave' : full ? 'Full' : 'Join'}
                </button>
              </div>
            </div>
          )
        })}
        {!loading && shown.length === 0 && (
          <div className="cd">
            <div className="nod">
              <b>{filter === 'mine' ? 'You have not joined any program' : 'No upcoming programs'}</b>
              {filter === 'mine' ? 'Browse all programs and join one.' : 'Please check again soon.'}
              {filter === 'mine' && (
                <div style={{ marginTop: 12 }}>
                  <button type="button" className="btn sm" onClick={() => setFilter('all')}>
                    See all programs
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Programs