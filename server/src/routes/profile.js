import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { findBarangay } from '../data/barangays.js'
import { getUserById, toPublicUser } from '../db/users.js'
import { isEmailTaken, savePhoto, saveProfile } from '../db/profile.js'

const router = Router()

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const SKILLS = ['Repacking', 'First aid', 'Driving', 'Cleanup', 'Cooking', 'Translation']

const asList = (value) => (Array.isArray(value) ? value : [])
const unique = (list) => [...new Set(list)]

function fail(res, status, code, message) {
  return res.status(status).json({ code, message })
}

router.use(requireAuth, requireRole('volunteer', 'organization', 'community'))

router.patch('/', (req, res) => {
  const body = req.body ?? {}
  const name = String(body.name ?? '').trim()
  const email = String(body.email ?? '').trim()
  const phone = String(body.phone ?? '').trim()
  const address = String(body.address ?? '').trim()
  const barangayInput = String(body.barangay ?? '').trim()
  const barangay = barangayInput ? findBarangay(barangayInput) : ''

  if (name.length < 2 || name.length > 60) {
    return fail(res, 400, 'BAD_NAME', 'Enter your full name.')
  }
  if (!EMAIL_RE.test(email) || email.length > 80) {
    return fail(res, 400, 'BAD_EMAIL', 'Enter a valid email address.')
  }
  if (isEmailTaken(email, req.user.id)) {
    return fail(res, 409, 'EMAIL_TAKEN', 'That email is already used by another account.')
  }
  if (phone && !/^[0-9+\-\s]{7,20}$/.test(phone)) {
    return fail(res, 400, 'BAD_PHONE', 'Enter a valid phone number.')
  }
  if (barangayInput && !barangay) {
    return fail(res, 400, 'BAD_BARANGAY', 'Choose a barangay from the Batangas City list.')
  }
  if (address.length > 90) {
    return fail(res, 400, 'BAD_ADDRESS', 'The address is too long.')
  }

  const volunteer = req.user.role !== 'community'

  const skills = volunteer
    ? unique(asList(body.skills).filter((skill) => SKILLS.includes(skill)))
    : []
  const days = volunteer
    ? unique(
        asList(body.availableDays)
          .map(Number)
          .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6)
      )
    : []
  const preferred = volunteer
    ? unique(asList(body.preferredBarangays).map(findBarangay).filter(Boolean)).slice(0, 10)
    : []

  saveProfile(req.user.id, {
    name,
    email,
    phone: phone || null,
    barangay: barangay || null,
    address: address || null,
    skills: JSON.stringify(skills),
    available_days: JSON.stringify(days),
    preferred_barangays: JSON.stringify(preferred),
  })

  res.json({ user: toPublicUser(getUserById(req.user.id)) })
})

router.patch('/photo', (req, res) => {
  const photo = req.body?.photo

  if (photo !== null && !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo ?? '')) {
    return fail(res, 400, 'BAD_PHOTO', 'Choose a valid image.')
  }
  if (photo && photo.length > 300000) {
    return fail(res, 400, 'PHOTO_TOO_LARGE', 'Choose a smaller image.')
  }

  savePhoto(req.user.id, photo)
  res.json({ user: toPublicUser(getUserById(req.user.id)) })
})

export default router