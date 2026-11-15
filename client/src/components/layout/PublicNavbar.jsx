import { useState } from 'react'
import Logo from "../logo";
import './PublicNavbar.css'

function PublicNavbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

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
        <a href="#faq" onClick={closeMenu}>FAQ</a>
      </nav>

      <div className="navbar-actions">
        <button className="navbar-login">Log In</button>
        <button className="navbar-signup">Sign Up</button>
        <button
          className="navbar-toggle"
          aria-label="Menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          ☰
        </button>
      </div>
    </header>
  )
}

export default PublicNavbar