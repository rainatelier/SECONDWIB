import { Router } from 'express'
import { logActivity } from '../db/notifications.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { findBarangay } from '../data/barangays.js'
import { listDonations } from '../db/donations.js'
import {
  createMoneyDistribution,
  deleteMoneyDistribution,
  listMoneyDistributions,
} from '../db/moneyDistributions.js'

const router = Router()

const AMOUNT_FORMAT = /^\d{1,9}(\.\d{1,2})?$/

const sum = (list) => list.reduce((total, item) => total + item.amount, 0)

function summary() {
  const received = sum(listDonations().filter((donation) => donation.status === 'Received'))
  const releases = listMoneyDistributions()
  const distributed = sum(releases)

  return {
    received,
    distributed,
    releases: releases.length,
    balance: Math.max(0, Math.round((received - distributed) * 100) / 100),
  }
}

function fail(res, status, code, message) {
  return res.status(status).json({ code, message })
}

router.use(requireAuth, requireRole('admin'))

router.get('/', (req, res) => {
  res.json({ distributions: listMoneyDistributions(), summary: summary() })
})

router.post('/', (req, res) => {
  const body = req.body ?? {}
  const rawAmount = String(body.amount ?? '').trim()
  const barangay = findBarangay(body.barangay)
  const note = String(body.note ?? '').trim()

  if (!AMOUNT_FORMAT.test(rawAmount) || Number(rawAmount) < 1) {
    return fail(res, 400, 'BAD_AMOUNT', 'Enter a valid amount of at least ₱1.')
  }
  if (!barangay) {
    return fail(res, 400, 'BAD_BARANGAY', 'Choose a barangay from the Batangas City list.')
  }
  if (note.length > 80) {
    return fail(res, 400, 'BAD_NOTE', 'The note can be up to 80 characters.')
  }

  const amount = Number(rawAmount)
  const { balance } = summary()

  if (amount > balance) {
    return fail(
      res,
      409,
      'OVER_BALANCE',
      `That is more than the available balance (₱${balance.toLocaleString('en-PH')}).`
    )
  }

  const distribution = createMoneyDistribution({ barangay, amount, note }, req.user.id)
  logActivity(`${req.user.name} sent ₱${amount.toLocaleString('en-PH')} to ${barangay}`)
  res.status(201).json({ distribution, summary: summary() })
})

router.delete('/:id', (req, res) => {
  if (!deleteMoneyDistribution(Number.parseInt(req.params.id, 10))) {
    return fail(res, 404, 'NOT_FOUND', 'Distribution not found.')
  }
  res.json({ ok: true, summary: summary() })
})

export default router