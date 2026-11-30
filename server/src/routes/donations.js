import { Router } from 'express'
import { logActivity, notifyUser, notifyRoles } from '../db/notifications.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { getUserById } from '../db/users.js'
import { sendDonationReceipt } from '../utils/mailer.js'
import {
  receiptLinks,
  receiptNumber,
  receiptPage,
  receiptRows,
  verifyReceiptSignature,
} from '../utils/receiptDoc.js'
import {
  METHODS,
  createDonation,
  decideDonation,
  deleteRejectedDonation,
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

const peso = (value) => `₱${Number(value).toLocaleString('en-PH')}`

function fail(res, status, code, message) {
  return res.status(status).json({ code, message })
}

// Public, signed link from the receipt email: works without logging in.
router.get('/receipt/:id/:sig', (req, res) => {
  const id = Number(req.params.id)
  const donation = Number.isInteger(id) ? listDonations().find((d) => d.id === id) : null

  if (!donation || donation.status !== 'Received' || !verifyReceiptSignature(id, req.params.sig)) {
    return res.status(404).type('text').send('This receipt link is not valid.')
  }

  const print = req.query.print === '1'
  res.type('html')
  if (!print) {
    res.set('Content-Disposition', `attachment; filename="${receiptNumber(donation)}.html"`)
  }
  res.send(receiptPage(donation, { print }))
})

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

  notifyRoles(['admin'], `New ${peso(donation.amount)} donation from ${donation.donor}.`, '/admin/money')
  notifyUser(req.user.id, `Your ${peso(donation.amount)} donation was sent. Waiting for the admin to confirm.`, '/volunteer/activities')
  logActivity(`${req.user.name} sent a ${peso(donation.amount)} donation`)
  res.status(201).json({ donation })
})

router.get('/mine', requireRole('volunteer', 'organization'), (req, res) => {
  res.json({ donations: listDonationsByUser(req.user.id) })
})

router.get('/', requireRole('admin'), (req, res) => {
  res.json({ donations: listDonations() })
})

router.post('/receive-all', requireRole('admin'), (req, res) => {
  const pending = listDonations().filter((d) => d.status === 'Pending')
  receiveAllPending(req.user.id)
  pending.forEach((d) =>
    notifyUser(d.donatedBy, `Your ${peso(d.amount)} donation was marked received.`, '/volunteer/activities')
  )
  if (pending.length) {
    logActivity(`${req.user.name} received ${pending.length} pending donation${pending.length > 1 ? 's' : ''}`)
  }
  res.json({ donations: listDonations() })
})

// Email the official receipt to the person who sent the donation.
router.post('/:id/send-receipt', requireRole('admin'), async (req, res) => {
  const id = Number(req.params.id)
  const donation = Number.isInteger(id) ? listDonations().find((d) => d.id === id) : null

  if (!donation) return fail(res, 404, 'NOT_FOUND', 'Donation not found.')
  if (donation.status !== 'Received') {
    return fail(res, 409, 'NOT_RECEIVED', 'Only a received donation has a receipt.')
  }

  const donor = getUserById(donation.donatedBy)
  if (!donor?.email) {
    return fail(res, 404, 'NO_EMAIL', 'This donor has no email address on file.')
  }

  const number = receiptNumber(donation)

  try {
    await sendDonationReceipt(donor.email, {
      name: donor.name,
      donor: donation.donor,
      number,
      amount: peso(donation.amount),
      rows: receiptRows(donation),
      receiptHtml: receiptPage(donation),
      ...receiptLinks(donation.id),
    })
  } catch (error) {
    console.error('receipt email failed:', error.message)
    return fail(res, 502, 'MAIL_FAILED', 'The email could not be sent. Check the mail settings.')
  }

  notifyUser(donation.donatedBy, `Your receipt ${number} was sent to ${donor.email}.`, '/volunteer/activities')
  logActivity(`${req.user.name} sent receipt ${number} to the donor`)
  res.json({ sentTo: donor.email })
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

  const d = result.donation
  const verb = String(d.status).toLowerCase()
  notifyUser(d.donatedBy, `Your ${peso(d.amount)} donation was marked ${verb}.`, '/volunteer/activities')
  logActivity(`${req.user.name} marked a ${peso(d.amount)} donation as ${verb}`)
  res.json({ donation: d })
})

router.delete('/:id', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id)
  const result = Number.isInteger(id) ? deleteRejectedDonation(id) : { error: 'NOT_FOUND' }

  if (result.error === 'NOT_FOUND') return fail(res, 404, 'NOT_FOUND', 'Donation not found.')
  if (result.error) return fail(res, 409, result.error, 'Only rejected donations can be deleted.')

  logActivity(`${req.user.name} deleted a rejected ${peso(result.donation.amount)} donation record`)
  res.json({ ok: true })
})

export default router