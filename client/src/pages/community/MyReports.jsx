import { useState } from 'react'
import { Link } from 'react-router-dom'
import Pill from '../../components/ui/Pill'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { api } from '../../services/api'
import { useMyNeeds } from '../../hooks/useMyNeeds'
import { STATUS_FLOW, statusGroup } from '../../config/needs'
import { formatDate } from '../../utils/format'
import './MyReports.css'

const FILTERS = ['All', 'Pending', 'In Progress', 'Resolved']

function MyReports() {
  const { needs, setNeeds, loading } = useMyNeeds()
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [history, setHistory] = useState([])
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const openDetails = async (need) => {
    setSelected(need)
    setHistory([])
    setError('')

    try {
      const data = await api.get(`/needs/${need.id}/history`)
      setHistory(data.history)
    } catch {
      setHistory([])
    }
  }

  const closeDetails = () => {
    setSelected(null)
    setConfirming(false)
    setError('')
  }

  const withdraw = async () => {
    setBusy(true)
    setError('')

    try {
      await api.delete(`/needs/${selected.id}`)
      setNeeds((list) => list.filter((need) => need.id !== selected.id))
      closeDetails()
    } catch (err) {
      setConfirming(false)
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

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
            <article
              className="report-card clickable"
              key={need.id}
              tabIndex={0}
              role="button"
              aria-label={`View ${need.code}`}
              onClick={() => openDetails(need)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') openDetails(need)
              }}
            >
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

      {selected && !confirming && (
        <div className="modal-backdrop" onClick={closeDetails}>
          <div
            className="modal-box report-detail"
            role="dialog"
            aria-modal="true"
            aria-label={`${selected.category} report`}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              aria-label="Close"
              onClick={closeDetails}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="m15 9-6 6M9 9l6 6" />
              </svg>
            </button>

            <h2 className="detail-title">{selected.category}</h2>
            <div className="detail-pills">
              <Pill value={selected.status} />
              <Pill value={selected.urgency} />
              <span className="detail-code">{selected.code}</span>
            </div>

            <div className="detail-grid">
              <div>
                <small>BARANGAY</small>
                <b>{selected.barangay}</b>
              </div>
              <div>
                <small>PEOPLE AFFECTED</small>
                <b>{selected.peopleAffected}</b>
              </div>
              <div>
                <small>STREET / LANDMARK</small>
                <b>{selected.landmark || '—'}</b>
              </div>
              <div>
                <small>CONTACT</small>
                <b>{selected.contactNumber || '—'}</b>
              </div>
            </div>

            <div className="detail-block">
              <small>DESCRIPTION</small>
              <b className="detail-text">
                {selected.description || 'No description added.'}
              </b>
            </div>

            <div className="detail-block">
              <small>PROGRESS</small>
            </div>
            <div className="tlv">
              {history.map((entry, index) => (
                <div
                  key={`${entry.status}-${index}`}
                  className={`tle ${index === history.length - 1 ? 'cur' : ''}`}
                >
                  <i />
                  <div>
                    <b>{entry.status}</b>
                    <small>{formatDate(entry.changedAt)}</small>
                  </div>
                </div>
              ))}
            </div>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <div className="detail-actions">
              {selected.status === 'Reported' && (
                <button className="btn out" onClick={() => setConfirming(true)}>
                  Withdraw report
                </button>
              )}
              <button className="btn" onClick={closeDetails}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(selected) && confirming}
        title="Withdraw this report?"
        message={
          selected
            ? `${selected.category} · ${selected.barangay} (${selected.code}). This cannot be undone.`
            : ''
        }
        confirmLabel="Withdraw"
        danger
        busy={busy}
        onConfirm={withdraw}
        onCancel={() => setConfirming(false)}
      />
    </>
  )
}

export default MyReports