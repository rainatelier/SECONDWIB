import jwt from 'jsonwebtoken'
import { getUserById } from '../db/users.js'

export function requireAuth(req, res, next) {
  const token = req.cookies.token

  if (!token) {
    return res.status(401).json({ code: 'NOT_LOGGED_IN', message: 'Please log in.' })
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    const user = getUserById(payload.id)

    if (!user || user.status !== 'Active') {
      return res.status(401).json({ code: 'NOT_LOGGED_IN', message: 'Please log in.' })
    }

    req.user = user
    next()
  } catch {
    res.status(401).json({ code: 'NOT_LOGGED_IN', message: 'Please log in.' })
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ code: 'FORBIDDEN', message: 'You do not have access to this page.' })
    }
    next()
  }
}