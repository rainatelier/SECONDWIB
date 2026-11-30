import { useEffect, useMemo, useRef, useState } from 'react'
import { MAP_SIZE, POLYGONS } from '../../data/barangayMap'

const STATUS_COLORS = {
  Reported: '#9a8a8c',
  Verified: '#3b82c4',
  'In Progress': '#e5a12b',
  Resolved: '#2fa36b',
}

// Two looks: real satellite photo (default) or a clean light-grey map.
const THEMES = {
  sat: {
    label: 'Satellite',
    layer: 'World_Imagery',
    credit: 'Esri, Maxar, Earthstar Geographics',
    bg: '#16262b',
    fade: 'rgba(6,14,18,0.55)',
    stroke: 'rgba(255,255,255,0.92)',
    selected: '#ffd23f',
    text: '#ffffff',
    halo: 'rgba(0,0,0,0.85)',
    tints: ['rgba(255,120,110,0.26)', 'rgba(60,220,190,0.24)', 'rgba(255,205,90,0.26)', 'rgba(170,150,255,0.26)'],
    busy: ['', 'rgba(0,229,200,0.42)', 'rgba(0,229,200,0.55)', 'rgba(0,229,200,0.68)'],
    selectedFill: ['rgba(255,210,63,0.30)', 'rgba(0,229,200,0.7)'],
  },
  light: {
    label: 'Map',
    layer: 'Canvas/World_Light_Gray_Base',
    credit: 'Esri',
    bg: '#dfe4e6',
    fade: 'rgba(240,234,232,0.7)',
    stroke: '#8a1f2a',
    selected: '#3a0a0e',
    text: '#3a0a0e',
    halo: 'rgba(255,255,255,0.9)',
    tints: ['rgba(242,140,136,0.34)', 'rgba(96,190,172,0.34)', 'rgba(244,200,110,0.38)', 'rgba(160,150,225,0.32)'],
    busy: ['', 'rgba(40,170,150,0.55)', 'rgba(30,155,140,0.68)', 'rgba(20,135,125,0.8)'],
    selectedFill: ['rgba(217,43,43,0.4)', 'rgba(20,135,125,0.8)'],
  },
}
const DOT_ORDER = ['In Progress', 'Verified', 'Reported', 'Resolved']

// ---- Where the drawing sits on the real earth (same numbers used to build the data) ----
const GEO = { minLon: 121.02866336, maxLon: 121.18018438, minLat: 13.526201687, maxLat: 13.843270738 }
const K = Math.cos((((GEO.minLat + GEO.maxLat) / 2) * Math.PI) / 180)
const S = MAP_SIZE.width / ((GEO.maxLon - GEO.minLon) * K) // map units per degree
const lonOf = (x) => GEO.minLon + x / (K * S)
const latOf = (y) => GEO.maxLat - y / S
const xOf = (lon) => (lon - GEO.minLon) * K * S
const yOf = (lat) => (GEO.maxLat - lat) * S

// Map pictures (tiles). If they cannot load, the coloured barangays still show.
const tileUrl = (layer, z, x, y) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/${layer}/MapServer/tile/${z}/${y}/${x}`
const tileLon = (x, z) => (x / 2 ** z) * 360 - 180
const tileLat = (y, z) => {
  const n = Math.PI - (2 * Math.PI * y) / 2 ** z
  return (180 / Math.PI) * Math.atan(Math.sinh(n))
}
const lonToTile = (lon, z) => Math.floor(((lon + 180) / 360) * 2 ** z)
const latToTile = (lat, z) => {
  const r = (lat * Math.PI) / 180
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z)
}

// ---- One-time maths for every barangay: its biggest piece, and the best spot for its name ----
function readRings(path) {
  return path
    .split('M')
    .filter(Boolean)
    .map((chunk) => {
      const nums = chunk.replace('Z', '').split(/[ L]/).filter(Boolean).map(Number)
      const pts = []
      for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]])
      return pts
    })
}

function ringArea(pts) {
  let a = 0
  for (let i = 0; i < pts.length; i += 1) {
    const [x1, y1] = pts[i]
    const [x2, y2] = pts[(i + 1) % pts.length]
    a += x1 * y2 - x2 * y1
  }
  return Math.abs(a / 2)
}

function analyse(poly) {
  const rings = readRings(poly.path)
  const main = rings.reduce((best, ring) => (ringArea(ring) > ringArea(best) ? ring : best), rings[0])
  const xs = main.map((p) => p[0])
  const ys = main.map((p) => p[1])
  const box = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }

  // Scan across the barangay and keep the widest stretch that is really inside it.
  let best = { w: 0, x: poly.x, y: poly.y }
  for (let i = 1; i <= 9; i += 1) {
    const y = box.y0 + ((box.y1 - box.y0) * i) / 10
    const hits = []
    main.forEach((p, index) => {
      const q = main[(index + 1) % main.length]
      if ((p[1] <= y && q[1] > y) || (q[1] <= y && p[1] > y)) {
        hits.push(p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]))
      }
    })
    hits.sort((a, b) => a - b)
    for (let j = 0; j + 1 < hits.length; j += 2) {
      const w = hits[j + 1] - hits[j]
      const centred = w * (1 - Math.abs(i - 5) * 0.04)
      if (centred > best.w) best = { w, x: (hits[j] + hits[j + 1]) / 2, y }
    }
  }
  return { ...poly, box, ax: best.x, ay: best.y, room: best.w, h: box.y1 - box.y0, w: box.x1 - box.x0 }
}

// Pick one or two lines and a font size (in screen pixels) that fits inside the barangay.
function fitName(name, roomPx, heightPx) {
  const one = { lines: [name], px: roomPx / (name.length * 0.58) }
  const words = name.split(' ')
  let best = one
  if (words.length > 1) {
    const half = Math.ceil(words.length / 2)
    const lines = [words.slice(0, half).join(' '), words.slice(half).join(' ')]
    const px = roomPx / (Math.max(lines[0].length, lines[1].length) * 0.58)
    if (px > one.px * 1.25) best = { lines, px }
  }
  const px = Math.min(13, best.px, heightPx / (best.lines.length * 1.3))
  return { lines: best.lines, px }
}

const ease = (t) => 1 - (1 - t) ** 3

// Real map of Batangas City with the boundary of every barangay, zoom and pan.
//   statusesOf(name) -> list of status strings for that barangay
//   selected         -> the barangay chosen (highlighted); double-click a barangay to zoom to it
function BarangayMap({ selected, onSelect, statusesOf, statusFilter = '', own = '' }) {
  const boxRef = useRef(null)
  const drag = useRef({ down: false, moved: 0, x: 0, y: 0 })
  const anim = useRef(0)
  const [mode, setMode] = useState('sat')
  const theme = THEMES[mode]
  const [size, setSize] = useState({ w: 800, h: 640 })
  const [view, setView] = useState(null) // { cx, cy, s } where s = map units per pixel

  const shapes = useMemo(() => POLYGONS.map(analyse), [])

  useEffect(() => {
    const el = boxRef.current
    if (!el) return undefined
    const read = () => setSize({ w: el.clientWidth || 800, h: el.clientHeight || 640 })
    read()
    const observer = new ResizeObserver(read)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // "Whole city" = all 105 barangays, including Isla Verde.
  const home = useMemo(() => {
    const land = shapes // every one of the 105 barangays, including the island
    const x0 = Math.min(...land.map((item) => item.box.x0))
    const x1 = Math.max(...land.map((item) => item.box.x1))
    const y0 = Math.min(...land.map((item) => item.box.y0))
    const y1 = Math.max(...land.map((item) => item.box.y1))
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }
  }, [shapes])

  const fit = Math.max((home.w * 1.08) / size.w, (home.h * 1.08) / size.h)
  const v = view ?? { cx: home.cx, cy: home.cy, s: fit }
  const clampScale = (s) => Math.min(fit * 1.15, Math.max(fit / 90, s))
  // Never let the city slide out of sight.
  const keep = (c) => ({
    ...c,
    cx: Math.min(home.cx + home.w * 0.8, Math.max(home.cx - home.w * 0.8, c.cx)),
    cy: Math.min(home.cy + home.h * 0.7, Math.max(home.cy - home.h * 0.7, c.cy)),
  })

  const glideTo = (target) => {
    cancelAnimationFrame(anim.current)
    const from = view ?? { cx: home.cx, cy: home.cy, s: fit }
    const start = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - start) / 450)
      const e = ease(t)
      setView(
        keep({
          cx: from.cx + (target.cx - from.cx) * e,
          cy: from.cy + (target.cy - from.cy) * e,
          s: from.s * (target.s / from.s) ** e,
        })
      )
      if (t < 1) anim.current = requestAnimationFrame(step)
    }
    anim.current = requestAnimationFrame(step)
  }

  const zoomToName = (name) => {
    const item = shapes.find((shape) => shape.name === name)
    if (!item) return
    const s = clampScale(Math.max((item.w * 2.1) / size.w, (item.h * 2.1) / size.h, fit / 40))
    glideTo({ cx: (item.box.x0 + item.box.x1) / 2, cy: (item.box.y0 + item.box.y1) / 2, s })
  }

  const zoomBy = (factor, px = size.w / 2, py = size.h / 2) => {
    cancelAnimationFrame(anim.current)
    setView((old) => {
      const cur = old ?? v
      const s = clampScale(cur.s * factor)
      const mx = cur.cx + (px - size.w / 2) * cur.s
      const my = cur.cy + (py - size.h / 2) * cur.s
      return keep({ s, cx: mx - (px - size.w / 2) * s, cy: my - (py - size.h / 2) * s })
    })
  }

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

  useEffect(() => () => cancelAnimationFrame(anim.current), [])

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
      cancelAnimationFrame(anim.current)
      setView((old) => {
        const cur = old ?? v
        return keep({ ...cur, cx: cur.cx - dx * cur.s, cy: cur.cy - dy * cur.s })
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

  const u = v.s // map units per screen pixel
  const left = v.cx - (size.w * v.s) / 2
  const top = v.cy - (size.h * v.s) / 2
  const viewBox = `${left} ${top} ${size.w * v.s} ${size.h * v.s}`

  // Street pictures that cover the screen.
  const tiles = useMemo(() => {
    const degPerPx = u / (K * S)
    let z = Math.round(Math.log2(360 / (384 * degPerPx)))
    z = Math.min(17, Math.max(10, z))
    const west = lonOf(left)
    const east = lonOf(left + size.w * u)
    const north = latOf(top)
    const south = latOf(top + size.h * u)
    for (;;) {
      const x0 = lonToTile(west, z)
      const x1 = lonToTile(east, z)
      const y0 = latToTile(north, z)
      const y1 = latToTile(south, z)
      if ((x1 - x0 + 1) * (y1 - y0 + 1) <= 36 || z <= 9) {
        const list = []
        for (let x = x0; x <= x1; x += 1) {
          for (let y = y0; y <= y1; y += 1) {
            list.push({
              key: `${z}/${x}/${y}`,
              url: tileUrl(theme.layer, z, x, y),
              x: xOf(tileLon(x, z)),
              y: yOf(tileLat(y, z)),
              w: xOf(tileLon(x + 1, z)) - xOf(tileLon(x, z)),
              h: yOf(tileLat(y + 1, z)) - yOf(tileLat(y, z)),
            })
          }
        }
        return list
      }
      z -= 1
    }
  }, [left, top, u, size.w, size.h, theme.layer])

  const ordered = [
    ...shapes.filter((poly) => poly.name !== selected && poly.name !== own),
    ...shapes.filter((poly) => poly.name === own && poly.name !== selected),
    ...shapes.filter((poly) => poly.name === selected),
  ]

  const look = (poly, index) => {
    const count = Math.min(statusesOf(poly.name).length, 3)
    const base = {
      fill: count ? theme.busy[count] : theme.tints[index % theme.tints.length],
      stroke: theme.stroke,
      strokeWidth: '1.4px',
    }
    if (poly.name === selected) {
      return { ...base, fill: theme.selectedFill[count ? 1 : 0], stroke: theme.selected, strokeWidth: '3.5px' }
    }
    if (poly.name === own) return { ...base, stroke: '#ff4d4d', strokeWidth: '2.5px' }
    return base
  }

  const current = shapes.find((poly) => poly.name === selected)

  return (
    <div
      className="map-box"
      ref={boxRef}
      style={{ background: theme.bg }}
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
        <g style={{ pointerEvents: 'none' }}>
          {tiles.map((tile) => (
            <image
              key={tile.key}
              href={tile.url}
              x={tile.x - 0.4 * u}
              y={tile.y - 0.4 * u}
              width={tile.w + 0.8 * u}
              height={tile.h + 0.8 * u}
              preserveAspectRatio="none"
            />
          ))}
        </g>

        <defs>
          <mask id="city-mask" maskUnits="userSpaceOnUse" x={left} y={top} width={size.w * u} height={size.h * u}>
            <rect x={left} y={top} width={size.w * u} height={size.h * u} fill="white" />
            {shapes.map((poly) => (
              <path key={poly.name} d={poly.path} fill="black" stroke="black" strokeWidth={2 * u} />
            ))}
          </mask>
        </defs>
        {/* Everything outside Batangas City fades back, so the city stands out. */}
        <rect
          x={left}
          y={top}
          width={size.w * u}
          height={size.h * u}
          fill={theme.fade}
          mask="url(#city-mask)"
          style={{ pointerEvents: 'none' }}
        />

        {ordered.map((poly) => (
          <path
            key={poly.name}
            d={poly.path}
            style={look(poly, shapes.indexOf(poly))}
            tabIndex={0}
            role="button"
            aria-label={`${poly.name}${poly.name === own ? ' (your barangay)' : ''}`}
            onClick={() => pick(poly.name)}
            onDoubleClick={() => zoomToName(poly.name)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') onSelect(poly.name)
            }}
          >
            <title>{poly.name}</title>
          </path>
        ))}

        {current && (
          <circle
            className="map-ripple"
            cx={current.ax}
            cy={current.ay}
            r={Math.min(current.w, current.h) * 0.16}
            style={{ pointerEvents: 'none' }}
          />
        )}

        {shapes.map((poly) => {
          const all = statusesOf(poly.name)
          const dots = all
            .filter((status) => !statusFilter || status === statusFilter)
            .sort((a, b) => DOT_ORDER.indexOf(a) - DOT_ORDER.indexOf(b))
            .slice(0, 3)

          const roomPx = (poly.room * 0.86) / u
          const heightPx = (poly.h * 0.8) / u
          const name = `${poly.name}${poly.name === own ? ' ★' : ''}`
          const text = fitName(name, roomPx, heightPx)
          const showName = text.px >= 8
          const dotPx = Math.max(3, Math.min(5.5, roomPx / 9))
          const showDots = dots.length > 0 && roomPx > 14
          const lineGap = text.px * 1.18
          const textTop = poly.ay - ((text.lines.length - 1) * lineGap) / 2 * u - (showDots && showName ? dotPx * 1.1 * u : 0)

          return (
            <g key={poly.name} style={{ pointerEvents: 'none' }}>
              {showName &&
                text.lines.map((line, index) => (
                  <text
                    key={index}
                    x={poly.ax}
                    y={textTop + index * lineGap * u}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={text.px * u}
                    fontWeight="700"
                    fill={theme.text}
                    stroke={theme.halo}
                    strokeWidth={text.px * u * 0.22}
                    paintOrder="stroke"
                  >
                    {line}
                  </text>
                ))}
              {showDots &&
                dots.map((status, index) => (
                  <circle
                    key={index}
                    cx={poly.ax + (index - (dots.length - 1) / 2) * dotPx * 2.6 * u}
                    cy={
                      showName
                        ? textTop + ((text.lines.length - 1) * lineGap + text.px * 0.5 + dotPx * 1.8) * u
                        : poly.ay
                    }
                    r={dotPx * u}
                    fill={STATUS_COLORS[status]}
                    stroke="#fff"
                    strokeWidth={1.3 * u}
                  >
                    <title>{status}</title>
                  </circle>
                ))}
            </g>
          )
        })}
      </svg>

      <div className="map-layers" role="group" aria-label="Map style">
        {Object.entries(THEMES).map(([key, item]) => (
          <button
            key={key}
            type="button"
            className={mode === key ? 'on' : ''}
            onClick={() => setMode(key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className={`map-side ${mode}`} aria-hidden="true">
        <svg className="map-side-logo" viewBox="28 88 294 160">
          <path
            className="mw1"
            d="M42 230C75 230 82 178 112 178C142 178 150 230 170 232"
            style={{ fill: 'none', stroke: '#F2A5A1', strokeWidth: 23, strokeLinecap: 'round', strokeLinejoin: 'round', vectorEffect: 'none' }}
          />
          <path
            className="mw2"
            d="M168 232C205 232 222 150 238 105C254 150 272 232 308 230"
            style={{ fill: 'none', stroke: '#D92B2B', strokeWidth: 23, strokeLinecap: 'round', strokeLinejoin: 'round', vectorEffect: 'none' }}
          />
          <circle className="mdot" cx="237" cy="197" r="13" style={{ fill: mode === 'sat' ? '#fff' : '#3A0A0E' }} />
        </svg>
        <p>
          help keeps arriving, <em>wave after wave</em>
        </p>
      </div>

      <div className="map-zoom">
        <button type="button" aria-label="Zoom in" onClick={() => zoomBy(0.6)}>
          +
        </button>
        <button type="button" aria-label="Zoom out" onClick={() => zoomBy(1.6)}>
          −
        </button>
        <button type="button" aria-label="Show the whole city" onClick={() => glideTo({ cx: home.cx, cy: home.cy, s: fit })}>
          ⤢
        </button>
      </div>

      <p className="map-note">
        Scroll or +/− to zoom, drag to move, double-click a barangay to zoom in · © {theme.credit}
      </p>
    </div>
  )
}

export default BarangayMap