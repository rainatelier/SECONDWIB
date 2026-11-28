import { Router } from 'express'
import { logActivity, notifyUser } from '../db/notifications.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { assignItems, listDistributions } from '../db/distributions.js'
import { getNeed } from '../db/needs.js'

const router = Router()

const ERRORS = {
  NOT_FOUND: [404, 'Need not found.'],
  RESOLVED: [409, 'This need is already resolved.'],
  NO_ITEMS: [400, 'Choose at least one item.'],
  BAD_ITEM: [400, 'Choose each item only once.'],
  BAD_QUANTITY: [400, 'Enter a quantity between 1 and the stock on hand.'],
}

router.use(requireAuth, requireRole('admin'))

router.get('/', (req, res) => {
  res.json({ distributions: listDistributions() })
})

router.post('/', (req, res) => {
  const needId = Number(req.body?.needId)
  const items = Array.isArray(req.body?.items)
    ? req.body.items.map((item) => ({
        itemId: Number(item.itemId),
        quantity: Number(item.quantity),
      }))
    : []

  const result = Number.isInteger(needId)
    ? assignItems(needId, items, req.user.id)
    : { error: 'NOT_FOUND' }

  if (result.error) {
    const [status, message] = ERRORS[result.error]
    return res.status(status).json({ code: result.error, message })
  }

  const need = getNeed(needId)
  if (need) notifyUser(need.reportedBy, `Aid items were assigned to your report SW-${needId}.`, '/community/my-reports')
  logActivity(`${req.user.name} assigned items to SW-${needId}`)
  res.status(201).json({ ok: true })
})

export default router