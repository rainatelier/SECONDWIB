import { useEffect, useRef, useState } from 'react'
import Icon from '../../components/Icon'
import Pill from '../../components/ui/Pill'
import { api } from '../../services/api'
import {
  AMOUNT_CHIPS,
  DONATION_METHODS,
  validateDonation,
} from '../../config/donations'
import { formatDate, peso } from '../../utils/format'
import './MoneyDonate.css'

const makeForm = () => ({
  amount: '500',
  donorName: '',
  anonymous: true,
  message: '',
  method: 'GCash',
  reference: '',
})

function Step({ number, title }) {
  return (
    <div className="step">
      <span>{number}</span>
      {title}
    </div>
  )
}

function MoneyDonate() {
  const [form, setForm] = useState(makeForm)
  const [donations, setDonations] = useState([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)
  const amountInput = useRef(null)

  useEffect(() => {
    api
      .get('/donations/mine')
      .then((data) => setDonations(data.donations))
      .catch(() => setDonations([]))
  }, [])

  const update = (field) => (event) =>
    setForm({ ...form, [field]: event.target.value })

  const pickAmount = (value) => {
    if (value) {
      setForm({ ...form, amount: String(value) })
    } else {
      setForm({ ...form, amount: '' })
      amountInput.current?.focus()
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    const problem = validateDonation(form)
    if (problem) {
      setError(problem)
      return
    }

    setBusy(true)

    try {
      const data = await api.post('/donations', form)
      setDonations((current) => [data.donation, ...current])
      setForm(makeForm())
      setSuccess('Donation recorded. It stays Pending until an admin confirms receipt.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="offer-grid">
      <form className="card offer-card" onSubmit={handleSubmit} noValidate>
        <h2>Record a money donation</h2>

        <Step number={1} title="Amount" />

        <div className="amount-box">
          <span>₱</span>
          <input
            ref={amountInput}
            inputMode="decimal"
            aria-label="Amount in pesos"
            value={form.amount}
            onChange={update('amount')}
          />
        </div>
        <div className="chips">
          {AMOUNT_CHIPS.map((value) => (
            <button
              type="button"
              key={value}
              className={Number(form.amount) === value ? 'on' : ''}
              onClick={() => pickAmount(value)}
            >
              ₱{value.toLocaleString()}
            </button>
          ))}
          <button type="button" onClick={() => pickAmount(0)}>
            Other
          </button>
        </div>

        <div className="field">
          <label htmlFor="money-name">Your name (optional)</label>
          <input
            id="money-name"
            maxLength={60}
            placeholder="Your name"
            value={form.donorName}
            onChange={update('donorName')}
          />
        </div>

        <label className="check-row">
          <input
            type="checkbox"
            checked={form.anonymous}
            onChange={(event) => setForm({ ...form, anonymous: event.target.checked })}
          />
          Donate anonymously (your name will not be shown)
        </label>

        <div className="field">
          <label htmlFor="money-message">Message (optional)</label>
          <textarea
            id="money-message"
            maxLength={200}
            placeholder="A short message for the community"
            value={form.message}
            onChange={update('message')}
          />
        </div>

        <Step number={2} title="Choose where you sent the money" />

        <div className="handover">
          {DONATION_METHODS.map((method) => (
            <button
              type="button"
              key={method.value}
              className={
                form.method === method.value
                  ? 'handover-option on'
                  : 'handover-option'
              }
              aria-pressed={form.method === method.value}
              onClick={() => setForm({ ...form, method: method.value })}
            >
              <span className="tick">
                <Icon name="check" />
              </span>
              <span className="method-badge">{method.badge}</span>
              <b>{method.value}</b>
              <small>{method.type}</small>
              <p>{method.text}</p>
            </button>
          ))}
        </div>

        <Step number={3} title="Reference number" />

        <div className="field reference-field">
          <label htmlFor="money-reference">Reference number</label>
          <input
            id="money-reference"
            maxLength={30}
            placeholder="From your payment receipt"
            value={form.reference}
            onChange={update('reference')}
          />
          <small className="hint">Required · 6 or more letters or numbers</small>
        </div>

        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}
        {success && (
          <div className="form-success" role="status">
            {success}
          </div>
        )}

        <div className="submit-row">
          <button className="btn submit-offer" disabled={busy}>
            {busy ? 'Submitting…' : 'Submit money donation'}
          </button>
          <span className="hint">Status stays Pending until an admin confirms receipt.</span>
        </div>
      </form>

      <div className="offer-side">
        <section className="card info-card">
          <h3>How this works</h3>
          <p className="info-note">
            SECOND WAVE only records your donation. Send the money through the
            official channel of the organization, then enter the reference number
            from your receipt here. An admin confirms it once the funds are
            received.
          </p>
        </section>

        <section className="card info-card">
          <h3>Your recent donations</h3>
          {donations.length ? (
            <ul className="my-offers">
              {donations.slice(0, 5).map((donation) => (
                <li key={donation.id}>
                  <div>
                    <b>{peso(donation.amount)}</b>
                    <small>
                      {donation.method} · {formatDate(donation.createdAt)}
                    </small>
                  </div>
                  <Pill value={donation.status} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty">
              <b>No donations yet</b>
              Your donations will appear here.
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default MoneyDonate