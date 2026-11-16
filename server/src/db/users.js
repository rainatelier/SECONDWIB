import db from './index.js'

const findByLogin = db.prepare(
  'SELECT * FROM users WHERE lower(email) = ? OR lower(username) = ?'
)
const findById = db.prepare('SELECT * FROM users WHERE id = ?')

export function getUserByLogin(login) {
  const value = String(login).trim().toLowerCase()
  return findByLogin.get(value, value)
}

export function getUserById(id) {
  return findById.get(id)
}

export function toPublicUser(user) {
  const { password_hash, ...rest } = user
  return rest
}