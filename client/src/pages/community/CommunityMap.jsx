import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Pill from '../../components/ui/Pill'
import { useAuth } from '../../hooks/useAuth'
import { useMyNeeds } from '../../hooks/useMyNeeds'
import { api } from '../../services/api'
import { BARANGAYS } from '../../data/barangays'
import { POLYGONS } from '../../data/barangayMap'
import { STATUS_FLOW } from '../../config/needs'
import { formatDate, peso } from '../../utils/format'
import Icon from '../../components/Icon'
import '../admin/MapTracker.css'
import './CommunityMap.css'

const STATUS_COLORS = {
  Reported: '#9a8a8c',
  Verified: '#3b82c4',
  'In Progress': '#e5a12b',
  Resolved: '#2fa36b',
}

const LAND = ['#e4efe9', '#b2dcd1', '#7dc4b6', '#46b3a5']
const DOT_ORDER = ['In Progress', 'Verified', 'Reported', 'Resolved']

// The server stores UTC times as "YYYY-MM-DD HH:MM:SS".
const asIso = (value) => `${String(value).replace(' ', 'T')}Z`

function CommunityMap() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { needs: mine } = useMyNeeds()
  const own = user.barangay || ''
  const [selected, setSelected] = useState(own || 'Alangilan')
  const [summary, setSummary] = useState({ barangays: {}, aid: {} })
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    api
      .get('/needs/map')
      .then(setSummary)
      .catch((err) => setError(err.message))
  }, [])

  const statusesOf = (name) => summary.barangays[name]?.statuses ?? []
  const current = statusesOf(selected)
  const countOf = (value) => current.filter((status) => status === value).length
  const aid = summary.aid[selected] ?? { total: 0, entries: [] }
  const myHere = mine.filter((need) => need.barangay === selected)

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

  const outline = (name) => {
    if (name === selected) return { stroke: '#3a0a0e', strokeWidth: 6 }
    if (name === own) return { stroke: '#d92b2b', strokeWidth: 5 }
    return undefined
  }

  return (
    <>
      <h1 className="page-title">Barangay Map</h1>
      <p className="page-sub">
        See where needs are reported and where aid has been delivered.{' '}
        {own
          ? 'Your barangay is marked with ★.'
          : 'Set your barangay in My Profile to mark it here.'}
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
            list="community-map-barangays"
            placeholder="Find barangay..."
            aria-label="Find barangay"
            value={search}
            onChange={handleSearch}
          />
          <datalist id="community-map-barangays">
            {BARANGAYS.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>
        <div className="map-legend">
          {STATUS_FLOW.map((name) => (
            <Pill key={name} value={name} />
          ))}
        </div>
      </div>

      <div className="map-layout">
        <aside className="map-panel">
          <h2>{selected}</h2>
          <small>
            Batangas City{selected === own ? ' · your barangay' : ''}
          </small>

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

          <p className="map-people">Aid delivered: {peso(aid.total)}</p>
          <div className="aid-list">
            {aid.entries.slice(0, 3).map((entry, index) => (
              <div className="aid-row" key={index}>
                {formatDate(asIso(entry.createdAt))} · {peso(entry.amount)}
                {entry.note ? ` · ${entry.note}` : ''}
              </div>
            ))}
            {!aid.entries.length && (
              <div className="aid-row">No aid recorded yet.</div>
            )}
          </div>

          <p className="map-reports-title">Your reports here</p>
          <div className="map-report-list">
            {myHere.map((need) => (
              <div className="map-report" key={need.id}>
                <div>
                  <b>{need.category}</b>
                  <small>
                    {need.code} · {formatDate(need.createdAt)}
                  </small>
                </div>
                <Pill value={need.status} />
              </div>
            ))}
            {!myHere.length && (
              <p className="map-empty">You have no reports in this barangay.</p>
            )}
          </div>

          <button
            className="btn dark map-open"
            onClick={() =>
              navigate('/community/report-need', {
                state: { barangay: selected },
              })
            }
          >
            Report a need here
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
                fill={LAND[Math.min(statusesOf(poly.name).length, 3)]}
                style={outline(poly.name)}
                tabIndex={0}
                role="button"
                aria-label={`${poly.name}${poly.name === own ? ' (your barangay)' : ''}`}
                onClick={() => setSelected(poly.name)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') setSelected(poly.name)
                }}
              />
            ))}

            {POLYGONS.map((poly) => {
              const dots = [...statusesOf(poly.name)]
                .sort((a, b) => DOT_ORDER.indexOf(a) - DOT_ORDER.indexOf(b))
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
                    {poly.name === own ? ' ★' : ''}
                  </text>
                  {dots.map((status, index) => (
                    <circle
                      key={index}
                      cx={poly.x + (index - (dots.length - 1) / 2) * 24}
                      cy={poly.y - 4}
                      r="8.5"
                      fill={STATUS_COLORS[status]}
                      onClick={() => setSelected(poly.name)}
                    >
                      <title>{status}</title>
                    </circle>
                  ))}
                </g>
              )
            })}
            <text
              x="690"
              y="470"
              textAnchor="middle"
              fontSize="15"
              fill="#7a5c5e"
            >
              Batangas Bay
            </text>
          </svg>
          <p className="map-note">
            Schematic map of 12 barangays. Use “Find barangay” to see totals for
            any of the 105 barangays in the side panel.
          </p>
        </div>
      </div>
    </>
  )
}

export default CommunityMap