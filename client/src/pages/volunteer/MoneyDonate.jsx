import { useEffect, useRef, useState } from 'react'
import Icon from '../../components/Icon'
import Pill from '../../components/ui/Pill'
import { api } from '../../services/api'
import { useAuth } from '../../hooks/useAuth'
import { AMOUNT_CHIPS, validateDonation } from '../../config/donations'
import { formatDate, peso } from '../../utils/format'
import './MoneyDonate.css'

const METHODS = [
  { value: 'GCash', badge: 'G', type: 'E-Wallet', text: 'Account name and number' },
  { value: 'Maya QR', badge: 'M', type: 'QR Code', text: 'Scan a QR code' },
  { value: 'BDO Transfer', badge: 'B', type: 'Bank Transfer', text: 'Bank, account name, number' },
]

const makeForm = () => ({
  amount: '500.00',
  donorName: '',
  anonymous: true,
  message: '',
  method: 'GCash',
  reference: '',
})

// Sample QR (placeholder for the demo, same as the design).
function SampleQr() {
  let r = 77
  const n = 21
  const c = 100 / n
  const cells = []

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      r = (r * 9301 + 49297) % 233280
      const finder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)
      if (!finder && r % 2 === 0) {
        cells.push(<rect key={`${x}-${y}`} x={x * c} y={y * c} width={c} height={c} />)
      }
    }
  }

  return (
    <svg viewBox="0 0 100 100" className="pay-qr" role="img" aria-label="Sample QR code">
      <g fill="#3A0A0E">
        {cells}
        {[[0, 0], [14, 0], [0, 14]].map(([fx, fy]) => (
          <g key={`${fx}-${fy}`}>
            <rect x={fx * c} y={fy * c} width={7 * c} height={7 * c} />
            <rect x={(fx + 1) * c} y={(fy + 1) * c} width={5 * c} height={5 * c} fill="#fff" />
            <rect x={(fx + 2) * c} y={(fy + 2) * c} width={3 * c} height={3 * c} />
          </g>
        ))}
      </g>
    </svg>
  )
}

const HOW_TO_SEND = [
  'Enter the amount. Add your name and a message if you like, or tick Anonymous.',
  'Pick where to send: E-Wallet, QR Code or Bank Transfer.',
  'Send the money using your own e-wallet or bank app.',
  'Enter the reference number, then submit.',
]

function PaymentPanels() {
  return (
    <>
      <section className="card info-card">
        <h3>Payment details · GCash (E-Wallet)</h3>
        <div className="pay-kv">
          <small>ACCOUNT NAME</small>
          <b>SECOND WAVE Relief Fund</b>
          <small>MOBILE NUMBER</small>
          <b>0917 555 0100</b>
        </div>
      </section>

      <section className="card info-card">
        <h3>If you choose QR Code (Maya QR)</h3>
        <div className="pay-body">
          <SampleQr />
          <div className="pay-kv">
            Scan with your Maya or bank app.
            <small>ACCOUNT NAME</small>
            <b>SECOND WAVE Relief Fund</b>
          </div>
        </div>
      </section>

      <section className="card info-card">
        <h3>If you choose Bank Transfer (BDO)</h3>
        <div className="pay-kv pay-grid">
          <div><small>BANK</small><b>BDO Unibank</b></div>
          <div><small>ACCOUNT NAME</small><b>Second Wave Recovery Inc.</b></div>
          <div><small>ACCOUNT NUMBER</small><b>0012 3456 7890</b></div>
        </div>
      </section>

      <section className="card info-card">
        <h3>How to send</h3>
        {HOW_TO_SEND.map((text, i) => (
          <div className="pay-step" key={text}>
            <b>{i + 1}</b>
            <span>{text}</span>
          </div>
        ))}
      </section>
    </>
  )
}

function Step({ number, title }) {
  return (
    <div className="step">
      <span>{number}</span>
      {title}
    </div>
  )
}

function MoneyDonate() {
  const { user } = useAuth()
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
      setForm({ ...form, amount: Number(value).toFixed(2) })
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
    <>
      <div className="offer-grid">
        <form className="card offer-card" onSubmit={handleSubmit} noValidate>
          <h2 className="md-title">Send a money donation</h2>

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
              placeholder={user.name}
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
              placeholder="Stay strong, Batangas!"
              value={form.message}
              onChange={update('message')}
            />
          </div>

          <Step number={2} title="Choose where to send" />

          <div className="md-mths">
            {METHODS.map((method) => (
              <button
                type="button"
                key={method.value}
                className={form.method === method.value ? 'md-mth on' : 'md-mth'}
                aria-pressed={form.method === method.value}
                onClick={() => setForm({ ...form, method: method.value })}
              >
                <span className="md-ck">
                  <Icon name="check" />
                </span>
                <span className="md-a">
                  <span className="md-badge">{method.badge}</span>
                  <span>
                    <b>{method.value}</b>
                    <small>{method.type}</small>
                  </span>
                </span>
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
              placeholder="GC88219043"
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
          <PaymentPanels />
        </div>
      </div>

      <section className="card info-card offers-table-card">
        <h3>My money donations</h3>
        <div className="offers-scroll">
          <table className="offers-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Reference</th>
                <th>Shown as</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {donations.map((donation) => (
                <tr key={donation.id}>
                  <td>{formatDate(donation.createdAt)}</td>
                  <td>
                    <b>{peso(donation.amount)}</b>
                  </td>
                  <td>{donation.method}</td>
                  <td>{donation.reference}</td>
                  <td>{donation.donor}</td>
                  <td>
                    <Pill value={donation.status} />
                  </td>
                </tr>
              ))}
              {!donations.length && (
                <tr>
                  <td colSpan="6">No donations yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

export default MoneyDonate