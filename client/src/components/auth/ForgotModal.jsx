import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { api } from '../../services/api'
import PasswordField from '../ui/PasswordField'
import { EMAIL_RE, isStrongPassword, passwordRules } from '../../config/validation'
import './LoginModal.css'
import './SignUpModal.css'

// Step 1: ask for the email. Step 2: enter the code and a new password.
function ForgotForm() {
  const { closeModal, openLogin } = useAuth()
  const [step, setStep] = useState('email')
  const [email, setEmail] = useState('')
  const [devCode, setDevCode] = useState(null)
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const sendCode = async (event) => {
    event.preventDefault()
    setError('')

    const clean = email.trim().toLowerCase()
    if (!EMAIL_RE.test(clean)) {
      setError('Enter a valid email address.')
      return
    }

    setBusy(true)
    try {
      const data = await api.post('/auth/forgot', { email: clean })
      setEmail(clean)
      setDevCode(data.devCode ?? null)
      setStep('reset')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const resetPassword = async (event) => {
    event.preventDefault()
    setError('')

    if (!/^\d{5}$/.test(code.trim())) {
      setError('Enter the 5-digit code.')
      return
    }
    if (!isStrongPassword(password)) {
      setError('Password does not meet the requirements.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setBusy(true)
    try {
      await api.post('/auth/reset', {
        email,
        code: code.trim(),
        password,
        confirm,
      })
      setStep('done')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (step === 'done') {
    return (
      <div className="modal-backdrop">
        <div className="modal-box" role="dialog" aria-modal="true">
          <h2>Password updated</h2>
          <p className="modal-sub">You can now log in with your new password.</p>
          <div className="modal-actions">
            <button className="btn pill modal-submit" onClick={openLogin}>
              Log in
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="modal-backdrop" onClick={closeModal}>
      <div
        className="modal-box"
        role="dialog"
        aria-modal="true"
        aria-label={step === 'email' ? 'Forgot password' : 'Reset password'}
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close" aria-label="Close" onClick={closeModal}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="m15 9-6 6M9 9l6 6" />
          </svg>
        </button>

        {step === 'email' ? (
          <form onSubmit={sendCode}>
            <h2>Forgot password</h2>
            <p className="modal-sub" style={{ marginBottom: 12 }}>
              Enter your email and we will send a reset code.
            </p>

            <div className="field">
              <label htmlFor="forgot-email">Email address</label>
              <input
                id="forgot-email"
                type="email"
                maxLength={80}
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <div className="modal-actions">
              <button className="btn pill modal-submit" disabled={busy}>
                {busy ? 'Sending…' : 'Send code'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={resetPassword}>
            <h2>Reset password</h2>
            <p className="modal-sub" style={{ marginBottom: 10 }}>
              If that email is registered, a code was sent.
              {devCode && (
                <>
                  {' '}
                  Your code is <b>{devCode}</b>.
                </>
              )}
            </p>

            <div className="field">
              <label htmlFor="reset-code">Reset code</label>
              <input
                id="reset-code"
                maxLength={5}
                inputMode="numeric"
                autoFocus
                value={code}
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, ''))
                }
              />
            </div>

            <PasswordField
              id="reset-password"
              label="New password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />

            <div className="rules">
              {passwordRules(password).map((rule) => (
                <div key={rule.label} className={rule.ok ? 'ok' : ''}>
                  <span>{rule.ok ? '✓' : '○'}</span>
                  {rule.label}
                </div>
              ))}
            </div>

            <PasswordField
              id="reset-confirm"
              label="Confirm new password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
            />

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <div className="modal-actions">
              <button className="btn pill modal-submit" disabled={busy}>
                {busy ? 'Saving…' : 'Reset password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

function ForgotModal() {
  const { modal } = useAuth()
  return modal === 'forgot' ? <ForgotForm /> : null
}

export default ForgotModal