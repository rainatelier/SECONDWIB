import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import {
  METHODS,
  createDonation,
  decideDonation,
  listDonations,
  listDonationsByUser,
  receiveAllPending,
  referenceUsed,
} from '../db/donations.js'

const router = Router()

const DECISION_ERRORS = {
  NOT_FOUND: [404, 'Donation not found.'],
  NOT_PENDING: [409, 'This donation was already reviewed.'],
  NOT_DECIDED: [409, 'This donation is still pending.'],
  BAD_DECISION: [400, 'Choose a valid decision.'],
}

function fail(res, status, code, message) {
  return res.status(status).json({ code, message })
}

router.use(requireAuth)

router.post('/', requireRole('volunteer', 'organization'), (req, res) => {
  const body = req.body ?? {}
  const amountText = String(body.amount ?? '').replace(/[,\s₱]/g, '')
  const reference = String(body.reference ?? '').trim()
  const donorName = String(body.donorName ?? '').trim() || req.user.name
  const message = String(body.message ?? '').trim()
  const method = body.method
  const amount = Number(amountText)

  if (!/^\d{1,7}(\.\d{1,2})?$/.test(amountText) || amount < 1 || amount > 1000000) {
    return fail(res, 400, 'BAD_AMOUNT', 'Enter an amount between ₱1 and ₱1,000,000.')
  }
  if (!METHODS.includes(method)) {
    return fail(res, 400, 'BAD_METHOD', 'Choose where you sent the money.')
  }
  if (!/^[A-Za-z0-9]{6,30}$/.test(reference)) {
    return fail(
      res,
      400,
      'BAD_REFERENCE',
      'Enter the reference number (6 or more letters or numbers).'
    )
  }
  if (referenceUsed(method, reference)) {
    return fail(res, 409, 'DUPLICATE', 'This reference number was already recorded.')
  }
  if (message.length > 200 || donorName.length > 60) {
    return fail(res, 400, 'TOO_LONG', 'The name or message is too long.')
  }

  const donation = createDonation(
    {
      donor_name: donorName,
      anonymous: body.anonymous ? 1 : 0,
      amount_cents: Math.round(amount * 100),
      method,
      reference,
      message: message || null,
    },
    req.user.id
  )

  res.status(201).json({ donation })
})

router.get('/mine', requireRole('volunteer', 'organization'), (req, res) => {
  res.json({ donations: listDonationsByUser(req.user.id) })
})

router.get('/', requireRole('admin'), (req, res) => {
  res.json({ donations: listDonations() })
})

router.post('/receive-all', requireRole('admin'), (req, res) => {
  receiveAllPending(req.user.id)
  res.json({ donations: listDonations() })
})

router.patch('/:id/decision', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id)
  const result = Number.isInteger(id)
    ? decideDonation(id, req.body?.decision, req.user.id)
    : { error: 'NOT_FOUND' }

  if (result.error) {
    const [status, message] = DECISION_ERRORS[result.error]
    return fail(res, status, result.error, message)
  }

  res.json({ donation: result.donation })
})

export default router