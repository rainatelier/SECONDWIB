import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { listPrograms, toggleProgramJoin } from '../db/programs.js'

const router = Router()

const JOIN_ERRORS = {
  NOT_FOUND: [404, 'Program not found.'],
  FULL: [409, 'This program is full.'],
}

router.use(requireAuth)

router.get('/', requireRole('community', 'admin'), (req, res) => {
  res.json({ programs: listPrograms(req.user.id) })
})

router.post('/:id/join', requireRole('community'), (req, res) => {
  const result = toggleProgramJoin(Number.parseInt(req.params.id, 10), req.user.id)

  if (result.error) {
    const [status, message] = JOIN_ERRORS[result.error]
    return res.status(status).json({ code: result.error, message })
  }

  res.json({ program: result.program })
})

export default router