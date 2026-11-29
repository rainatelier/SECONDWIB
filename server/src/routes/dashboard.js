import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { getDashboard, makeBuckets } from '../db/dashboard.js'
import { listDistributions } from '../db/distributions.js'
import { listDonations } from '../db/donations.js'
import { listInventory } from '../db/inventory.js'
import { listMoneyDistributions } from '../db/moneyDistributions.js'
import { listOffers } from '../db/offers.js'

const router = Router()

const sum = (list) => list.reduce((total, item) => total + item.amount, 0)

function phDay(value) {
  const text = String(value)
  const iso = /Z$|[+-]\d\d:\d\d$/.test(text) ? text : `${text.replace(' ', 'T')}Z`
  return new Date(Date.parse(iso) + 8 * 3600000).toISOString().slice(0, 10)
}

function moneyBlock(range) {
  const received = listDonations().filter((donation) => donation.status === 'Received')
  const releases = listMoneyDistributions()
  const within = (day, from, to) => day >= from && day <= to

  const receivedTotal = sum(received)
  const distributedTotal = sum(releases)

  const rangeReceived = received.filter((item) =>
    within(phDay(item.createdAt), range.from, range.to)
  )
  const rangeReleases = releases.filter((item) =>
    within(phDay(item.createdAt), range.from, range.to)
  )

  const shiftDay = (day, days) =>
    new Date(Date.parse(`${day}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10)
  const span = range.days
  const previousFrom = shiftDay(range.from, -span)
  const previousTo = shiftDay(range.from, -1)
  const previousReceived = received.filter((item) =>
    within(phDay(item.createdAt), previousFrom, previousTo)
  )

  const overview = makeBuckets(range.from, range.to).map((bucket) => ({
    label: bucket.label,
    title: bucket.title,
    received: sum(
      received.filter((item) => within(phDay(item.createdAt), bucket.start, bucket.end))
    ),
    distributed: sum(
      releases.filter((item) => within(phDay(item.createdAt), bucket.start, bucket.end))
    ),
  }))

  const byBarangay = new Map()
  for (const item of rangeReleases) {
    byBarangay.set(item.barangay, (byBarangay.get(item.barangay) ?? 0) + item.amount)
  }
  const allocation = [...byBarangay.entries()]
    .map(([barangay, amount]) => ({ barangay, amount }))
    .sort((a, b) => b.amount - a.amount)

  return {
    totals: {
      received: receivedTotal,
      receivedCount: received.length,
      distributed: distributedTotal,
      releases: releases.length,
      remaining: Math.max(0, receivedTotal - distributedTotal),
      share: receivedTotal ? Math.round((distributedTotal / receivedTotal) * 100) : 0,
    },
    period: {
      received: sum(rangeReceived),
      receivedCount: rangeReceived.length,
      distributed: sum(rangeReleases),
      releases: rangeReleases.length,
      remaining: Math.max(0, sum(rangeReceived) - sum(rangeReleases)),
      share: sum(rangeReceived)
        ? Math.round((sum(rangeReleases) / sum(rangeReceived)) * 100)
        : 0,
      previousReceived: sum(previousReceived),
    },
    overview,
    allocation,
  }
}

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

  res.json({ ...result, money: moneyBlock(result.range) })
})

router.get('/resources', (req, res) => {
  const donations = listDonations()
  const offers = listOffers()
  const items = listInventory()

  const total = (status) =>
    donations
      .filter((donation) => donation.status === status)
      .reduce((total, donation) => total + donation.amount, 0)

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