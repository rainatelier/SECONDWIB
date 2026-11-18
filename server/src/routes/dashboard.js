import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { getDashboard } from '../db/dashboard.js'

const router = Router()

router.get('/', requireAuth, requireRole('admin'), (req, res) => {
  res.json(getDashboard(String(req.query.range ?? '30d')))
})

export default router