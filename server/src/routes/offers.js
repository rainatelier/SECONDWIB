import { Router } from 'express'
import { logActivity, notifyRoles, notifyUser } from '../db/notifications.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { findBarangay } from '../data/barangays.js'
import {
  HANDOVERS,
  UNITS,
  acceptOffer,
  createOffer,
  listOffers,
  listOffersByUser,
  rejectOffer,
  undoOffer,
} from '../db/offers.js'

const router = Router()

const DECISION_ERRORS = {
  NOT_FOUND: [404, 'Offer not found.'],
  NOT_PENDING: [409, 'This offer was already reviewed.'],
  NOT_DECIDED: [409, 'This offer is still pending.'],
  STOCK_USED: [
    409,
    'Some of this stock was already used, so the offer cannot be undone.',
  ],
  BAD_DECISION: [400, 'Choose a valid decision.'],
}

function fail(res, status, code, message) {
  return res.status(status).json({ code, message })
}

const todayPh = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10)

router.use(requireAuth)

router.post('/', requireRole('volunteer', 'organization', 'community'), (req, res) => {
  const body = req.body ?? {}
  const item = String(body.item ?? '').trim()
  const category = String(body.category ?? '').trim()
  const quantity = String(body.quantity ?? '').trim()
  const message = String(body.message ?? '').trim()
  const donorName = String(body.donorName ?? '').trim() || req.user.name
  const date = String(body.preferredDate ?? '').trim()
  const contact = String(body.contactNumber ?? '').trim()
  const handover = body.handover
  const barangay = handover === 'Deliver' ? findBarangay(body.barangay) : null

  if (!item || item.length > 60) {
    return fail(res, 400, 'BAD_ITEM', 'Enter the item name.')
  }
  if (!category || category.length > 40) {
    return fail(res, 400, 'BAD_CATEGORY', 'Enter or choose a category.')
  }
  if (!/^[1-9]\d{0,5}$/.test(quantity)) {
    return fail(res, 400, 'BAD_QUANTITY', 'Enter a quantity of 1 or more.')
  }
  if (!UNITS.includes(body.unit)) {
    return fail(res, 400, 'BAD_UNIT', 'Choose a unit.')
  }
  if (!HANDOVERS.includes(handover)) {
    return fail(res, 400, 'BAD_HANDOVER', 'Choose how you will hand it over.')
  }
  if (handover === 'Deliver' && !barangay) {
    return fail(res, 400, 'BAD_BARANGAY', 'Choose the barangay for delivery.')
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayPh()) {
    return fail(res, 400, 'BAD_DATE', 'Choose a preferred date (today or later).')
  }
  if (!/^[0-9+\-\s]{7,20}$/.test(contact)) {
    return fail(res, 400, 'BAD_CONTACT', 'Enter a valid contact number.')
  }
  if (message.length > 200 || donorName.length > 60) {
    return fail(res, 400, 'TOO_LONG', 'The name or message is too long.')
  }

  const offer = createOffer(
    {
      item,
      category,
      quantity: Number(quantity),
      unit: body.unit,
      donor_name: donorName,
      anonymous: body.anonymous ? 1 : 0,
      message: message || null,
      handover,
      barangay,
      preferred_date: date,
      contact_number: contact,
    },
    req.user.id
  )

  notifyRoles(['admin'], `New offer: ${offer.quantity} ${offer.unit} of ${offer.item}.`, '/admin/offers')
  logActivity(`${req.user.name} offered ${offer.quantity} ${offer.unit} of ${offer.item}`)
  res.status(201).json({ offer })
})

router.get('/mine', requireRole('volunteer', 'organization', 'community'), (req, res) => {
  res.json({ offers: listOffersByUser(req.user.id) })
})

router.get('/', requireRole('admin'), (req, res) => {
  res.json({ offers: listOffers() })
})

router.patch('/:id/decision', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id)
  const decision = req.body?.decision
  const reason = String(req.body?.reason ?? '').trim().slice(0, 150)

  let result = { error: 'BAD_DECISION' }

  if (Number.isInteger(id)) {
    if (decision === 'accept') result = acceptOffer(id, req.user.id)
    if (decision === 'reject') result = rejectOffer(id, reason, req.user.id)
    if (decision === 'undo') result = undoOffer(id)
  }

  if (result.error) {
    const [status, message] = DECISION_ERRORS[result.error]
    return fail(res, status, result.error, message)
  }

  const offer = result.offer
  const verb = { accept: 'accepted', reject: 'declined', undo: 'moved back to pending' }[decision]
  notifyUser(offer.offeredBy, `Your offer of ${offer.item} was ${verb}.`)
  logActivity(`${req.user.name} ${verb} an offer of ${offer.item}`)
  res.json({ offer })
})

export default router