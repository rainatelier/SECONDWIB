import { useEffect, useState } from 'react'
import Icon from '../../components/Icon'
import Pill from '../../components/ui/Pill'
import { useAuth } from '../../hooks/useAuth'
import { api } from '../../services/api'
import { BARANGAYS } from '../../data/barangays'
import {
  HANDOVER_OPTIONS,
  OFFER_CATEGORIES,
  OFFER_UNITS,
  todayLocal,
  validateOffer,
} from '../../config/offers'
import { formatDate } from '../../utils/format'
import './OfferItems.css'

const makeForm = (user) => ({
  item: '',
  category: '',
  quantity: '',
  unit: 'pcs',
  donorName: '',
  anonymous: false,
  message: '',
  handover: 'Drop-off',
  barangay: user.barangay ?? 'Alangilan',
  preferredDate: '',
  contactNumber: user.phone ?? '',
})

function Step({ number, title }) {
  return (
    <div className="step">
      <span>{number}</span>
      {title}
    </div>
  )
}

function OfferItems() {
  const { user } = useAuth()
  const [form, setForm] = useState(() => makeForm(user))
  const [offers, setOffers] = useState([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get('/offers/mine')
      .then((data) => setOffers(data.offers))
      .catch(() => setOffers([]))
  }, [])

  const update = (field) => (event) =>
    setForm({ ...form, [field]: event.target.value })

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    const problem = validateOffer(form)
    if (problem) {
      setError(problem)
      return
    }

    setBusy(true)

    try {
      const data = await api.post('/offers', form)
      setOffers((current) => [data.offer, ...current])
      setForm(makeForm(user))
      setSuccess('Offer submitted. An admin will review it.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h1 className="page-title">Offer Items</h1>

      <div className="offer-grid">
        <form className="card offer-card" onSubmit={handleSubmit} noValidate>
          <h2>Offer goods</h2>

          <Step number={1} title="What are you donating?" />

          <div className="field">
            <label htmlFor="offer-item">Item name</label>
            <input
              id="offer-item"
              maxLength={60}
              placeholder="Name of the item"
              value={form.item}
              onChange={update('item')}
            />
          </div>

          <div className="field-row three">
            <div className="field">
              <label htmlFor="offer-category">Category</label>
              <input
                id="offer-category"
                list="offer-categories"
                maxLength={40}
                placeholder="Choose or type"
                value={form.category}
                onChange={update('category')}
              />
              <datalist id="offer-categories">
                {OFFER_CATEGORIES.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
            <div className="field">
              <label htmlFor="offer-quantity">Quantity</label>
              <input
                id="offer-quantity"
                inputMode="numeric"
                placeholder="How many"
                value={form.quantity}
                onChange={update('quantity')}
              />
            </div>
            <div className="field">
              <label htmlFor="offer-unit">Unit</label>
              <select id="offer-unit" value={form.unit} onChange={update('unit')}>
                {OFFER_UNITS.map((unit) => (
                  <option key={unit}>{unit}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="offer-name">Your name (optional)</label>
            <input
              id="offer-name"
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
              onChange={(event) =>
                setForm({ ...form, anonymous: event.target.checked })
              }
            />
            Donate anonymously (your name will not be shown)
          </label>

          <div className="field">
            <label htmlFor="offer-message">Message (optional)</label>
            <textarea
              id="offer-message"
              maxLength={200}
              placeholder="A short message for the community"
              value={form.message}
              onChange={update('message')}
            />
          </div>

          <Step number={2} title="Choose how to hand it over" />

          <div className="handover">
            {HANDOVER_OPTIONS.map((option) => (
              <button
                type="button"
                key={option.value}
                className={
                  form.handover === option.value
                    ? 'handover-option on'
                    : 'handover-option'
                }
                aria-pressed={form.handover === option.value}
                onClick={() => setForm({ ...form, handover: option.value })}
              >
                <span className="tick">
                  <Icon name="check" />
                </span>
                <span className="handover-icon">
                  <Icon name={option.icon} />
                </span>
                <b>{option.value}</b>
                <small>{option.place}</small>
                <p>{option.text}</p>
              </button>
            ))}
          </div>

          <Step number={3} title="Schedule" />

          <div className="field-row">
            <div className="field">
              <label htmlFor="offer-date">Preferred date</label>
              <input
                id="offer-date"
                type="date"
                min={todayLocal()}
                value={form.preferredDate}
                onChange={update('preferredDate')}
              />
            </div>
            <div className="field">
              <label htmlFor="offer-contact">Contact number</label>
              <input
                id="offer-contact"
                inputMode="tel"
                maxLength={20}
                placeholder="Mobile number"
                value={form.contactNumber}
                onChange={update('contactNumber')}
              />
            </div>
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

          <button className="btn submit-offer" disabled={busy}>
            {busy ? 'Submitting…' : 'Submit offer'}
          </button>
        </form>

        <div className="offer-side">
          <section className="card info-card">
            <h3>Hand-over details · Drop-off</h3>
            <div className="kv">
              <small>LOCATION</small>
              <b>
                SECOND WAVE Warehouse, Brgy. Calicanto
                <br />
                Batangas City
              </b>
            </div>
            <div className="kv-row">
              <div className="kv">
                <small>HOURS</small>
                <b>Mon–Sat, 8:00 AM – 5:00 PM</b>
              </div>
              <div className="kv">
                <small>CONTACT</small>
                <b>Annika Dimaculangan</b>
              </div>
            </div>
          </section>

          <section className="card info-card">
            <h3>If you choose Pick-up by our team</h3>
            <div className="kv-row">
              <div className="kv">
                <small>PICK-UP AREA</small>
                <b>Anywhere in Batangas City</b>
              </div>
              <div className="kv">
                <small>SCHEDULE</small>
                <b>Within 2 days after approval</b>
              </div>
            </div>
            <p className="info-note">
              An admin confirms the time by text message to the contact number
              you entered.
            </p>
          </section>

          <section className="card info-card">
            <h3>If you choose Deliver to a barangay</h3>
            <div className="kv">
              <small>BARANGAY</small>
            </div>
            <select
              className="barangay-select"
              aria-label="Barangay"
              value={form.barangay}
              onChange={update('barangay')}
            >
              {BARANGAYS.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <p className="info-note">
              Give the items to the barangay hall and keep the receipt.
            </p>
          </section>

          <section className="card info-card">
            <h3>Your recent offers</h3>
            {offers.length ? (
              <ul className="my-offers">
                {offers.slice(0, 5).map((offer) => (
                  <li key={offer.id}>
                    <div>
                      <b>
                        {offer.quantity} {offer.unit} · {offer.item}
                      </b>
                      <small>
                        {formatDate(offer.createdAt)}
                        {offer.reason && ` · ${offer.reason}`}
                      </small>
                    </div>
                    <Pill value={offer.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="empty">
                <b>No offers yet</b>
                Your offers will appear here.
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  )
}

export default OfferItems