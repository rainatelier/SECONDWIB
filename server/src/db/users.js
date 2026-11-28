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
const allUsers = db.prepare(
  'SELECT id, name, username, email, role, status, email_verified, created_at FROM users ORDER BY id DESC'
)
const updateStatus = db.prepare('UPDATE users SET status = ? WHERE id = ?')
const updateRole = db.prepare('UPDATE users SET role = ? WHERE id = ?')
const updatePw = db.prepare('UPDATE users SET password_hash = ? WHERE id = ?')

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

export function setUserPassword(id, passwordHash) {
  updatePw.run(passwordHash, id)
}

function parseList(value) {
  try {
    return JSON.parse(value ?? '[]')
  } catch {
    return []
  }
}

export function toPublicUser(user) {
  const { password_hash, skills, available_days, preferred_barangays, ...rest } = user

  return {
    ...rest,
    skills: parseList(skills),
    availableDays: parseList(available_days),
    preferredBarangays: parseList(preferred_barangays),
  }
}

function toUserRow(row) {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    email: row.email,
    role: row.role,
    status: row.status,
    emailVerified: Boolean(row.email_verified),
    createdAt: `${row.created_at.replace(' ', 'T')}Z`,
  }
}

export function listUsers() {
  return allUsers.all().map(toUserRow)
}

export function setUserStatus(id, status) {
  updateStatus.run(status, id)
  return toUserRow(findById.get(id))
}

export function setUserRole(id, role) {
  updateRole.run(role, id)
  return toUserRow(findById.get(id))
}