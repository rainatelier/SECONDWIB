import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { getDashboard } from '../db/dashboard.js'
import { listDistributions } from '../db/distributions.js'
import { listDonations } from '../db/donations.js'
import { listInventory } from '../db/inventory.js'
import { listOffers } from '../db/offers.js'

const router = Router()

router.use(requireAuth, requireRole('admin'))

router.get('/', (req, res) => {
  const result = getDashboard(
    String(req.query.range ?? 'monthly'),
    req.query.from,
    req.query.to
  )

  if (result.error) {
    return res.status(400).json({ code: result.error[0], message: result.error[1] })
  }

  res.json(result)
})

router.get('/resources', (req, res) => {
  const donations = listDonations()
  const offers = listOffers()
  const items = listInventory()

  const total = (status) =>
    donations
      .filter((donation) => donation.status === status)
      .reduce((sum, donation) => sum + donation.amount, 0)

  const donationCount = (status) =>
    donations.filter((donation) => donation.status === status).length

  const offerCount = (status) =>
    offers.filter((offer) => offer.status === status).length

  res.json({
    donations: {
      received: total('Received'),
      pending: total('Pending'),
      receivedCount: donationCount('Received'),
      pendingCount: donationCount('Pending'),
    },
    offers: {
      total: offers.length,
      pending: offerCount('Pending'),
      accepted: offerCount('Accepted'),
    },
    inventory: {
      items: items.length,
      low: items.filter((item) => item.status === 'Low').length,
      out: items.filter((item) => item.status === 'Out of stock').length,
    },
    distributions: listDistributions().length,
    recentOffers: offers.slice(0, 4),
    stock: items
      .filter((item) => item.quantity > 0)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5),
  })
})

export default router