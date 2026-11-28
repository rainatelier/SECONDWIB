import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../Logo'
import Icon from '../Icon'
import ChatWidget from '../chat/ChatWidget'
import { useAuth } from '../../hooks/useAuth'
import { api } from '../../services/api'
import { timeAgo } from '../../utils/format'
import { NAV } from '../../config/navigation'
import { ROLE_PILL, roleKind } from '../../config/roles'
import './AppLayout.css'
import './AppLayoutExtras.css'

const ROLE_LABELS = {
  admin: 'Admin',
  volunteer: 'Volunteer',
  community: 'Community Member',
}

const CRUMBS = {
  '/admin/needs': 'Needs List',
  '/admin/offers': 'Recent Offer',
  '/admin/money': 'Money Donation',
  '/admin/coordination': 'Coordination',
  '/admin/announcements': 'Announcements',
  '/admin/users': 'Users',
  '/admin/messages': 'Messages',
  '/volunteer/home': 'Dashboard',
  '/community/home': 'Dashboard',
  '/community/announcements': 'Announcements',
  '/community/map': 'Barangay Map',
  '/community/help': 'Help',
}

const NO_ALERTS = { offers: 0, money: 0, inventory: 0, messages: 0 }

function groupItems(items) {
  return items.reduce((groups, item) => {
    const name = item.group || ''
    const last = groups[groups.length - 1]

    if (last && last.name === name) {
      last.items.push(item)
    } else {
      groups.push({ name, items: [item] })
    }

    return groups
  }, [])
}

function activityTarget(text) {
  if (/offer/i.test(text)) return '/admin/offers'
  if (/money|donation|receipt/i.test(text)) return '/admin/money'
  if (/inventory/i.test(text)) return '/admin/inventory'
  if (/announcement/i.test(text)) return '/admin/announcements'
  if (/account|registered|verified email/i.test(text)) return '/admin/users'
  if (/need|reported|marked|SW-\d+/i.test(text)) return '/admin/needs'
  return '/admin/dashboard'
}

function activityColor(text) {
  if (/accepted|resolved/i.test(text)) return '#2FA36B'
  if (/money|donation/i.test(text)) return '#D92B2B'
  if (/rejected|declined/i.test(text)) return '#B3122B'
  return '#3B82C4'
}

function BellIcon() {
  return (
    <svg className="bell-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  )
}

function plural(count, one, many) {
  return `${count} ${count === 1 ? one : many}`
}

function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [mini, setMini] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const [alerts, setAlerts] = useState(NO_ALERTS)
  const [activity, setActivity] = useState([])
  const readKey = `sw-bell-read-${user.id}`
  const [readAt, setReadAt] = useState(() => {
    try {
      return Number(localStorage.getItem(readKey)) || 0
    } catch {
      return 0
    }
  })

  const kind = roleKind(user.role)
  const groups = groupItems(NAV[kind])
  const sidebarClass = ['sidebar', mini && 'mini', drawerOpen && 'open']
    .filter(Boolean)
    .join(' ')

  useEffect(() => {
    let active = true
    let tick = 0

    const load = () => {
      const calls = [api.get('/messages/unread')]
      if (kind === 'admin') calls.push(api.get('/dashboard/resources'))

      // Recent activity (for the unread dot) is refreshed about once a minute.
      if (kind === 'admin' && tick++ % 4 === 0) {
        api
          .get('/dashboard?range=7d')
          .then((data) => active && setActivity(data.activity.slice(0, 5)))
          .catch(() => {})
      }

      Promise.all(calls)
        .then(([messages, resources]) => {
          if (!active) return
          setAlerts({
            messages: messages.unread,
            offers: resources ? resources.offers.pending : 0,
            money: resources ? resources.donations.pendingCount : 0,
            inventory: resources ? resources.inventory.low + resources.inventory.out : 0,
          })
        })
        .catch(() => {})
    }

    load()
    const timer = setInterval(load, 15000)

    return () => {
      active = false
      clearInterval(timer)
    }
  }, [kind])

  const toggleSidebar = () => {
    if (window.matchMedia('(max-width: 900px)').matches) {
      setDrawerOpen(!drawerOpen)
    } else {
      setMini(!mini)
    }
  }

  const toggleBell = () => {
    const next = !bellOpen
    setBellOpen(next)
    setMenuOpen(false)

    if (next && kind === 'admin') {
      api
        .get('/dashboard?range=7d')
        .then((data) => setActivity(data.activity.slice(0, 5)))
        .catch(() => setActivity([]))
    }
  }

  const markAllRead = () => {
    const now = Date.now()
    setReadAt(now)

    try {
      localStorage.setItem(readKey, String(now))
    } catch {
      // Private mode: the dot simply comes back after a reload.
    }
  }

  const isUnread = (item) => new Date(item.at).getTime() > readAt

  const toggleMenu = () => {
    setMenuOpen(!menuOpen)
    setBellOpen(false)
  }

  const openTarget = (path) => {
    setBellOpen(false)
    navigate(path)
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const attention = [
    [alerts.offers, plural(alerts.offers, 'offer', 'offers') + ' waiting for review', '/admin/offers'],
    [
      alerts.money,
      plural(alerts.money, 'money donation', 'money donations') + ' awaiting confirmation',
      '/admin/money',
    ],
    [
      alerts.inventory,
      plural(alerts.inventory, 'inventory item', 'inventory items') + ' low or out of stock',
      '/admin/inventory',
    ],
    [
      alerts.messages,
      plural(alerts.messages, 'unread message', 'unread messages'),
      '/admin/messages',
    ],
  ].filter((row) => row[0] > 0)

  // Like the design: the dot shows only while there is unread recent activity.
  const hasAlerts =
    kind === 'admin' ? activity.some(isUnread) : alerts.messages > 0
  const crumb = CRUMBS[pathname]
  const messagesPath = '/admin/messages'

  return (
    <div className="app" data-kind={kind}>
      <header className="app-header">
        <div className="app-header-left">
          <button
            className="app-menu-button"
            aria-label="Toggle sidebar"
            onClick={toggleSidebar}
          >
            <i />
          </button>
          <div className="app-brand">
            <b>
              SECOND <i>WAVE</i>
            </b>
            <small>report. rebuild. recover.</small>
          </div>
        </div>

        <div className="app-header-right">
          <span className="app-role-pill">{ROLE_PILL[user.role]}</span>

          <div className="bell">
            {bellOpen && (
              <button
                className="account-backdrop"
                aria-label="Close notifications"
                onClick={() => setBellOpen(false)}
              />
            )}
            <button
              className="icon-button bell-button"
              aria-label="Notifications"
              aria-expanded={bellOpen}
              onClick={toggleBell}
            >
              <BellIcon />
              {hasAlerts && <span className="bell-dot" />}
            </button>
            {bellOpen && (
              <div className="bell-panel" role="dialog" aria-label="Notifications">
                <div className="bell-head">
                  <b>Notifications</b>
                  {kind === 'admin' && (
                    <button type="button" onClick={markAllRead}>
                      Mark all as read
                    </button>
                  )}
                </div>

                {kind === 'admin' ? (
                  <>
                    {attention.length > 0 && (
                      <>
                        <div className="bell-group">NEEDS ATTENTION</div>
                        {attention.map(([, text, path]) => (
                          <div
                            key={path}
                            className="bell-row"
                            role="button"
                            tabIndex={0}
                            onClick={() => openTarget(path)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') openTarget(path)
                            }}
                          >
                            <span className="bell-bullet" style={{ background: '#E5A12B' }} />
                            <div>{text}</div>
                          </div>
                        ))}
                      </>
                    )}
                    <div className="bell-group">RECENT</div>
                    {activity.map((item) => (
                      <div
                        key={item.id}
                        className={`bell-row ${isUnread(item) ? 'un' : ''}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => openTarget(activityTarget(item.text))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') openTarget(activityTarget(item.text))
                        }}
                      >
                        <span
                          className="bell-bullet"
                          style={{ background: activityColor(item.text) }}
                        />
                        <div>
                          {item.text}
                          <small>{timeAgo(item.at)}</small>
                        </div>
                      </div>
                    ))}
                    {activity.length === 0 && <div className="bell-row">No recent activity.</div>}
                  </>
                ) : (
                  <>
                    <div className="bell-group">RECENT</div>
                    {alerts.messages > 0 ? (
                      <div className="bell-row">
                        <span className="bell-bullet" style={{ background: '#D92B2B' }} />
                        <div>
                          {plural(alerts.messages, 'unread message', 'unread messages')} from the
                          Admin. Open the chat button to read.
                        </div>
                      </div>
                    ) : (
                      <div className="bell-row">No notifications yet.</div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="account">
            {menuOpen && (
              <button
                className="account-backdrop"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
              />
            )}
            <button
              className="icon-button"
              aria-label="Account menu"
              aria-expanded={menuOpen}
              onClick={toggleMenu}
            >
              {user.photo ? (
                <img className="icon-photo" src={user.photo} alt="" />
              ) : (
                <Icon name="userCircle" />
              )}
            </button>
            {menuOpen && (
              <div className="account-menu">
                <div className="account-info">
                  <b>{user.name}</b>
                  {user.email}
                </div>
                {kind !== 'admin' && (
                  <Link
                    className="account-link"
                    to={`/${kind}/profile`}
                    onClick={() => setMenuOpen(false)}
                  >
                    My Profile
                  </Link>
                )}
                {kind === 'community' && (
                  <>
                    <Link
                      className="account-link"
                      to="/community/map"
                      onClick={() => setMenuOpen(false)}
                    >
                      Barangay Map
                    </Link>
                    <Link
                      className="account-link"
                      to="/community/help"
                      onClick={() => setMenuOpen(false)}
                    >
                      Help
                    </Link>
                  </>
                )}
                <button className="account-logout" onClick={handleLogout}>
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="app-shell">
        <aside className={sidebarClass}>
          <div className="sidebar-logo">
            <Logo />
            <div className="sidebar-wordmark">
              <b>
                SECOND <i>WAVE</i>
              </b>
              <small>report. rebuild. recover.</small>
            </div>
          </div>

          <nav aria-label="Main">
            {groups.map((group) => (
              <div key={group.name || 'main'}>
                {group.name && (
                  <div className="sidebar-group">{group.name}</div>
                )}
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={item.label}
                    className={({ isActive }) =>
                      isActive ? 'sidebar-link on' : 'sidebar-link'
                    }
                    onClick={() => setDrawerOpen(false)}
                  >
                    <span className="sidebar-icon">
                      <Icon name={item.icon} />
                    </span>
                    <span className="sidebar-text">{item.label}</span>
                    {kind === 'admin' && item.to === messagesPath && alerts.messages > 0 && (
                      <span className="sidebar-badge">{alerts.messages}</span>
                    )}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>

          {kind !== 'admin' && (
            <Link
              className="sidebar-profile"
              to={`/${kind}/profile`}
              onClick={() => setDrawerOpen(false)}
            >
              <span className="sidebar-avatar">
                {user.photo ? (
                  <img src={user.photo} alt="" />
                ) : (
                  user.name[0].toUpperCase()
                )}
              </span>
              <span className="sidebar-name">
                <b>{user.name}</b>
                <small>{ROLE_PILL[user.role]}</small>
              </span>
            </Link>
          )}
        </aside>

        {drawerOpen && (
          <div className="app-overlay" onClick={() => setDrawerOpen(false)} />
        )}

        <main className="app-main">
          {crumb && (
            <div className="sw-crumb">
              {ROLE_LABELS[kind]}
              <span>/</span>
              <b>{crumb}</b>
            </div>
          )}
          <Outlet />
          {user.role !== 'admin' && <ChatWidget />}
        </main>
      </div>
    </div>
  )
}

export default AppLayout