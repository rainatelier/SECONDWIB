import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Pill from '../../components/ui/Pill'
import { useAuth } from '../../hooks/useAuth'
import { useMyNeeds } from '../../hooks/useMyNeeds'
import { api } from '../../services/api'
import { BARANGAYS } from '../../data/barangays'
import {
  NEED_CATEGORIES,
  URGENCY_LEVELS,
  validateNeed,
} from '../../config/needs'
import { formatDate } from '../../utils/format'
import './ReportNeed.css'

const makeForm = (user) => ({
  category: NEED_CATEGORIES[0],
  barangay: user.barangay ?? '',
  landmark: '',
  peopleAffected: '',
  urgency: 'Medium',
  contactNumber: user.phone ?? '',
  description: '',
})

function ReportNeed() {
  const { user } = useAuth()
  const location = useLocation()
  const { needs, setNeeds } = useMyNeeds()
  // "Report a need here" on the Barangay Map sends the chosen barangay along.
  const [form, setForm] = useState(() => ({
    ...makeForm(user),
    ...(location.state?.barangay ? { barangay: location.state.barangay } : {}),
  }))
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const update = (field) => (event) =>
    setForm({ ...form, [field]: event.target.value })

  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    const problem = validateNeed(form)
    if (problem) {
      setError(problem)
      return
    }

    setConfirmOpen(true)
  }

  const handleConfirm = async () => {
    setBusy(true)

    try {
      const data = await api.post('/needs', form)
      setNeeds((current) => [data.need, ...current])
      setForm(makeForm(user))
      setSuccess(`Report ${data.need.code} submitted.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      setConfirmOpen(false)
    }
  }

  const recent = needs.slice(0, 4)

  return (
    <>
      <h1 className="page-title">Report a Need</h1>
      <p className="page-sub">
        Tell us what your household or barangay still needs. An admin reviews
        every report.
      </p>

      <div className="report-grid">
        <form className="card" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="need-category">Type of assistance</label>
            <select
              id="need-category"
              value={form.category}
              onChange={update('category')}
            >
              {NEED_CATEGORIES.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="need-barangay">Barangay</label>
            <input
              id="need-barangay"
              list="barangay-options"
              placeholder="Start typing... (105 barangays)"
              value={form.barangay}
              onChange={update('barangay')}
            />
            <datalist id="barangay-options">
              {BARANGAYS.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          <div className="field">
            <label htmlFor="need-landmark">Street or landmark (optional)</label>
            <input
              id="need-landmark"
              maxLength={80}
              placeholder="Purok, street or nearby landmark"
              value={form.landmark}
              onChange={update('landmark')}
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="need-people">People affected</label>
              <input
                id="need-people"
                inputMode="numeric"
                placeholder="Number of people"
                value={form.peopleAffected}
                onChange={update('peopleAffected')}
              />
            </div>
            <div className="field">
              <label htmlFor="need-urgency">Urgency</label>
              <select
                id="need-urgency"
                className={`urgency-select urgency-${form.urgency.toLowerCase()}`}
                value={form.urgency}
                onChange={update('urgency')}
              >
                {URGENCY_LEVELS.map((level) => (
                  <option key={level}>{level}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="need-contact">Contact number</label>
            <input
              id="need-contact"
              inputMode="tel"
              maxLength={20}
              placeholder="Mobile number"
              value={form.contactNumber}
              onChange={update('contactNumber')}
            />
          </div>

          <div className="field">
            <label htmlFor="need-description">Description</label>
            <textarea
              id="need-description"
              maxLength={300}
              placeholder="Describe what is needed and since when"
              value={form.description}
              onChange={update('description')}
            />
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

          <button className="btn dark submit-report">Submit report</button>
        </form>

        <section className="card">
          <div className="card-head">
            <h3>Recent reports</h3>
            <Link className="link-red" to="/community/my-reports">
              View all
            </Link>
          </div>

          {recent.length ? (
            recent.map((need) => (
              <div className="recent-item" key={need.id}>
                <div>
                  <b>
                    {need.category} · {need.barangay}
                  </b>
                  <small>
                    {need.code} · {need.peopleAffected} people ·{' '}
                    {formatDate(need.createdAt)}
                  </small>
                </div>
                <Pill value={need.status} />
              </div>
            ))
          ) : (
            <div className="empty">
              <b>No reports yet</b>
              Your reports will appear here.
            </div>
          )}

          <div className="tip">
            <b>Tips for a good report</b>
            <ul>
              <li>Name the exact purok or landmark.</li>
              <li>Say how many people are affected.</li>
              <li>Describe what is missing and since when.</li>
            </ul>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Submit this report?"
        message="Once submitted, a report cannot be edited. Please check that the details are correct."
        confirmLabel="Yes, submit"
        busy={busy}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  )
}

export default ReportNeed