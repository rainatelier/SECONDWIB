import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Icon from '../../components/Icon'
import {
  AdminPage,
  CategoryIcon,
  SearchBox,
  StatGrid,
  StatusPill,
} from '../../components/ui/AdminKit'
import { api } from '../../services/api'
import { BARANGAYS } from '../../data/barangays'
import { STATUS_FLOW } from '../../config/needs'
import { downloadCsv } from '../../utils/csv'
import { formatDate } from '../../utils/format'
import './NeedsList.css'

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
  const mostPeople = Math.max(1, ...needs.map((need) => need.peopleAffected))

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
    <AdminPage
      title="Needs List"
      subtitle="Reported community needs and their recovery status."
      actions={
        <button className="xb" onClick={exportCsv}>
          <Icon name="download" />
          Export CSV
        </button>
      }
    >
      <StatGrid
        items={[
          ['Reported', needs.length, 'fileChart'],
          ['High Urgency', highOpen, 'flag', 't1'],
          ['People awaiting help', peopleWaiting, 'users', 't2'],
          ['Resolved', resolved, 'circleCheck', 't3'],
        ]}
      />

      <div className="xt">
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Search by ID, need or barangay"
        />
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
        <div className="msg err" role="alert">
          {error}
        </div>
      )}

      <div className="xc">
        <table className="xtb">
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
                <td className="id">{need.code}</td>
                <td>
                  <div className="cl">
                    <CategoryIcon name={need.category} />
                    <div>
                      <b>{need.category}</b>
                      {need.landmark && <small>{need.landmark}</small>}
                    </div>
                  </div>
                </td>
                <td>{need.barangay}</td>
                <td>
                  <div className="pb2">
                    <b>{need.peopleAffected}</b>
                    <i>
                      <s style={{ width: `${Math.round((need.peopleAffected / mostPeople) * 100)}%` }} />
                    </i>
                  </div>
                </td>
                <td>
                  <StatusPill value={need.urgency} />
                </td>
                <td style={{ color: 'var(--muted)' }}>{formatDate(need.createdAt)}</td>
                <td>
                  <select
                    className={`ssel ${need.status.replace(' ', '-')}`}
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

        {loading && <div className="xe">Loading…</div>}
        {!loading && !visible.length && (
          <div className="xe">
            <b>{needs.length ? 'No needs match your filters' : 'No needs reported yet'}</b>
            {needs.length ? 'Try another search or filter.' : 'Community reports will appear here.'}
          </div>
        )}

        <div className="xf">
          <span>
            Showing {visible.length} of {needs.length} needs
          </span>
          <span>Sorted by most recent ID</span>
        </div>
      </div>
    </AdminPage>
  )
}

export default NeedsList