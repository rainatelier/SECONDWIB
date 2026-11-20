import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import {
  createItem,
  getItem,
  isDuplicateItem,
  listInventory,
  updateItem,
} from '../db/inventory.js'
import { UNITS } from '../db/offers.js'

const router = Router()

function fail(res, status, code, message) {
  return res.status(status).json({ code, message })
}

function readItem(body) {
  const name = String(body?.name ?? '').trim()
  const category = String(body?.category ?? '').trim()
  const quantity = String(body?.quantity ?? '').trim()
  const threshold = String(body?.threshold ?? '20').trim()
  const unit = body?.unit

  if (!name || name.length > 60) {
    return { error: ['BAD_NAME', 'Enter the item name.'] }
  }
  if (!category || category.length > 40) {
    return { error: ['BAD_CATEGORY', 'Enter or choose a category.'] }
  }
  if (!/^\d{1,6}$/.test(quantity)) {
    return { error: ['BAD_QUANTITY', 'Enter the quantity on hand (0 or more).'] }
  }
  if (!UNITS.includes(unit)) {
    return { error: ['BAD_UNIT', 'Choose a unit.'] }
  }
  if (!/^\d{1,6}$/.test(threshold)) {
    return { error: ['BAD_THRESHOLD', 'Enter the low-stock level (0 or more).'] }
  }

  return {
    data: {
      name,
      category,
      quantity: Number(quantity),
      unit,
      threshold: Number(threshold),
    },
  }
}

router.use(requireAuth, requireRole('admin'))

router.get('/', (req, res) => {
  res.json({ items: listInventory() })
})

router.post('/', (req, res) => {
  const { data, error } = readItem(req.body)

  if (error) return fail(res, 400, error[0], error[1])
  if (isDuplicateItem(data.name, data.unit)) {
    return fail(res, 409, 'DUPLICATE', 'This item already exists. Edit it instead.')
  }

  res.status(201).json({ item: createItem(data) })
})

router.patch('/:id', (req, res) => {
  const id = Number(req.params.id)

  if (!Number.isInteger(id) || !getItem(id)) {
    return fail(res, 404, 'NOT_FOUND', 'Item not found.')
  }

  const { data, error } = readItem(req.body)

  if (error) return fail(res, 400, error[0], error[1])
  if (isDuplicateItem(data.name, data.unit, id)) {
    return fail(res, 409, 'DUPLICATE', 'Another item already uses this name and unit.')
  }

  res.json({ item: updateItem(id, data) })
})

export default router