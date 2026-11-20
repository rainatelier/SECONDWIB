import db from './index.js'
import { removeStock } from './inventory.js'

const findNeed = db.prepare('SELECT id, status FROM needs WHERE id = ?')
const findItem = db.prepare('SELECT id, quantity FROM inventory_items WHERE id = ?')
const insertDistribution = db.prepare(
  'INSERT INTO distributions (need_id, inventory_item_id, quantity, assigned_by) VALUES (?, ?, ?, ?)'
)
const startProgress = db.prepare(
  "UPDATE needs SET status = 'In Progress', resolved_at = NULL WHERE id = ?"
)
const insertHistory = db.prepare(
  'INSERT INTO need_status_history (need_id, status, changed_by) VALUES (?, ?, ?)'
)
const allDistributions = db.prepare(`
  SELECT d.id, d.need_id, d.quantity, d.created_at,
         i.name AS item_name, i.unit, i.category,
         u.name AS assigned_by_name
  FROM distributions d
  JOIN inventory_items i ON i.id = d.inventory_item_id
  JOIN users u ON u.id = d.assigned_by
  ORDER BY d.created_at DESC, d.id DESC
`)

const toIso = (value) => `${value.replace(' ', 'T')}Z`

function toDistribution(row) {
  return {
    id: row.id,
    needId: row.need_id,
    quantity: row.quantity,
    itemName: row.item_name,
    unit: row.unit,
    category: row.category,
    assignedBy: row.assigned_by_name,
    createdAt: toIso(row.created_at),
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

export function listDistributions() {
  return allDistributions.all().map(toDistribution)
}

export function assignItems(needId, items, adminId) {
  return inTransaction(() => {
    const need = findNeed.get(needId)

    if (!need) return { error: 'NOT_FOUND' }
    if (need.status === 'Resolved') return { error: 'RESOLVED' }
    if (!items.length) return { error: 'NO_ITEMS' }

    const seen = new Set()

    for (const { itemId, quantity } of items) {
      const item = findItem.get(itemId)

      if (!item || seen.has(itemId)) return { error: 'BAD_ITEM' }
      seen.add(itemId)

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > item.quantity) {
        return { error: 'BAD_QUANTITY' }
      }
    }

    items.forEach(({ itemId, quantity }) => {
      removeStock(itemId, quantity)
      insertDistribution.run(needId, itemId, quantity, adminId)
    })

    if (need.status !== 'In Progress') {
      if (need.status === 'Reported') insertHistory.run(needId, 'Verified', adminId)
      startProgress.run(needId)
      insertHistory.run(needId, 'In Progress', adminId)
    }

    return { ok: true }
  })
}