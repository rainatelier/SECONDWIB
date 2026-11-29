import { useRef, useState } from 'react'
import Icon from '../components/Icon'
import { useAuth } from '../hooks/useAuth'
import { api } from '../services/api'
import { useToast } from '../hooks/useToast'
import { BARANGAYS } from '../data/barangays'
import { DAYS, SKILLS } from '../config/profile'
import { ROLE_PILL, roleKind } from '../config/roles'
import { resizeImage } from '../utils/image'
import '../components/ui/ConfirmDialog.css'
import './Profile.css'

const normalize = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

const toForm = (user) => ({
  name: user.name,
  email: user.email,
  phone: user.phone ?? '',
  barangay: user.barangay ?? '',
  address: user.address ?? '',
  skills: user.skills ?? [],
  availableDays: user.availableDays ?? [],
  preferredBarangays: user.preferredBarangays ?? [],
})

function toggle(list, value) {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value]
}

function Profile() {
  const { user, updateUser } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState(() => toForm(user))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [adding, setAdding] = useState(false)
  const [newBarangay, setNewBarangay] = useState('')
  const nameInput = useRef(null)
  const fileInput = useRef(null)

  const isVolunteer = roleKind(user.role) === 'volunteer'
  const roleLabel = user.role === 'community' ? 'Community' : ROLE_PILL[user.role]
  const memberSince = new Date(
    `${user.created_at.replace(' ', 'T')}Z`
  ).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })

  const update = (field) => (event) =>
    setForm({ ...form, [field]: event.target.value })

  const handleSave = async () => {
    setError('')
    setBusy(true)

    try {
      const data = await api.patch('/profile', form)
      updateUser(data.user)
      setForm(toForm(data.user))
      toast('Profile saved.', 'ok')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleCancel = () => {
    setForm(toForm(user))
    setError('')
    setAdding(false)
  }

  const handlePhoto = async (event) => {
    const file = event.target.files[0]
    event.target.value = ''

    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 2000000) {
      toast('Choose an image under 2 MB.', 'err')
      return
    }

    setError('')

    try {
      const photo = await resizeImage(file)
      const data = await api.patch('/profile/photo', { photo })
      updateUser(data.user)
      toast('Photo updated.', 'ok')
    } catch (err) {
      toast(err.message, 'err')
    }
  }

  const addBarangay = () => {
    const match = BARANGAYS.find((name) => normalize(name) === normalize(newBarangay))

    if (!match) {
      setError('Choose a barangay from the Batangas City list.')
      return
    }

    setError('')
    if (!form.preferredBarangays.includes(match)) {
      setForm({ ...form, preferredBarangays: [...form.preferredBarangays, match] })
    }
    setNewBarangay('')
    setAdding(false)
  }

  return (
    <>
      <h1 className="page-title profile-title">My Profile</h1>

      <section className="card profile-card">
        <div className="profile-banner">
          <svg viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M0 20 q62.5-30 125 0 t125 0 t125 0 t125 0 t125 0 t125 0 t125 0 t125 0"
              fill="none"
              stroke="rgba(255,255,255,.35)"
              strokeWidth="2"
            />
          </svg>
        </div>

        <div className="profile-head">
          <div className="profile-avatar-wrap">
            <div className="profile-avatar">
              {user.photo ? (
                <img src={user.photo} alt="Profile photo" />
              ) : (
                user.name[0].toUpperCase()
              )}
            </div>
            <button
              className="profile-photo-button"
              aria-label="Change photo"
              onClick={() => fileInput.current.click()}
            >
              <Icon name="pencil" />
            </button>
          </div>

          <div className="profile-who">
            <div className="profile-name">{user.name}</div>
            <div>{roleLabel}</div>
            <small>
              Member since {memberSince}
              {user.barangay && ` · ${user.barangay}, Batangas City`}
            </small>
          </div>

          <div className="profile-links">
            <button onClick={() => fileInput.current.click()}>
              <Icon name="image" /> Change photo
            </button>
            <button onClick={() => nameInput.current.focus()}>
              <Icon name="pencil" /> Edit profile
            </button>
          </div>

          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            hidden
            onChange={handlePhoto}
          />
        </div>
      </section>

      <div className={isVolunteer ? 'profile-grid' : 'profile-grid single'}>
        <section className="card">
          <h2 className="profile-section">Personal information</h2>

          <div className="profile-fields">
            <div className="field">
              <label htmlFor="p-name">Full name</label>
              <input
                id="p-name"
                ref={nameInput}
                maxLength={60}
                value={form.name}
                onChange={update('name')}
              />
            </div>
            <div className="field">
              <label htmlFor="p-email">Email</label>
              <input
                id="p-email"
                type="email"
                maxLength={80}
                value={form.email}
                onChange={update('email')}
              />
            </div>
            <div className="field">
              <label htmlFor="p-phone">Phone number</label>
              <input
                id="p-phone"
                maxLength={20}
                value={form.phone}
                onChange={update('phone')}
              />
            </div>
            <div className="field">
              <label htmlFor="p-barangay">Barangay</label>
              <input
                id="p-barangay"
                className="sl"
                list="profile-barangays"
                value={form.barangay}
                onChange={update('barangay')}
              />
              <datalist id="profile-barangays">
                {BARANGAYS.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
            <div className="field full">
              <label htmlFor="p-address">Address</label>
              <input
                id="p-address"
                maxLength={90}
                value={form.address}
                onChange={update('address')}
              />
            </div>
            <div className="field">
              <label htmlFor="p-role">Role</label>
              <div className="pw">
                <input id="p-role" readOnly value={roleLabel} />
                <span className="pw-lock" aria-hidden="true">
                  <Icon name="lock" />
                </span>
              </div>
            </div>
            <div className="field">
              <label htmlFor="p-since">Member since</label>
              <div className="pw">
                <input id="p-since" readOnly value={memberSince} />
                <span className="pw-lock" aria-hidden="true">
                  <Icon name="lock" />
                </span>
              </div>
            </div>
          </div>

          {error && !adding && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          <div className="profile-actions">
            <button className="btn dark" disabled={busy} onClick={handleSave}>
              {busy ? 'Saving…' : 'Save'}
            </button>
            <button className="btn out" disabled={busy} onClick={handleCancel}>
              Cancel
            </button>
          </div>
        </section>

        {isVolunteer && (
          <section className="card prefs-card">
            <h3>Volunteer preferences</h3>

            <div className="pref-label">Skills</div>
            <div className="chips">
              {SKILLS.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  className={form.skills.includes(skill) ? 'chip on' : 'chip'}
                  aria-pressed={form.skills.includes(skill)}
                  onClick={() =>
                    setForm({ ...form, skills: toggle(form.skills, skill) })
                  }
                >
                  {skill}
                </button>
              ))}
            </div>

            <div className="pref-label">Available on</div>
            <div className="days">
            {[1, 2, 3, 4, 5, 6, 0].map((index) => {
              const day = DAYS[index]
              return (
                <button
                  key={day.name}
                  type="button"
                  className={form.availableDays.includes(index) ? 'on' : ''}
                  aria-label={day.name}
                  aria-pressed={form.availableDays.includes(index)}
                  onClick={() =>
                    setForm({
                      ...form,
                      availableDays: toggle(form.availableDays, index),
                    })
                  }
                >
                  {day.letter}
                </button>
              )
            })}
            </div>

            <div className="pref-label">Preferred barangays</div>
            <div className="chips">
              {form.preferredBarangays.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="chip on"
                  title="Remove"
                  onClick={() =>
                    setForm({
                      ...form,
                      preferredBarangays: form.preferredBarangays.filter(
                        (item) => item !== name
                      ),
                    })
                  }
                >
                  {name}
                </button>
              ))}
              <button type="button" className="chip" onClick={() => setAdding(true)}>
                + Add
              </button>
            </div>
          </section>
        )}
      </div>

      {adding && (
        <div className="modal-backdrop" onClick={() => setAdding(false)}>
          <div
            className="modal-box confirm-box pm"
            role="dialog"
            aria-modal="true"
            aria-label="Add barangay"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="pm-x"
              aria-label="Close"
              onClick={() => setAdding(false)}
            >
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="m15 9-6 6" />
                <path d="m9 9 6 6" />
              </svg>
            </button>

            <h2>Add barangay</h2>
            <div className="field">
              <label htmlFor="p-add">Barangay</label>
              <input
                id="p-add"
                list="profile-barangays"
                placeholder="Start typing..."
                autoFocus
                value={newBarangay}
                onChange={(event) => setNewBarangay(event.target.value)}
              />
            </div>
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}
            <div className="confirm-actions">
              <button type="button" className="btn out pill" onClick={() => setAdding(false)}>
                Cancel
              </button>
              <button type="button" className="btn pill" onClick={addBarangay}>
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default Profile