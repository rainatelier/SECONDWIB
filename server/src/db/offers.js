import db from './index.js'
import { addStock, removeStock } from './inventory.js'

export const UNITS = ['pcs', 'bottles', 'boxes', 'kg', 'packs', 'cans', 'sets', 'liters']
export const HANDOVERS = ['Drop-off', 'Pick-up', 'Deliver']

const BASE = `
  SELECT o.*
  FROM offers o
  JOIN users u ON u.id = o.offered_by
`

const findOffer = db.prepare(`${BASE} WHERE o.id = ?`)
const allOffers = db.prepare(`${BASE} ORDER BY o.created_at DESC, o.id DESC`)
const offersByUser = db.prepare(
  `${BASE} WHERE o.offered_by = ? ORDER BY o.created_at DESC, o.id DESC`
)
const insertOffer = db.prepare(`
  INSERT INTO offers (item, category, quantity, unit, donor_name, anonymous, message, handover, barangay, preferred_date, contact_number, offered_by)
  VALUES (@item, @category, @quantity, @unit, @donor_name, @anonymous, @message, @handover, @barangay, @preferred_date, @contact_number, @offered_by)
`)
const decide = db.prepare(`
  UPDATE offers
  SET status = ?, reason = ?, decided_at = datetime('now'), decided_by = ?, inventory_item_id = ?
  WHERE id = ?
`)
const reopen = db.prepare(`
  UPDATE offers
  SET status = 'Pending', reason = NULL, decided_at = NULL, decided_by = NULL, inventory_item_id = NULL
  WHERE id = ?
`)

const toIso = (value) => (value ? `${value.replace(' ', 'T')}Z` : null)

function toOffer(row) {
  if (!row) return undefined

  return {
    id: row.id,
    item: row.item,
    category: row.category,
    quantity: row.quantity,
    unit: row.unit,
    donor: row.anonymous ? 'Anonymous' : row.donor_name,
    anonymous: Boolean(row.anonymous),
    message: row.message,
    handover: row.handover,
    barangay: row.barangay,
    preferredDate: row.preferred_date,
    contactNumber: row.contact_number,
    status: row.status,
    reason: row.reason,
    offeredBy: row.offered_by,
    createdAt: toIso(row.created_at),
    decidedAt: toIso(row.decided_at),
  }
}

function inTransaction(work) {
  db.exec('BEGIN')
  try {
    const result = work()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function getOffer(id) {
  return toOffer(findOffer.get(id))
}

export function listOffers() {
  return allOffers.all().map(toOffer)
}

export function listOffersByUser(userId) {
  return offersByUser.all(userId).map(toOffer)
}

export function createOffer(data, userId) {
  const result = insertOffer.run({ ...data, offered_by: userId })
  return getOffer(Number(result.lastInsertRowid))
}

export function acceptOffer(id, adminId) {
  return inTransaction(() => {
    const offer = findOffer.get(id)

    if (!offer) return { error: 'NOT_FOUND' }
    if (offer.status !== 'Pending') return { error: 'NOT_PENDING' }

    const itemId = addStock({
      name: offer.item,
      category: offer.category,
      quantity: offer.quantity,
      unit: offer.unit,
    })

    decide.run('Accepted', null, adminId, itemId, id)
    return { offer: getOffer(id) }
  })
}

export function rejectOffer(id, reason, adminId) {
  return inTransaction(() => {
    const offer = findOffer.get(id)

    if (!offer) return { error: 'NOT_FOUND' }
    if (offer.status !== 'Pending') return { error: 'NOT_PENDING' }

    decide.run('Rejected', reason || null, adminId, null, id)
    return { offer: getOffer(id) }
  })
}

export function undoOffer(id) {
  return inTransaction(() => {
    const offer = findOffer.get(id)

    if (!offer) return { error: 'NOT_FOUND' }
    if (offer.status === 'Pending') return { error: 'NOT_DECIDED' }

    if (
      offer.status === 'Accepted' &&
      !removeStock(offer.inventory_item_id, offer.quantity)
    ) {
      return { error: 'STOCK_USED' }
    }

    reopen.run(id)
    return { offer: getOffer(id) }
  })
}