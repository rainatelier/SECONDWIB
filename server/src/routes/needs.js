import { Router } from 'express'
import { logActivity, notifyRoles, notifyUser } from '../db/notifications.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { findBarangay } from '../data/barangays.js'
import {
  CATEGORIES,
  URGENCIES,
  STATUSES,
  createNeed,
  changeNeedStatus,
  getNeed,
  getNeedHistory,
  listNeeds,
  listNeedsByUser,
  withdrawNeed,
} from '../db/needs.js'
import { listMoneyDistributions } from '../db/moneyDistributions.js'

const router = Router()

function fail(res, status, code, message) {
  return res.status(status).json({ code, message })
}

router.use(requireAuth)

router.post('/', requireRole('community'), (req, res) => {
  const body = req.body ?? {}
  const barangay = findBarangay(body.barangay)
  const people = String(body.peopleAffected ?? '').trim()
  const contact = String(body.contactNumber ?? '').trim()
  const description = String(body.description ?? '').trim()
  const landmark = String(body.landmark ?? '').trim()
  const urgency = body.urgency ?? 'Medium'

  if (!CATEGORIES.includes(body.category)) {
    return fail(res, 400, 'BAD_CATEGORY', 'Choose the type of assistance.')
  }
  if (!barangay) {
    return fail(res, 400, 'BAD_BARANGAY', 'Choose a barangay from the Batangas City list.')
  }
  if (!/^[1-9]\d{0,5}$/.test(people)) {
    return fail(res, 400, 'BAD_PEOPLE', 'Enter the number of people affected.')
  }
  if (!URGENCIES.includes(urgency)) {
    return fail(res, 400, 'BAD_URGENCY', 'Choose an urgency level.')
  }
  if (contact && !/^[0-9+\-\s]{7,20}$/.test(contact)) {
    return fail(res, 400, 'BAD_CONTACT', 'Enter a valid contact number.')
  }
  if (description.length < 5) {
    return fail(res, 400, 'BAD_DESCRIPTION', 'Describe the need (at least 5 characters).')
  }
  if (description.length > 300 || landmark.length > 80) {
    return fail(res, 400, 'TOO_LONG', 'The description or landmark is too long.')
  }

  const need = createNeed(
    {
      category: body.category,
      barangay,
      landmark: landmark || null,
      people_affected: Number(people),
      urgency,
      contact_number: contact || null,
      description,
    },
    req.user.id
  )

  notifyRoles(['admin'], `New ${need.category.toLowerCase()} need reported in ${need.barangay}.`, '/admin/needs')
  res.status(201).json({ need })
})

router.get('/mine', requireRole('community'), (req, res) => {
  res.json({ needs: listNeedsByUser(req.user.id) })
})

// Totals per barangay for the community Barangay Map. It never returns
// individual reports, so other people's reports stay private.
router.get('/map', requireRole('community', 'admin'), (req, res) => {
  const barangays = {}

  for (const need of listNeeds()) {
    const row = (barangays[need.barangay] ??= {
      total: 0,
      statuses: [],
    })
    row.total += 1
    row.statuses.push(need.status)
  }

  const aid = {}

  for (const item of listMoneyDistributions()) {
    const row = (aid[item.barangay] ??= { total: 0, entries: [] })
    row.total += item.amount
    row.entries.push({
      createdAt: item.createdAt,
      amount: item.amount,
      note: item.note,
    })
  }

  res.json({ barangays, aid })
})

router.get('/:id/history', requireRole('community'), (req, res) => {
  const id = Number(req.params.id)
  const need = Number.isInteger(id) ? getNeed(id) : undefined

  if (!need || need.reportedBy !== req.user.id) {
    return fail(res, 404, 'NOT_FOUND', 'Report not found.')
  }

  res.json({ history: getNeedHistory(id) })
})

router.delete('/:id', requireRole('community'), (req, res) => {
  const id = Number(req.params.id)
  const need = Number.isInteger(id) ? getNeed(id) : undefined

  if (!need || need.reportedBy !== req.user.id) {
    return fail(res, 404, 'NOT_FOUND', 'Report not found.')
  }
  if (need.status !== 'Reported') {
    return fail(
      res,
      409,
      'NOT_WITHDRAWABLE',
      'Only reports that have not been verified yet can be withdrawn.'
    )
  }
  if (!withdrawNeed(id)) {
    return fail(res, 409, 'NOT_WITHDRAWABLE', 'This report can no longer be withdrawn.')
  }

  logActivity(`${req.user.name} withdrew report SW-${id}`)
  res.json({ ok: true })
})

router.get('/', requireRole('admin'), (req, res) => {
  res.json({ needs: listNeeds() })
})

router.patch('/:id/status', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id)
  const status = req.body?.status
  const need = Number.isInteger(id) ? getNeed(id) : undefined

  if (!need) {
    return fail(res, 404, 'NOT_FOUND', 'Need not found.')
  }
  if (!STATUSES.includes(status)) {
    return fail(res, 400, 'BAD_STATUS', 'Choose a valid status.')
  }
  if (need.status === status) {
    return res.json({ need })
  }

  const updated = changeNeedStatus(id, status, req.user.id)
  notifyUser(need.reportedBy, `Your report SW-${id} is now ${status}.`, '/community/my-reports')
  logActivity(`${req.user.name} marked SW-${id} as ${status}`)
  res.json({ need: updated })
})

export default router