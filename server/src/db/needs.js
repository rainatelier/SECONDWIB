import db from './index.js'

export const CATEGORIES = [
  'Food & water',
  'Hygiene supplies',
  'Cleaning materials',
  'Medical assistance',
  'Temporary shelter',
  'Clothing',
]
export const URGENCIES = ['Low', 'Medium', 'High']
export const STATUSES = ['Reported', 'Verified', 'In Progress', 'Resolved']

const BASE_SELECT = `
  SELECT n.*, u.name AS reporter_name
  FROM needs n
  JOIN users u ON u.id = n.reported_by
`

const findNeed = db.prepare(`${BASE_SELECT} WHERE n.id = ?`)
const allNeeds = db.prepare(`${BASE_SELECT} ORDER BY n.id DESC`)
const needsByUser = db.prepare(
  `${BASE_SELECT} WHERE n.reported_by = ? ORDER BY n.id DESC`
)
const insertNeed = db.prepare(`
  INSERT INTO needs (category, barangay, landmark, people_affected, urgency, contact_number, description, reported_by)
  VALUES (@category, @barangay, @landmark, @people_affected, @urgency, @contact_number, @description, @reported_by)
`)
const insertHistory = db.prepare(
  'INSERT INTO need_status_history (need_id, status, changed_by) VALUES (?, ?, ?)'
)
const updateStatus = db.prepare(`
  UPDATE needs
  SET status = ?, resolved_at = CASE WHEN ? = 'Resolved' THEN datetime('now') ELSE NULL END
  WHERE id = ?
`)

const toIso = (value) => (value ? `${value.replace(' ', 'T')}Z` : null)

function toNeed(row) {
  if (!row) return undefined

  return {
    id: row.id,
    code: `SW-${row.id}`,
    category: row.category,
    barangay: row.barangay,
    landmark: row.landmark,
    peopleAffected: row.people_affected,
    urgency: row.urgency,
    contactNumber: row.contact_number,
    description: row.description,
    status: row.status,
    reportedBy: row.reported_by,
    reporterName: row.reporter_name,
    createdAt: toIso(row.created_at),
    resolvedAt: toIso(row.resolved_at),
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

export function getNeed(id) {
  return toNeed(findNeed.get(id))
}

export function listNeeds() {
  return allNeeds.all().map(toNeed)
}

export function listNeedsByUser(userId) {
  return needsByUser.all(userId).map(toNeed)
}

export function createNeed(data, userId) {
  return inTransaction(() => {
    const result = insertNeed.run({ ...data, reported_by: userId })
    const id = Number(result.lastInsertRowid)
    insertHistory.run(id, 'Reported', userId)
    return getNeed(id)
  })
}

export function changeNeedStatus(id, status, userId) {
  return inTransaction(() => {
    updateStatus.run(status, status, id)
    insertHistory.run(id, status, userId)
    return getNeed(id)
  })
}