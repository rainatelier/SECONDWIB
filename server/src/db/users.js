import db from './index.js'

const findByLogin = db.prepare(
  'SELECT * FROM users WHERE lower(email) = ? OR lower(username) = ?'
)
const findByEmail = db.prepare('SELECT * FROM users WHERE lower(email) = ?')
const findById = db.prepare('SELECT * FROM users WHERE id = ?')
const findTaken = db.prepare(
  'SELECT id FROM users WHERE lower(email) = ? OR lower(username) = ?'
)
const insertUser = db.prepare(`
  INSERT INTO users (name, username, email, password_hash, role, status, email_verified)
  VALUES (@name, @username, @email, @password_hash, @role, @status, 0)
`)
const setVerified = db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?')

const clean = (value) => String(value).trim().toLowerCase()

export function getUserByLogin(login) {
  const value = clean(login)
  return findByLogin.get(value, value)
}

export function getUserByEmail(email) {
  return findByEmail.get(clean(email))
}

export function getUserById(id) {
  return findById.get(id)
}

export function isTaken(email, username) {
  return Boolean(findTaken.get(clean(email), clean(username)))
}

export function createUser(user) {
  const result = insertUser.run(user)
  return findById.get(Number(result.lastInsertRowid))
}

export function markEmailVerified(id) {
  setVerified.run(id)
}

export function toPublicUser(user) {
  const { password_hash, ...rest } = user
  return rest
}