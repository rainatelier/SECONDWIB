import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { listInventory } from '../db/inventory.js'

const router = Router()

router.get('/', requireAuth, requireRole('admin'), (req, res) => {
  res.json({ items: listInventory() })
})

export default router