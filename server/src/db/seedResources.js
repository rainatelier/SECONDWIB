import db from './index.js'

const INVENTORY = [
  ['Bottled water 500ml', 'Water / Beverages', 320, 'bottles', 100],
  ['Rice (25kg sack)', 'Food', 48, 'kg', 50],
  ['Canned sardines', 'Food', 210, 'cans', 80],
  ['Instant noodles', 'Food', 0, 'boxes', 30],
  ['Hygiene kit', 'Hygiene / Medicine', 64, 'sets', 40],
  ['Paracetamol 500mg', 'Hygiene / Medicine', 9, 'boxes', 20],
  ['Blankets', 'Shelter / Blankets', 85, 'pcs', 50],
]

const OFFERS = [
  { by: 'greencross', donor: 'Green Cross PH', item: 'Bottled water', category: 'Water / Beverages', quantity: 50, unit: 'bottles', handover: 'Drop-off', status: 'Pending', daysAgo: 2 },
  { by: 'summer', donor: 'Summer Rain De Ocampo', item: 'Blankets', category: 'Shelter / Blankets', quantity: 40, unit: 'pcs', handover: 'Pick-up', status: 'Pending', daysAgo: 3 },
  { by: 'pedro', donor: 'Sunrise Foundation', item: 'Tents (family)', category: 'Shelter / Blankets', quantity: 10, unit: 'pcs', handover: 'Drop-off', status: 'Pending', daysAgo: 5 },
  { by: 'greencross', donor: 'Green Cross PH', item: 'Hygiene kit', category: 'Hygiene / Medicine', quantity: 60, unit: 'sets', handover: 'Deliver', barangay: 'Bolbok', status: 'Pending', daysAgo: 6 },
  { by: 'summer', donor: 'Summer Rain De Ocampo', item: 'Rice (25kg sack)', category: 'Food', quantity: 100, unit: 'kg', handover: 'Drop-off', status: 'Accepted', stock: 'Rice (25kg sack)', daysAgo: 12 },
  { by: 'greencross', donor: 'Green Cross PH', item: 'Canned sardines', category: 'Food', quantity: 120, unit: 'cans', handover: 'Pick-up', status: 'Accepted', stock: 'Canned sardines', daysAgo: 15 },
  { by: 'pedro', donor: 'Pedro Villanueva', item: 'Used laptops', category: 'Electronics', quantity: 5, unit: 'pcs', handover: 'Drop-off', status: 'Rejected', reason: 'Not a relief item', daysAgo: 10 },
  { by: 'summer', donor: 'Summer Rain De Ocampo', item: 'Paracetamol 500mg', category: 'Hygiene / Medicine', quantity: 20, unit: 'boxes', handover: 'Drop-off', status: 'Accepted', stock: 'Paracetamol 500mg', daysAgo: 18 },
]

const DONATIONS = [
  { by: 'summer', donor: 'Carla Mendoza', amount: 2500, method: 'GCash', reference: 'GC88219043', status: 'Received', daysAgo: 9 },
  { by: 'greencross', donor: 'Green Cross PH', anonymous: 1, amount: 10000, method: 'BDO Transfer', reference: 'BDO20261008', status: 'Received', daysAgo: 8 },
  { by: 'summer', donor: 'Mark Tan', amount: 500, method: 'Maya QR', reference: 'MY55120077', status: 'Pending', daysAgo: 1 },
  { by: 'pedro', donor: 'Peter Go', amount: 3000, method: 'BDO Transfer', reference: 'BDO20261012', status: 'Pending', daysAgo: 1 },
  { by: 'summer', donor: 'Rosa Villanueva', amount: 1500, method: 'GCash', reference: 'GC77100235', status: 'Received', daysAgo: 14 },
  { by: 'pedro', donor: 'Sunrise Foundation', amount: 5000, method: 'BDO Transfer', reference: 'BDO20261001', status: 'Received', daysAgo: 20 },
  { by: 'summer', donor: 'Joel Cruz', amount: 200, method: 'GCash', reference: 'GC11200987', status: 'Rejected', daysAgo: 6 },
]

const stamp = (daysAgo) =>
  new Date(Date.now() - daysAgo * 86400000)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ')

export function seedResources(ids) {
  const insertItem = db.prepare(
    'INSERT INTO inventory_items (name, category, quantity, unit, threshold) VALUES (?, ?, ?, ?, ?)'
  )
  INVENTORY.forEach((row) => insertItem.run(...row))

  const itemIds = Object.fromEntries(
    db
      .prepare('SELECT id, name FROM inventory_items')
      .all()
      .map((item) => [item.name, item.id])
  )

  const insertOffer = db.prepare(`
    INSERT INTO offers (item, category, quantity, unit, donor_name, anonymous, message, handover, barangay, preferred_date, contact_number, status, reason, offered_by, created_at, decided_at, decided_by, inventory_item_id)
    VALUES (@item, @category, @quantity, @unit, @donor_name, 0, NULL, @handover, @barangay, @preferred_date, '0917 555 0142', @status, @reason, @offered_by, @created_at, @decided_at, @decided_by, @inventory_item_id)
  `)

  OFFERS.forEach((offer) => {
    const decided = offer.status !== 'Pending'

    insertOffer.run({
      item: offer.item,
      category: offer.category,
      quantity: offer.quantity,
      unit: offer.unit,
      donor_name: offer.donor,
      handover: offer.handover,
      barangay: offer.barangay ?? null,
      preferred_date: stamp(offer.daysAgo - 3).slice(0, 10),
      status: offer.status,
      reason: offer.reason ?? null,
      offered_by: ids[offer.by],
      created_at: stamp(offer.daysAgo),
      decided_at: decided ? stamp(Math.max(offer.daysAgo - 1, 0)) : null,
      decided_by: decided ? ids.annika : null,
      inventory_item_id: offer.stock ? itemIds[offer.stock] : null,
    })
  })

  const insertDonation = db.prepare(`
    INSERT INTO donations (donor_name, anonymous, amount_cents, method, reference, status, donated_by, created_at, decided_at, decided_by)
    VALUES (@donor_name, @anonymous, @amount_cents, @method, @reference, @status, @donated_by, @created_at, @decided_at, @decided_by)
  `)

  DONATIONS.forEach((donation) => {
    const decided = donation.status !== 'Pending'

    insertDonation.run({
      donor_name: donation.donor,
      anonymous: donation.anonymous ?? 0,
      amount_cents: donation.amount * 100,
      method: donation.method,
      reference: donation.reference,
      status: donation.status,
      donated_by: ids[donation.by],
      created_at: stamp(donation.daysAgo),
      decided_at: decided ? stamp(Math.max(donation.daysAgo - 1, 0)) : null,
      decided_by: decided ? ids.annika : null,
    })
  })

  
  const insertDistribution = db.prepare(
    'INSERT INTO distributions (need_id, inventory_item_id, quantity, assigned_by, created_at) VALUES (?, ?, ?, ?, ?)'
  )

  const DISTRIBUTIONS = [
    [1, 'Bottled water 500ml', 60, 3],
    [1, 'Canned sardines', 40, 3],
    [5, 'Blankets', 30, 2],
  ]

  DISTRIBUTIONS.forEach(([needId, stock, quantity, daysAgo]) => {
    insertDistribution.run(needId, itemIds[stock], quantity, ids.annika, stamp(daysAgo))
  })

  
  const insertPost = db.prepare(
    'INSERT INTO announcements (title, body, category, audience, pinned, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  )

  const POSTS = [
    ['Welcome to SECOND WAVE', 'Report needs, offer goods and follow every step of the recovery in one place.', 'Announcement', 'Everyone', 1, 12],
    ['Relief distribution schedule', 'Goods are given out every Saturday, 8 AM, at the barangay hall. Bring a valid ID.', 'Announcement', 'Community', 0, 8],
    ['Free medical check-up this week', 'Open to all residents of Bolbok and nearby barangays this Saturday.', 'Update', 'Community', 0, 4],
    ['Posting guidelines', 'Offers need an item name, a quantity and a preferred date. Hand-over details are shown on the form.', 'Volunteers', 'Volunteers', 0, 9],
    ['Thank you, volunteers', 'Thank you to everyone who has offered goods and donations so far.', 'Update', 'Everyone', 0, 2],
  ]

  POSTS.forEach(([title, body, category, audience, pinned, daysAgo]) => {
    insertPost.run(title, body, category, audience, pinned, ids.annika, stamp(daysAgo))
  })
}