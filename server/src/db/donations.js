import db from './index.js'

export const METHODS = ['GCash', 'Maya QR', 'BDO Transfer']

const findDonation = db.prepare('SELECT * FROM donations WHERE id = ?')
const findAdminName = db.prepare('SELECT name FROM users WHERE id = ?')
const allDonations = db.prepare(
  'SELECT * FROM donations ORDER BY created_at DESC, id DESC'
)
const donationsByUser = db.prepare(
  'SELECT * FROM donations WHERE donated_by = ? ORDER BY created_at DESC, id DESC'
)
const findReference = db.prepare(
  'SELECT id FROM donations WHERE method = ? AND upper(reference) = upper(?)'
)
const insertDonation = db.prepare(`
  INSERT INTO donations (donor_name, anonymous, amount_cents, method, reference, message, donated_by)
  VALUES (@donor_name, @anonymous, @amount_cents, @method, @reference, @message, @donated_by)
`)
const setStatus = db.prepare(`
  UPDATE donations
  SET status = ?, decided_at = datetime('now'), decided_by = ?
  WHERE id = ?
`)
const reopen = db.prepare(`
  UPDATE donations
  SET status = 'Pending', decided_at = NULL, decided_by = NULL
  WHERE id = ?
`)
const receiveAll = db.prepare(`
  UPDATE donations
  SET status = 'Received', decided_at = datetime('now'), decided_by = ?
  WHERE status = 'Pending'
`)

const toIso = (value) => (value ? `${value.replace(' ', 'T')}Z` : null)

function toDonation(row) {
  if (!row) return undefined

  return {
    id: row.id,
    donor: row.anonymous ? 'Anonymous' : row.donor_name,
    anonymous: Boolean(row.anonymous),
    amount: row.amount_cents / 100,
    method: row.method,
    reference: row.reference,
    message: row.message,
    status: row.status,
    donatedBy: row.donated_by,
    createdAt: toIso(row.created_at),
    decidedAt: toIso(row.decided_at),
    decidedByName: row.decided_by ? findAdminName.get(row.decided_by)?.name ?? null : null,
  }
}

export function referenceUsed(method, reference) {
  return Boolean(findReference.get(method, reference))
}

export function createDonation(data, userId) {
  const result = insertDonation.run({ ...data, donated_by: userId })
  return toDonation(findDonation.get(Number(result.lastInsertRowid)))
}

export function listDonations() {
  return allDonations.all().map(toDonation)
}

export function listDonationsByUser(userId) {
  return donationsByUser.all(userId).map(toDonation)
}

export function decideDonation(id, decision, adminId) {
  const row = findDonation.get(id)

  if (!row) return { error: 'NOT_FOUND' }

  if (decision === 'undo') {
    if (row.status === 'Pending') return { error: 'NOT_DECIDED' }
    reopen.run(id)
  } else if (decision === 'receive' || decision === 'reject') {
    if (row.status !== 'Pending') return { error: 'NOT_PENDING' }
    setStatus.run(decision === 'receive' ? 'Received' : 'Rejected', adminId, id)
  } else {
    return { error: 'BAD_DECISION' }
  }

  return { donation: toDonation(findDonation.get(id)) }
}

export function deleteRejectedDonation(id) {
  const row = findDonation.get(id)
  if (!row) return { error: 'NOT_FOUND' }
  if (row.status !== 'Rejected') return { error: 'NOT_REJECTED' }
  db.prepare('DELETE FROM donations WHERE id = ?').run(id)
  return { donation: toDonation(row) }
}

export function receiveAllPending(adminId) {
  receiveAll.run(adminId)
}