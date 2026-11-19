import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import {
  getUserById,
  listUsers,
  setUserRole,
  setUserStatus,
} from '../db/users.js'

const router = Router()

const STATUSES = ['Active', 'Suspended']
const ROLES = ['admin', 'volunteer', 'community', 'organization']

function fail(res, status, code, message) {
  return res.status(status).json({ code, message })
}

router.use(requireAuth, requireRole('admin'))

router.get('/', (req, res) => {
  res.json({ users: listUsers() })
})

router.patch('/:id/status', (req, res) => {
  const id = Number(req.params.id)
  const status = req.body?.status
  const target = Number.isInteger(id) ? getUserById(id) : undefined

  if (!target) {
    return fail(res, 404, 'NOT_FOUND', 'User not found.')
  }
  if (target.id === req.user.id) {
    return fail(res, 400, 'SELF', 'You cannot change your own account.')
  }
  if (!STATUSES.includes(status)) {
    return fail(res, 400, 'BAD_STATUS', 'Choose a valid status.')
  }

  res.json({ user: setUserStatus(id, status) })
})

router.patch('/:id/role', (req, res) => {
  const id = Number(req.params.id)
  const role = req.body?.role
  const target = Number.isInteger(id) ? getUserById(id) : undefined

  if (!target) {
    return fail(res, 404, 'NOT_FOUND', 'User not found.')
  }
  if (target.id === req.user.id) {
    return fail(res, 400, 'SELF', 'You cannot change your own account.')
  }
  if (!ROLES.includes(role)) {
    return fail(res, 400, 'BAD_ROLE', 'Choose a valid role.')
  }

  res.json({ user: setUserRole(id, role) })
})

export default router