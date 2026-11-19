import db from './index.js'

const allItems = db.prepare('SELECT * FROM inventory_items ORDER BY lower(name)')
const findByNameUnit = db.prepare(
  'SELECT * FROM inventory_items WHERE lower(name) = lower(?) AND unit = ?'
)
const findItem = db.prepare('SELECT * FROM inventory_items WHERE id = ?')
const insertItem = db.prepare(
  'INSERT INTO inventory_items (name, category, quantity, unit) VALUES (?, ?, ?, ?)'
)
const increase = db.prepare(
  'UPDATE inventory_items SET quantity = quantity + ? WHERE id = ?'
)
const decrease = db.prepare(
  'UPDATE inventory_items SET quantity = quantity - ? WHERE id = ?'
)

function stockStatus(item) {
  if (item.quantity === 0) return 'Out of stock'
  if (item.quantity <= item.threshold) return 'Low'
  return 'Available'
}

function toItem(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    quantity: row.quantity,
    unit: row.unit,
    threshold: row.threshold,
    status: stockStatus(row),
  }
}

export function listInventory() {
  return allItems.all().map(toItem)
}

export function addStock({ name, category, quantity, unit }) {
  const existing = findByNameUnit.get(name, unit)

  if (existing) {
    increase.run(quantity, existing.id)
    return existing.id
  }

  const result = insertItem.run(name, category, quantity, unit)
  return Number(result.lastInsertRowid)
}

export function removeStock(itemId, quantity) {
  const item = findItem.get(itemId)

  if (!item || item.quantity < quantity) return false

  decrease.run(quantity, itemId)
  return true
}