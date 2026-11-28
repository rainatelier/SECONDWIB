import db from './index.js'

export function initMoneyDistributionTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS money_distributions (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      barangay     TEXT NOT NULL,
      amount       REAL NOT NULL CHECK (amount > 0),
      note         TEXT,
      recorded_by  INTEGER,
      created_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_money_distributions_created ON money_distributions(created_at);
  `)
}

initMoneyDistributionTables()

const mapRow = (r) => ({
  id: r.id,
  barangay: r.barangay,
  amount: r.amount,
  note: r.note,
  createdAt: r.created_at,
})

export function listMoneyDistributions() {
  return db
    .prepare('SELECT * FROM money_distributions ORDER BY created_at DESC, id DESC')
    .all()
    .map(mapRow)
}

export function createMoneyDistribution({ barangay, amount, note }, userId) {
  const info = db
    .prepare(
      'INSERT INTO money_distributions (barangay, amount, note, recorded_by) VALUES (?, ?, ?, ?)'
    )
    .run(barangay, amount, note || null, userId)

  return mapRow(
    db.prepare('SELECT * FROM money_distributions WHERE id = ?').get(Number(info.lastInsertRowid))
  )
}

export function deleteMoneyDistribution(id) {
  return db.prepare('DELETE FROM money_distributions WHERE id = ?').run(id).changes > 0
}

export function seedMoneyDistributions(ids = {}) {
  db.exec('DELETE FROM money_distributions;')
  db.exec("DELETE FROM sqlite_sequence WHERE name = 'money_distributions';")

  const add = db.prepare(
    `INSERT INTO money_distributions (barangay, amount, note, recorded_by, created_at)
     VALUES (?, ?, ?, ?, datetime('now', ?))`
  )
  const admin = ids.annika ?? null
  add.run('Alangilan', 3000, 'Water and food packs', admin, '-5 days')
  add.run('Libjo', 2500, 'Tarpaulins and blankets', admin, '-3 days')
  add.run('Barangay 5', 1500, 'Cleaning materials', admin, '-2 days')
}