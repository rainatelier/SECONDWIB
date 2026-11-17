import { useState } from 'react'
import { Link } from 'react-router-dom'
import Pill from '../../components/ui/Pill'
import { useMyNeeds } from '../../hooks/useMyNeeds'
import { STATUS_FLOW, statusGroup } from '../../config/needs'
import { formatDate } from '../../utils/format'
import './MyReports.css'

const FILTERS = ['All', 'Pending', 'In Progress', 'Resolved']

function MyReports() {
  const { needs, loading } = useMyNeeds()
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')

  const visible = needs.filter((need) => {
    const matchesFilter = filter === 'All' || statusGroup(need.status) === filter
    const text = `${need.code} ${need.category} ${need.barangay}`.toLowerCase()
    return matchesFilter && text.includes(query.trim().toLowerCase())
  })

  return (
    <>
      <div className="page-top">
        <div>
          <h1 className="page-title">My Reports</h1>
          <p className="page-sub">
            Follow every need you reported, from Reported to Resolved.
          </p>
        </div>
        <Link className="btn" to="/community/report-need">
          + Report a Need
        </Link>
      </div>

      <div className="filters">
        <div className="segment" role="group" aria-label="Filter by status">
          {FILTERS.map((name) => (
            <button
              key={name}
              className={filter === name ? 'on' : ''}
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <input
          className="search-input"
          placeholder="Search reports..."
          aria-label="Search reports"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {loading ? (
        <p className="page-sub">Loading…</p>
      ) : visible.length ? (
        visible.map((need) => {
          const reached = STATUS_FLOW.indexOf(need.status)

          return (
            <article className="report-card" key={need.id}>
              <div className="report-top">
                <div>
                  <b>
                    {need.category} · {need.barangay}
                  </b>
                  <small>
                    {need.code} · {need.peopleAffected} people · reported{' '}
                    {formatDate(need.createdAt)}
                  </small>
                </div>
                <div className="report-pills">
                  <Pill value={need.urgency} />
                  <Pill value={need.status} />
                </div>
              </div>

              <div
                className="stepper"
                role="img"
                aria-label={`Progress: ${need.status}`}
              >
                {STATUS_FLOW.map((step, index) => (
                  <span
                    key={step}
                    className={index <= reached ? 'on' : ''}
                    title={step}
                  />
                ))}
              </div>
              <div className="report-steps">
                {STATUS_FLOW.map((step, index) => (
                  <em key={step} className={index <= reached ? 'on' : ''}>
                    {step}
                  </em>
                ))}
              </div>
            </article>
          )
        })
      ) : (
        <div className="card empty">
          <b>
            {needs.length ? 'No reports match' : 'You have not reported anything yet'}
          </b>
          {needs.length
            ? 'Try another filter or search.'
            : 'Report a need and follow its progress here.'}
        </div>
      )}
    </>
  )
}

export default MyReports