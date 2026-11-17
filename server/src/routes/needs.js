import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { findBarangay } from '../data/barangays.js'
import {
  CATEGORIES,
  URGENCIES,
  STATUSES,
  createNeed,
  changeNeedStatus,
  getNeed,
  listNeeds,
  listNeedsByUser,
} from '../db/needs.js'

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

  res.status(201).json({ need })
})

router.get('/mine', requireRole('community'), (req, res) => {
  res.json({ needs: listNeedsByUser(req.user.id) })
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

  res.json({ need: changeNeedStatus(id, status, req.user.id) })
})

export default router