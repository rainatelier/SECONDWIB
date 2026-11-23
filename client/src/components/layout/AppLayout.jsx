import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import Logo from '../Logo'
import Icon from '../Icon'
import ChatWidget from '../chat/ChatWidget'
import { useAuth } from '../../hooks/useAuth'
import { NAV } from '../../config/navigation'
import { ROLE_PILL, roleKind } from '../../config/roles'
import './AppLayout.css'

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

function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mini, setMini] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const kind = roleKind(user.role)
  const groups = groupItems(NAV[kind])
  const sidebarClass = ['sidebar', mini && 'mini', drawerOpen && 'open']
    .filter(Boolean)
    .join(' ')

  const toggleSidebar = () => {
    if (window.matchMedia('(max-width: 900px)').matches) {
      setDrawerOpen(!drawerOpen)
    } else {
      setMini(!mini)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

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
              onClick={() => setMenuOpen(!menuOpen)}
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
          <Outlet />
          {user.role !== 'admin' && <ChatWidget />}
        </main>
      </div>
    </div>
  )
}

export default AppLayout