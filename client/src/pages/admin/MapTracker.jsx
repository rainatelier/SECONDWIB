import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../services/api'
import { BARANGAYS } from '../../data/barangays'
import { POLYGONS } from '../../data/barangayMap'
import { STATUS_FLOW } from '../../config/needs'
import { formatDate } from '../../utils/format'
import './MapTracker.css'

const STATUS_COLORS = {
  Reported: '#9a8a8c',
  Verified: '#3b82c4',
  'In Progress': '#e5a12b',
  Resolved: '#2fa36b',
}

const LAND = ['#e4efe9', '#b2dcd1', '#7dc4b6', '#46b3a5']
const DOT_ORDER = ['In Progress', 'Verified', 'Reported', 'Resolved']

function MapTracker() {
  const navigate = useNavigate()
  const [needs, setNeeds] = useState([])
  const [error, setError] = useState('')
  const [selected, setSelected] = useState('Alangilan')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')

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
      setSearch('')
    }
  }

  const ordered = [
    ...POLYGONS.filter((poly) => poly.name !== selected),
    ...POLYGONS.filter((poly) => poly.name === selected),
  ]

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
            onClick={() => navigate('/admin/needs', { state: { barangay: selected } })}
          >
            Open in Needs List
          </button>
        </aside>

        <div className="map-box">
          <svg
            viewBox="0 0 800 500"
            role="img"
            aria-label="Schematic map of Batangas City barangays"
          >
            {ordered.map((poly) => (
              <path
                key={poly.name}
                d={poly.path}
                fill={LAND[Math.min(reportsOf(poly.name).length, 3)]}
                className={poly.name === selected ? 'is-selected' : ''}
                tabIndex={0}
                role="button"
                aria-label={poly.name}
                onClick={() => setSelected(poly.name)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') setSelected(poly.name)
                }}
              />
            ))}

            {POLYGONS.map((poly) => {
              const dots = reportsOf(poly.name)
                .filter((need) => !status || need.status === status)
                .sort(
                  (a, b) =>
                    DOT_ORDER.indexOf(a.status) - DOT_ORDER.indexOf(b.status)
                )
                .slice(0, 3)

              return (
                <g key={poly.name}>
                  <text
                    x={poly.x}
                    y={poly.y - 26}
                    textAnchor="middle"
                    fontSize="12.5"
                    fontWeight="700"
                    fill="#3a0a0e"
                    style={{ pointerEvents: 'none' }}
                  >
                    {poly.name}
                  </text>
                  {dots.map((need, index) => (
                    <circle
                      key={need.id}
                      cx={poly.x + (index - (dots.length - 1) / 2) * 24}
                      cy={poly.y - 4}
                      r="8.5"
                      fill={STATUS_COLORS[need.status]}
                      onClick={() => setSelected(poly.name)}
                    >
                      <title>
                        {need.code} · {need.status}
                      </title>
                    </circle>
                  ))}
                </g>
              )
            })}
          </svg>
          <p className="map-note">
            Schematic map of 12 barangays. Use “Find barangay” to see the reports
            of any of the 105 barangays in the side panel.
          </p>
        </div>
      </div>
    </>
  )
}

export default MapTracker