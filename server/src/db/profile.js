import db from './index.js'

const emailOwner = db.prepare(
  'SELECT id FROM users WHERE lower(email) = lower(?) AND id != ?'
)
const updateProfile = db.prepare(`
  UPDATE users
  SET name = @name,
      email = @email,
      phone = @phone,
      barangay = @barangay,
      address = @address,
      skills = @skills,
      available_days = @available_days,
      preferred_barangays = @preferred_barangays
  WHERE id = @id
`)
const updatePhoto = db.prepare('UPDATE users SET photo = ? WHERE id = ?')

export function isEmailTaken(email, exceptId) {
  return Boolean(emailOwner.get(email, exceptId))
}

export function saveProfile(id, data) {
  updateProfile.run({ ...data, id })
}

export function savePhoto(id, photo) {
  updatePhoto.run(photo, id)
}