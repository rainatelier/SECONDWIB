
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Logo from '../Logo'
import { useAuth } from '../../hooks/useAuth'
import { homePathFor } from '../../config/roles'
import './PublicNavbar.css'

function PublicNavbar({ onAboutClick }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, logout, openLogin, openSignup } = useAuth()
  const navigate = useNavigate()
  const closeMenu = () => setMenuOpen(false)
  const firstName = user ? user.name.split(' ')[0] : ''

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const handleAboutClick = () => {
    closeMenu()
    onAboutClick?.()
  }

  return (
    <header className={menuOpen ? 'navbar open' : 'navbar'}>
      <a className="navbar-brand" href="#home" onClick={closeMenu}>
        <Logo />
        <span>
          <b>
            SECOND <i>WAVE</i>
          </b>
          <small>report. rebuild. recover.</small>
        </span>
      </a>

      <nav className="navbar-links" aria-label="Primary">
        <a href="#home" onClick={closeMenu}>Home</a>
        <a href="#how" onClick={closeMenu}>How it works</a>
        <a href="#ways" onClick={closeMenu}>Ways to help</a>
        <button
          type="button"
          className="navbar-about-trigger"
          onClick={handleAboutClick}
        >
          About us
        </button>
        <a href="#faq" onClick={closeMenu}>FAQ</a>
      </nav>

      <div className="navbar-actions">
        {user ? (
          <>
            <span className="navbar-greeting">Hi, {firstName}</span>
            <Link className="navbar-login" to={homePathFor(user)}>
              Dashboard
            </Link>
            <button className="navbar-signup" onClick={handleLogout}>
              Log Out
            </button>
          </>
        ) : (
          <>
            <button className="navbar-login" onClick={openLogin}>
              Log In
            </button>
            <button className="navbar-signup" onClick={openSignup}>
              Sign Up
            </button>
          </>
        )}

        <button
          className="navbar-toggle"
          aria-label="Menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          ☰
        </button>
      </div>
    </header>
  )
}

export default PublicNavbar
