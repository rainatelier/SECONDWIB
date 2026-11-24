import Icon from '../Icon'
import './AdminKit.css'

const AVATAR_COLORS = [
  ['#FBDFDD', '#B3122B'],
  ['#DCE9F7', '#2B5A9A'],
  ['#DDF0E6', '#1E7A4F'],
  ['#FCEFC9', '#8A6200'],
  ['#E8DDF3', '#5B3A8C'],
  ['#EBE0DF', '#6B5254'],
]

const TILE_ICONS = {
  drop: <path d="M12 3c3 4 5.5 6.6 5.5 9.8a5.5 5.5 0 0 1-11 0C6.5 9.6 9 7 12 3z" />,
  spark: <path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3" />,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  med: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  shirt: <path d="M8 4 3 7l2 4 3-1v10h8V10l3 1 2-4-5-3a4 4 0 0 1-8 0z" />,
  home: (
    <>
      <path d="M4 11 12 4l8 7v9H4z" />
      <path d="M10 20v-6h4v6" />
    </>
  ),
  box: (
    <>
      <path d="M12 3 4 7v10l8 4 8-4V7z" />
      <path d="M4 7l8 4 8-4M12 11v10" />
    </>
  ),
}

function tileFor(name) {
  const text = String(name || '')
  if (/food|water|beverage/i.test(text)) return 'drop'
  if (/clean/i.test(text)) return 'spark'
  if (/medical/i.test(text)) return 'med'
  if (/hygiene|medicine/i.test(text)) return 'heart'
  if (/cloth/i.test(text)) return 'shirt'
  if (/shelter|blanket/i.test(text)) return 'home'
  return 'box'
}

function initials(name) {
  if (name === 'Anonymous') return 'A'
  return String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}

export function AdminPage({ title, subtitle, actions, children }) {
  return (
    <div className="ap">
      <div className="ph">
        <div>
          <h1 className="pt">{title}</h1>
          {subtitle && <p className="ps">{subtitle}</p>}
        </div>
        {actions && <div className="xbs">{actions}</div>}
      </div>
      {children}
    </div>
  )
}

export function StatGrid({ items }) {
  return (
    <div className={items.length === 3 ? 'k4 k3' : 'k4'}>
      {items.map(([label, value, icon, tone]) => (
        <div key={label} className={tone || ''}>
          <h4>{label}</h4>
          <b>{value}</b>
          <span className="ci">
            <Icon name={icon} />
          </span>
        </div>
      ))}
    </div>
  )
}

export function StatusPill({ value, grey }) {
  const name = String(value).replace(/\s+/g, '-')
  return <span className={`cp ${name}${grey ? ' gr' : ''}`}>{value}</span>
}

export function CategoryIcon({ name }) {
  return (
    <span className="xi" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {TILE_ICONS[tileFor(name)]}
      </svg>
    </span>
  )
}

export function Avatar({ name, index }) {
  const seed = index ?? [...String(name)].reduce((sum, char) => sum + char.charCodeAt(0), 0)
  const [background, color] = AVATAR_COLORS[seed % AVATAR_COLORS.length]

  return (
    <span className="av4" style={{ background, color }} aria-hidden="true">
      {initials(name)}
    </span>
  )
}

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <span className="si">
      <Icon name="search" />
      <input
        type="search"
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </span>
  )
}

export function HelpIcon() {
  return (
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8M12 17h.01" />
    </svg>
  )
}