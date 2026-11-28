import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import {
  createUser,
  getUserByEmail,
  getUserByLogin,
  isTaken,
  markEmailVerified,
  setUserPassword,
  toPublicUser,
} from '../db/users.js'
import {
  checkCode,
  codeAge,
  COOLDOWN_SECONDS,
  issueCode,
} from '../db/emailCodes.js'
import { requireAuth } from '../middleware/auth.js'
import {
  MAIL_CONSOLE,
  sendResetCode,
  sendVerificationCode,
} from '../utils/mailer.js'

const router = Router()

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const ACCOUNT_TYPES = ['volunteer', 'community', 'organization']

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

const CODE_ERRORS = {
  MISSING: [400, 'INVALID_CODE', 'Invalid verification code.'],
  WRONG: [400, 'INVALID_CODE', 'Invalid verification code.'],
  EXPIRED: [400, 'EXPIRED_CODE', 'This code has expired. Request a new one.'],
  LOCKED: [429, 'TOO_MANY_ATTEMPTS', 'Too many attempts. Request a new code.'],
}

function fail(res, status, code, message) {
  return res.status(status).json({ code, message })
}

function isStrongPassword(password) {
  return (
    password.length >= 6 &&
    /[A-Z]/.test(password) &&
    /[^A-Za-z0-9\s]/.test(password)
  )
}

router.post('/register', async (req, res) => {
  const body = req.body ?? {}
  const username = String(body.username ?? '').trim()
  const email = String(body.email ?? '').trim()
  const password = String(body.password ?? '')
  const confirm = String(body.confirm ?? '')
  const role = body.role

  if (!username || !email || !password || !confirm) {
    return fail(res, 400, 'MISSING_FIELDS', 'Please fill in all fields.')
  }
  if (username.length < 3) {
    return fail(res, 400, 'SHORT_USERNAME', 'Username must be at least 3 characters.')
  }
  if (username.length > 40 || email.length > 80) {
    return fail(res, 400, 'TOO_LONG', 'The username or email is too long.')
  }
  if (!EMAIL_RE.test(email)) {
    return fail(res, 400, 'BAD_EMAIL', 'Enter a valid email address.')
  }
  if (!ACCOUNT_TYPES.includes(role)) {
    return fail(res, 400, 'BAD_ROLE', 'Invalid account type.')
  }
  if (isTaken(email, username)) {
    return fail(res, 409, 'TAKEN', 'That username or email is already registered.')
  }
  if (!isStrongPassword(password)) {
    return fail(res, 400, 'WEAK_PASSWORD', 'Password does not meet the requirements.')
  }
  if (password !== confirm) {
    return fail(res, 400, 'MISMATCH', 'Passwords do not match.')
  }

  const user = createUser({
    name: username,
    username,
    email,
    password_hash: bcrypt.hashSync(password, 10),
    role,
    status: role === 'organization' ? 'Pending' : 'Active',
  })

  const code = issueCode(user.id)
  await sendVerificationCode(user.email, code)

  res.status(201).json({
    email: user.email,
    devCode: MAIL_CONSOLE ? code : undefined,
  })
})

router.post('/verify', (req, res) => {
  const code = String(req.body?.code ?? '').trim()
  const user = getUserByEmail(req.body?.email ?? '')

  if (!/^\d{5}$/.test(code)) {
    return fail(res, 400, 'BAD_CODE_FORMAT', 'Enter the 5-digit code.')
  }
  if (!user) {
    return fail(res, 400, 'INVALID_CODE', 'Invalid verification code.')
  }
  if (user.email_verified) {
    return res.json({ verified: true, status: user.status })
  }

  const result = checkCode(user.id, code)
  if (result !== 'OK') {
    const [status, errorCode, message] = CODE_ERRORS[result]
    return fail(res, status, errorCode, message)
  }

  markEmailVerified(user.id)
  res.json({ verified: true, status: user.status })
})

router.post('/resend', async (req, res) => {
  const user = getUserByEmail(req.body?.email ?? '')

  if (!user || user.email_verified) {
    return res.json({ ok: true })
  }

  const age = codeAge(user.id)
  if (age !== null && age < COOLDOWN_SECONDS) {
    return fail(
      res,
      429,
      'TOO_SOON',
      'Please wait a moment before requesting another code.'
    )
  }

  const code = issueCode(user.id)
  await sendVerificationCode(user.email, code)

  res.json({ ok: true, devCode: MAIL_CONSOLE ? code : undefined })
})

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
    return res.status(403).json({
      code: 'UNVERIFIED',
      message: 'Please verify your email first.',
      email: user.email,
    })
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

router.post('/forgot', async (req, res) => {
  const email = String(req.body?.email ?? '').trim()

  if (!EMAIL_RE.test(email)) {
    return fail(res, 400, 'BAD_EMAIL', 'Enter a valid email address.')
  }

  const user = getUserByEmail(email)
  let devCode

  // The reply is the same whether or not the email is registered, so the
  // form cannot be used to find out who has an account.
  if (user && user.email_verified) {
    const age = codeAge(user.id)

    if (age === null || age >= COOLDOWN_SECONDS) {
      const code = issueCode(user.id)
      await sendResetCode(user.email, code)
      if (MAIL_CONSOLE) devCode = code
    }
  }

  res.json({ ok: true, devCode })
})

router.post('/reset', (req, res) => {
  const body = req.body ?? {}
  const code = String(body.code ?? '').trim()
  const password = String(body.password ?? '')
  const confirm = String(body.confirm ?? '')
  const user = getUserByEmail(body.email ?? '')

  if (!/^\d{5}$/.test(code)) {
    return fail(res, 400, 'BAD_CODE_FORMAT', 'Enter the 5-digit code.')
  }
  if (!user || !user.email_verified) {
    return fail(res, 400, 'INVALID_CODE', 'Invalid reset code.')
  }
  if (!isStrongPassword(password)) {
    return fail(res, 400, 'WEAK_PASSWORD', 'Password does not meet the requirements.')
  }
  if (password !== confirm) {
    return fail(res, 400, 'MISMATCH', 'Passwords do not match.')
  }

  const result = checkCode(user.id, code)
  if (result !== 'OK') {
    const [status, errorCode, message] = CODE_ERRORS[result]
    return fail(res, status, errorCode, message.replace('verification', 'reset'))
  }

  setUserPassword(user.id, bcrypt.hashSync(password, 10))
  res.json({ ok: true })
})

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: toPublicUser(req.user) })
})

router.post('/logout', (req, res) => {
  res.clearCookie('token', COOKIE_BASE)
  res.json({ ok: true })
})

export default router