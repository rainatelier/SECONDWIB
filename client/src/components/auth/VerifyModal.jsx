import { useRef, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { api } from '../../services/api'
import './LoginModal.css'
import './SignUpModal.css'

const EMPTY_DIGITS = ['', '', '', '', '']

function VerifyForm() {
  const { pending, closeModal, openLogin } = useAuth()
  const [digits, setDigits] = useState(EMPTY_DIGITS)
  const [devCode, setDevCode] = useState(pending.devCode ?? null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [doneStatus, setDoneStatus] = useState(null)
  const inputs = useRef([])

  const setDigit = (index, value) => {
    const digit = value.replace(/\D/g, '').slice(-1)
    const next = [...digits]
    next[index] = digit
    setDigits(next)

    if (digit && index < 4) inputs.current[index + 1]?.focus()
  }

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  const handlePaste = (event) => {
    const text = event.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, 5)

    if (!text) return

    event.preventDefault()
    setDigits(Array.from({ length: 5 }, (_, index) => text[index] ?? ''))
    inputs.current[Math.min(text.length, 4)]?.focus()
  }

  const handleVerify = async () => {
    const code = digits.join('')
    setError('')
    setNotice('')

    if (code.length < 5) {
      setError('Enter the 5-digit code.')
      return
    }

    setBusy(true)

    try {
      const data = await api.post('/auth/verify', { email: pending.email, code })
      setDoneStatus(data.status)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleResend = async () => {
    setError('')
    setNotice('')

    try {
      const data = await api.post('/auth/resend', { email: pending.email })
      setDevCode(data.devCode ?? null)
      setDigits(EMPTY_DIGITS)
      setNotice('A new code has been sent.')
    } catch (err) {
      setError(err.message)
    }
  }

  if (doneStatus) {
    return (
      <div className="modal-backdrop">
        <div className="modal-box" role="dialog" aria-modal="true">
          <h2>Email verified</h2>
          <p className="modal-sub">
            {doneStatus === 'Pending'
              ? 'Your email is verified. An administrator must approve your organization account before you can log in.'
              : 'Your email is verified. You can now log in.'}
          </p>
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
        aria-label="Verify account"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close" aria-label="Close" onClick={closeModal}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="m15 9-6 6M9 9l6 6" />
          </svg>
        </button>

        <h2>Verify Account</h2>

        <p className="modal-sub">
          We sent a verification code to
          <br />
          <b>{pending.email}</b>
        </p>

        {devCode && (
          <p className="modal-sub">
            Demo: your code is <b>{devCode}</b> (a real email would carry it).
          </p>
        )}

        <p className="modal-sub code-label">Verification code</p>

        <div className="code-inputs" onPaste={handlePaste}>
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(element) => {
                inputs.current[index] = element
              }}
              inputMode="numeric"
              maxLength={1}
              aria-label={`Digit ${index + 1}`}
              autoFocus={index === 0}
              value={digit}
              onChange={(event) => setDigit(index, event.target.value)}
              onKeyDown={(event) => handleKeyDown(index, event)}
            />
          ))}
        </div>

        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}
        {notice && (
          <div className="form-success" role="status">
            {notice}
          </div>
        )}

        <div className="verify-actions">
          <button type="button" className="link-button" onClick={handleResend}>
            Didn’t get it? Resend email
          </button>
          <button
            className="btn pill modal-submit"
            disabled={busy}
            onClick={handleVerify}
          >
            {busy ? 'Verifying…' : 'Verify'}
          </button>
        </div>
      </div>
    </div>
  )
}

function VerifyModal() {
  const { modal, pending } = useAuth()
  return modal === 'verify' && pending ? <VerifyForm /> : null
}

export default VerifyModal