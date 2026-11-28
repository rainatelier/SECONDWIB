import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { listBell, markAllBellRead, markBellRead } from '../db/notifications.js'

const router = Router()

router.use(requireAuth)

router.get('/', (req, res) => {
  res.json(listBell(req.user.id))
})

router.post('/read-all', (req, res) => {
  markAllBellRead(req.user.id)
  res.json(listBell(req.user.id))
})

router.post('/:id/read', (req, res) => {
  markBellRead(Number(req.params.id), req.user.id)
  res.json(listBell(req.user.id))
})

export default router