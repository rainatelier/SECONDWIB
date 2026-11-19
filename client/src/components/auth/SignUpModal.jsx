import { useState } from 'react'
import PasswordField from '../ui/PasswordField'
import { useAuth } from '../../hooks/useAuth'
import { api } from '../../services/api'
import {
  EMAIL_RE,
  isStrongPassword,
  passwordRules,
} from '../../config/validation'
import './LoginModal.css'
import './SignUpModal.css'

const ACCOUNT_TYPES = [
  ['volunteer', 'Volunteer'],
  ['community', 'Community Member'],
  ['organization', 'Organization'],
]

const EMPTY_FORM = {
  username: '',
  email: '',
  role: 'volunteer',
  password: '',
  confirm: '',
}

function validate(form) {
  const username = form.username.trim()
  const email = form.email.trim()

  if (!username || !email || !form.password || !form.confirm) {
    return 'Please fill in all fields.'
  }
  if (username.length < 3) return 'Username must be at least 3 characters.'
  if (!EMAIL_RE.test(email)) return 'Enter a valid email address.'
  if (!isStrongPassword(form.password)) {
    return 'Password does not meet the requirements.'
  }
  if (form.password !== form.confirm) return 'Passwords do not match.'

  return ''
}

function SignUpForm() {
  const { closeModal, openLogin, openVerify } = useAuth()
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const update = (field) => (event) =>
    setForm({ ...form, [field]: event.target.value })

  const handleSubmit = async (event) => {
    event.preventDefault()

    const problem = validate(form)
    if (problem) {
      setError(problem)
      return
    }

    setError('')
    setBusy(true)

    try {
      const data = await api.post('/auth/register', {
        ...form,
        username: form.username.trim(),
        email: form.email.trim(),
      })
      openVerify({ email: data.email, devCode: data.devCode })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={closeModal}>
      <div
        className="modal-box"
        role="dialog"
        aria-modal="true"
        aria-label="Create an account"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close" aria-label="Close" onClick={closeModal}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="m15 9-6 6M9 9l6 6" />
          </svg>
        </button>

        <h2>Create an Account</h2>

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="signup-username">Username</label>
            <input
              id="signup-username"
              maxLength={40}
              autoComplete="username"
              autoFocus
              value={form.username}
              onChange={update('username')}
            />
          </div>

          <div className="field">
            <label htmlFor="signup-email">Email address</label>
            <input
              id="signup-email"
              type="email"
              maxLength={80}
              autoComplete="email"
              value={form.email}
              onChange={update('email')}
            />
          </div>

          <div className="field">
            <label htmlFor="signup-role">I am a</label>
            <select id="signup-role" value={form.role} onChange={update('role')}>
              {ACCOUNT_TYPES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <PasswordField
            id="signup-password"
            label="Password"
            autoComplete="new-password"
            value={form.password}
            onChange={update('password')}
          />

          <div className="rules">
            {passwordRules(form.password).map((rule) => (
              <div key={rule.label} className={rule.ok ? 'ok' : ''}>
                <span>{rule.ok ? '✓' : '○'}</span>
                {rule.label}
              </div>
            ))}
          </div>

          <PasswordField
            id="signup-confirm"
            label="Confirm password"
            autoComplete="new-password"
            value={form.confirm}
            onChange={update('confirm')}
          />

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          <p className="modal-note modal-note-strong">
            Organization accounts also need administrator approval.
          </p>

          <div className="modal-actions">
            <button className="btn pill modal-submit" disabled={busy}>
              {busy ? 'Creating…' : 'Sign Up'}
            </button>
          </div>
        </form>

        <p className="modal-note">
          Already have an account?{' '}
          <button type="button" className="link-button" onClick={openLogin}>
            Log in
          </button>
        </p>
      </div>
    </div>
  )
}

function SignUpModal() {
  const { modal } = useAuth()
  return modal === 'signup' ? <SignUpForm /> : null
}

export default SignUpModal