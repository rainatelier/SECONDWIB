import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { getUserByLogin, toPublicUser } from '../db/users.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

const COOKIE_BASE = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
}

const BLOCKED_STATUS = {
  Pending: ['PENDING', 'Your account is waiting for administrator approval.'],
  Suspended: [
    'SUSPENDED',
    'Your account has been suspended. Please contact an administrator.',
  ],
  Rejected: ['REJECTED', 'Your registration was not approved.'],
}

function fail(res, status, code, message) {
  return res.status(status).json({ code, message })
}

router.post('/login', (req, res) => {
  const { login, password } = req.body ?? {}

  if (!login || !password) {
    return fail(res, 400, 'MISSING_FIELDS', 'Enter your username and password.')
  }

  const user = getUserByLogin(login)

  if (!user) {
    return fail(res, 401, 'NO_ACCOUNT', 'No account found for this username.')
  }

  if (!bcrypt.compareSync(String(password), user.password_hash)) {
    return fail(res, 401, 'BAD_PASSWORD', 'Incorrect username or password.')
  }

  if (!user.email_verified) {
    return fail(res, 403, 'UNVERIFIED', 'Please verify your email first.')
  }

  const blocked = BLOCKED_STATUS[user.status]
  if (blocked) {
    return fail(res, 403, blocked[0], blocked[1])
  }

  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  })

  res.cookie('token', token, {
    ...COOKIE_BASE,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  })
  res.json({ user: toPublicUser(user) })
})

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: toPublicUser(req.user) })
})

router.post('/logout', (req, res) => {
  res.clearCookie('token', COOKIE_BASE)
  res.json({ ok: true })
})

export default router