import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { api } from '../../services/api'
import { homePathFor } from '../../config/roles'
import './LoginModal.css'
import './SignUpModal.css'

function LoginModal() {
  const { loginOpen, closeLogin, login, openSignup, openForgot, openVerify } =
    useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [unverifiedEmail, setUnverifiedEmail] = useState('')
  const [busy, setBusy] = useState(false)

  if (!loginOpen) return null

  const close = () => {
    setError('')
    setUnverifiedEmail('')
    setPassword('')
    closeLogin()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setUnverifiedEmail('')
    setBusy(true)

    try {
      const loggedIn = await login(username, password)
      setUsername('')
      setPassword('')
      navigate(homePathFor(loggedIn))
    } catch (err) {
      setError(err.message)
      setUnverifiedEmail(err.code === 'UNVERIFIED' ? err.data.email : '')
    } finally {
      setBusy(false)
    }
  }

  const handleVerifyNow = async () => {
    try {
      const data = await api.post('/auth/resend', { email: unverifiedEmail })
      openVerify({ email: unverifiedEmail, devCode: data.devCode })
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="modal-backdrop" onClick={close}>
      <div
        className="modal-box"
        role="dialog"
        aria-modal="true"
        aria-label="Log in"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close" aria-label="Close" onClick={close}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="m15 9-6 6M9 9l6 6" />
          </svg>
        </button>

        <h2>Log in</h2>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="login-username">Username</label>
            <input
              id="login-username"
              placeholder="Enter your email"
              autoComplete="username"
              maxLength={80}
              autoFocus
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <div className="password-field">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword(!showPassword)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                  {showPassword && <path d="m3 3 18 18" />}
                </svg>
              </button>
            </div>
          </div>

          <p className="forgot-row">
            <button type="button" className="link-button" onClick={openForgot}>
              Forgot password?
            </button>
          </p>

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          {unverifiedEmail && (
            <button
              type="button"
              className="link-button"
              onClick={handleVerifyNow}
            >
              Verify my email now
            </button>
          )}

          <div className="modal-actions">
            <button className="btn pill modal-submit" disabled={busy}>
              {busy ? 'Logging in…' : 'Log in'}
            </button>
          </div>
        </form>

        <p className="modal-note">
          No account yet?{' '}
          <button type="button" className="link-button" onClick={openSignup}>
            Sign up
          </button>
        </p>
      </div>
    </div>
  )
}

export default LoginModal