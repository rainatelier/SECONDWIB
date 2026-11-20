import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Icon from '../../components/Icon'
import Pill from '../../components/ui/Pill'
import StatCard from '../../components/ui/StatCard'
import { api } from '../../services/api'
import { BARANGAYS } from '../../data/barangays'
import { STATUS_FLOW } from '../../config/needs'
import { downloadCsv } from '../../utils/csv'
import { formatDate } from '../../utils/format'
import './NeedsList.css'

const STATUS_CLASS = {
  Reported: 'rep',
  Verified: 'ver',
  'In Progress': 'ip',
  Resolved: 'res',
}

function NeedsList() {
  const [needs, setNeeds] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const location = useLocation()
  const [barangay, setBarangay] = useState(location.state?.barangay ?? '')
  const [status, setStatus] = useState('')
  const [savingId, setSavingId] = useState(null)

  useEffect(() => {
    api
      .get('/needs')
      .then((data) => setNeeds(data.needs))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const open = needs.filter((need) => need.status !== 'Resolved')
  const highOpen = open.filter((need) => need.urgency === 'High').length
  const peopleWaiting = open.reduce((sum, need) => sum + need.peopleAffected, 0)
  const resolved = needs.length - open.length

  const visible = needs.filter((need) => {
    const text = `${need.code} ${need.category} ${need.barangay}`.toLowerCase()
    return (
      text.includes(query.trim().toLowerCase()) &&
      (!barangay || need.barangay === barangay) &&
      (!status || need.status === status)
    )
  })

  const changeStatus = async (need, nextStatus) => {
    setError('')
    setSavingId(need.id)

    try {
      const data = await api.patch(`/needs/${need.id}/status`, {
        status: nextStatus,
      })
      setNeeds((current) =>
        current.map((item) => (item.id === need.id ? data.need : item))
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingId(null)
    }
  }

  const exportCsv = () => {
    const header = [
      'ID',
      'Need',
      'Barangay',
      'Landmark',
      'People affected',
      'Urgency',
      'Status',
      'Reported by',
      'Reported',
    ]
    const rows = visible.map((need) => [
      need.code,
      need.category,
      need.barangay,
      need.landmark,
      need.peopleAffected,
      need.urgency,
      need.status,
      need.reporterName,
      need.createdAt.slice(0, 10),
    ])
    downloadCsv('second-wave-needs.csv', [header, ...rows])
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <h1 className="page-title">Needs List</h1>
          <p className="page-sub">
            Reported community needs and their recovery status.
          </p>
        </div>
        <button className="export-button" onClick={exportCsv}>
          <Icon name="download" />
          Export CSV
        </button>
      </div>

      <div className="stat-grid">
        <StatCard label="Reported" value={needs.length} icon="fileChart" />
        <StatCard label="High Urgency" value={highOpen} icon="flag" tone="t1" />
        <StatCard
          label="People awaiting help"
          value={peopleWaiting}
          icon="users"
          tone="t2"
        />
        <StatCard label="Resolved" value={resolved} icon="circleCheck" tone="t3" />
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Icon name="search" />
          <input
            placeholder="Search by ID, need or barangay"
            aria-label="Search needs"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <select
          aria-label="Barangay"
          value={barangay}
          onChange={(event) => setBarangay(event.target.value)}
        >
          <option value="">All barangays</option>
          {BARANGAYS.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          aria-label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">All statuses</option>
          {STATUS_FLOW.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="form-error list-error" role="alert">
          {error}
        </div>
      )}

      <div className="table-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Need</th>
                <th>Barangay</th>
                <th>People</th>
                <th>Urgency</th>
                <th>Reported</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((need) => (
                <tr key={need.id}>
                  <td className="cell-id">{need.code}</td>
                  <td>
                    <b>{need.category}</b>
                    {need.landmark && <small>{need.landmark}</small>}
                  </td>
                  <td>{need.barangay}</td>
                  <td>{need.peopleAffected}</td>
                  <td>
                    <Pill value={need.urgency} />
                  </td>
                  <td>{formatDate(need.createdAt)}</td>
                  <td>
                    <select
                      className={`status-select ${STATUS_CLASS[need.status]}`}
                      aria-label={`Status of ${need.code}`}
                      value={need.status}
                      disabled={savingId === need.id}
                      onChange={(event) => changeStatus(need, event.target.value)}
                    >
                      {STATUS_FLOW.map((name) => (
                        <option key={name}>{name}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && !visible.length && (
          <div className="empty">
            <b>{needs.length ? 'No needs match your filters' : 'No needs reported yet'}</b>
            {needs.length
              ? 'Try another search or filter.'
              : 'Community reports will appear here.'}
          </div>
        )}
        {loading && <div className="empty">Loading…</div>}

        <div className="table-foot">
          <span>
            Showing {visible.length} of {needs.length} needs
          </span>
          <span>Newest first</span>
        </div>
      </div>
    </>
  )
}

export default NeedsList