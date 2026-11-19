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
}