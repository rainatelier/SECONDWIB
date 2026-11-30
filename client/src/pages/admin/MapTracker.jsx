
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../services/api'
import { BARANGAYS } from '../../data/barangays'
import { STATUS_FLOW } from '../../config/needs'
import { formatDate } from '../../utils/format'
import BarangayMap from '../../components/map/BarangayMap'
import Icon from '../../components/Icon'
import './MapTracker.css'

const STATUS_COLORS = {
  Reported: '#9a8a8c',
  Verified: '#3b82c4',
  'In Progress': '#e5a12b',
  Resolved: '#2fa36b',
}

function MapTracker() {
  const navigate = useNavigate()
  const [needs, setNeeds] = useState([])
  const [error, setError] = useState('')
  const [selected, setSelected] = useState('Alangilan')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [focus, setFocus] = useState(null)

  useEffect(() => {
    api
      .get('/needs')
      .then((data) => setNeeds(data.needs))
      .catch((err) => setError(err.message))
  }, [])

  const reportsOf = (name) => needs.filter((need) => need.barangay === name)
  const current = reportsOf(selected)
  const countOf = (value) => current.filter((need) => need.status === value).length

  const handleSearch = (event) => {
    const value = event.target.value
    setSearch(value)

    const match = BARANGAYS.find(
      (name) => name.toLowerCase() === value.trim().toLowerCase()
    )

    if (match) {
      setSelected(match)
      setFocus({ name: match })
      setSearch('')
    }
  }

  return (
    <>
      <h1 className="page-title">Map Tracker</h1>
      <p className="page-sub">
        Reported needs by barangay. Select an area to see its reports.
      </p>

      {error && (
        <div className="form-error list-error" role="alert">
          {error}
        </div>
      )}

      <div className="toolbar">
        <div className="search-box">
          <span className="map-ico">
            <Icon name="search" />
          </span>
          <input
            className="map-find"
            list="map-barangays"
            placeholder="Find barangay..."
            aria-label="Find barangay"
            value={search}
            onChange={handleSearch}
          />
          <datalist id="map-barangays">
            {BARANGAYS.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>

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

        <div className="map-legend">
          {STATUS_FLOW.map((name) => (
            <span
              key={name}
              className="status-chip"
              style={{ background: STATUS_COLORS[name] }}
            >
              {name}
            </span>
          ))}
        </div>
      </div>

      <div className="map-layout">
        <aside className="map-panel">
          <h2>{selected}</h2>
          <small>Batangas City</small>

          <div className="map-stats">
            <div>
              Reports<b>{current.length}</b>
            </div>
            <div>
              In progress<b>{countOf('In Progress')}</b>
            </div>
            <div>
              Resolved<b>{countOf('Resolved')}</b>
            </div>
          </div>

          <p className="map-people">
            People affected:{' '}
            {current.reduce((sum, need) => sum + need.peopleAffected, 0)}
          </p>

          <p className="map-reports-title">Reports</p>

          <div className="map-report-list">
            {current.map((need) => (
              <div className="map-report" key={need.id}>
                <div>
                  <b>
                    {need.category} · {need.peopleAffected} people
                  </b>
                  <small>
                    {need.code} · {formatDate(need.createdAt)}
                  </small>
                </div>

                <span
                  className="status-chip"
                  style={{ background: STATUS_COLORS[need.status] }}
                >
                  {need.status}
                </span>
              </div>
            ))}

            {!current.length && (
              <p className="map-empty">No reports in this barangay yet.</p>
            )}
          </div>

          <button
            className="btn dark map-open"
            onClick={() =>
              navigate('/admin/needs', { state: { barangay: selected } })
            }
          >
            Open in Needs List
          </button>
        </aside>

        <BarangayMap
          selected={selected}
          onSelect={setSelected}
          statusesOf={(name) =>
            reportsOf(name).map((need) => need.status)
          }
          statusFilter={status}
          focus={focus}
        />
      </div>
    </>
  )
}

export default MapTracker
