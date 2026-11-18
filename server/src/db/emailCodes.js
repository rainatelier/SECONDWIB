import { randomInt } from 'node:crypto'
import bcrypt from 'bcryptjs'
import db from './index.js'

const CODE_MINUTES = 15
const MAX_ATTEMPTS = 5

export const COOLDOWN_SECONDS = 30

const clearCodes = db.prepare('DELETE FROM email_codes WHERE user_id = ?')

const insertCode = db.prepare(`
  INSERT INTO email_codes (user_id, code_hash, expires_at)
  VALUES (?, ?, datetime('now', ?))
`)

const latestCode = db.prepare(`
  SELECT id, code_hash, attempts,
         (expires_at < datetime('now')) AS expired,
         CAST((julianday('now') - julianday(created_at)) * 86400 AS INTEGER) AS age
  FROM email_codes
  WHERE user_id = ?
  ORDER BY id DESC
  LIMIT 1
`)

const addAttempt = db.prepare(
  'UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?'
)

export function issueCode(userId) {
  const code = String(randomInt(10000, 100000))

  clearCodes.run(userId)
  insertCode.run(userId, bcrypt.hashSync(code, 8), `+${CODE_MINUTES} minutes`)

  return code
}

export function codeAge(userId) {
  const row = latestCode.get(userId)
  return row ? row.age : null
}

export function checkCode(userId, code) {
  const row = latestCode.get(userId)

  if (!row) return 'MISSING'
  if (row.expired) return 'EXPIRED'
  if (row.attempts >= MAX_ATTEMPTS) return 'LOCKED'

  if (!bcrypt.compareSync(String(code), row.code_hash)) {
    addAttempt.run(row.id)
    return 'WRONG'
  }

  clearCodes.run(userId)
  return 'OK'
}