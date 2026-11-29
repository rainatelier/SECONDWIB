import { useEffect, useRef, useState } from 'react'
import { MAP_SIZE, POLYGONS } from '../../data/barangayMap'

const STATUS_COLORS = {
  Reported: '#9a8a8c',
  Verified: '#3b82c4',
  'In Progress': '#e5a12b',
  Resolved: '#2fa36b',
}

const LAND = ['#e4efe9', '#b2dcd1', '#7dc4b6', '#46b3a5']
const DOT_ORDER = ['In Progress', 'Verified', 'Reported', 'Resolved']

// Real boundaries of the 105 barangays of Batangas City, with zoom and pan.
//   statusesOf(name) -> list of status strings for that barangay
//   focus            -> pass a new { name } object to zoom to that barangay
function BarangayMap({ selected, onSelect, statusesOf, statusFilter = '', own = '', focus = null }) {
  const boxRef = useRef(null)
  const drag = useRef({ down: false, moved: 0, x: 0, y: 0 })
  const [size, setSize] = useState({ w: 800, h: 640 })
  const [view, setView] = useState(null) // { cx, cy, s } where s = map units per pixel

  useEffect(() => {
    const el = boxRef.current
    if (!el) return undefined
    const read = () => setSize({ w: el.clientWidth || 800, h: el.clientHeight || 640 })
    read()
    const observer = new ResizeObserver(read)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const fit = (MAP_SIZE.height * 1.03) / size.h
  const v = view ?? { cx: MAP_SIZE.width / 2, cy: MAP_SIZE.height / 2, s: fit }
  const clampScale = (s) => Math.min(fit * 1.3, Math.max(fit / 40, s))

  const zoomBy = (factor, px = size.w / 2, py = size.h / 2) =>
    setView((old) => {
      const cur = old ?? v
      const s = clampScale(cur.s * factor)
      const mx = cur.cx + (px - size.w / 2) * cur.s
      const my = cur.cy + (py - size.h / 2) * cur.s
      return { s, cx: mx - (px - size.w / 2) * s, cy: my - (py - size.h / 2) * s }
    })

  useEffect(() => {
    const el = boxRef.current
    if (!el) return undefined
    const onWheel = (event) => {
      event.preventDefault()
      const rect = el.getBoundingClientRect()
      zoomBy(event.deltaY < 0 ? 0.8 : 1.25, event.clientX - rect.left, event.clientY - rect.top)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  })

  useEffect(() => {
    if (!focus) return
    const poly = POLYGONS.find((item) => item.name === focus.name)
    if (poly) setView({ cx: poly.x, cy: poly.y, s: Math.max(fit / 40, fit / 7) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus])

  const onPointerDown = (event) => {
    drag.current = { down: true, moved: 0, x: event.clientX, y: event.clientY }
  }
  const onPointerMove = (event) => {
    const d = drag.current
    if (!d.down) return
    const dx = event.clientX - d.x
    const dy = event.clientY - d.y
    d.moved += Math.abs(dx) + Math.abs(dy)
    d.x = event.clientX
    d.y = event.clientY
    if (d.moved > 4) {
      setView((old) => {
        const cur = old ?? v
        return { ...cur, cx: cur.cx - dx * cur.s, cy: cur.cy - dy * cur.s }
      })
    }
  }
  const endDrag = () => {
    drag.current.down = false
  }
  const pick = (name) => {
    if (drag.current.moved > 4) return
    onSelect(name)
  }

  const u = v.s * 1.15 // about one screen pixel in map units
  const showAllNames = v.s < fit / 4
  const viewBox = `${v.cx - (size.w * v.s) / 2} ${v.cy - (size.h * v.s) / 2} ${size.w * v.s} ${size.h * v.s}`

  const ordered = [
    ...POLYGONS.filter((poly) => poly.name !== selected && poly.name !== own),
    ...POLYGONS.filter((poly) => poly.name === own && poly.name !== selected),
    ...POLYGONS.filter((poly) => poly.name === selected),
  ]

  const outline = (name) => {
    if (name === selected) return { stroke: '#3a0a0e', strokeWidth: '2.5px' }
    if (name === own) return { stroke: '#d92b2b', strokeWidth: '2px' }
    return undefined
  }

  return (
    <div
      className="map-box"
      ref={boxRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerLeave={endDrag}
    >
      <svg
        viewBox={viewBox}
        role="img"
        aria-label="Map of Batangas City with the boundary of every barangay"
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
            onClick={() => pick(poly.name)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') onSelect(poly.name)
            }}
          >
            <title>{poly.name}</title>
          </path>
        ))}

        {POLYGONS.map((poly) => {
          const all = statusesOf(poly.name)
          const dots = all
            .filter((status) => !statusFilter || status === statusFilter)
            .sort((a, b) => DOT_ORDER.indexOf(a) - DOT_ORDER.indexOf(b))
            .slice(0, 3)
          const showName = showAllNames || poly.name === selected || poly.name === own || all.length > 0

          return (
            <g key={poly.name} style={{ pointerEvents: 'none' }}>
              {showName && (
                <text
                  x={poly.x}
                  y={poly.y - (dots.length ? 13 * u : 0)}
                  textAnchor="middle"
                  fontSize={12 * u}
                  fontWeight="700"
                  fill="#3a0a0e"
                  stroke="#fff"
                  strokeWidth={3 * u}
                  paintOrder="stroke"
                >
                  {poly.name}
                  {poly.name === own ? ' ★' : ''}
                </text>
              )}
              {dots.map((status, index) => (
                <circle
                  key={index}
                  cx={poly.x + (index - (dots.length - 1) / 2) * 17 * u}
                  cy={poly.y + 6 * u}
                  r={7 * u}
                  fill={STATUS_COLORS[status]}
                  stroke="#fff"
                  strokeWidth={1.5 * u}
                >
                  <title>{status}</title>
                </circle>
              ))}
            </g>
          )
        })}
      </svg>

      <div className="map-zoom">
        <button type="button" aria-label="Zoom in" onClick={() => zoomBy(0.6)}>
          +
        </button>
        <button type="button" aria-label="Zoom out" onClick={() => zoomBy(1.6)}>
          −
        </button>
        <button type="button" aria-label="Show the whole city" onClick={() => setView(null)}>
          ⤢
        </button>
      </div>
      <p className="map-note">
        Real barangay boundaries of Batangas City (105 barangays). Scroll or use + and − to zoom,
        drag to move, click a barangay to see its details.
      </p>
    </div>
  )
}

export default BarangayMap