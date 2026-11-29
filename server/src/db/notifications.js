import db from './index.js'
import './announcements.js'

db.exec(`
  CREATE TABLE IF NOT EXISTS activity_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    text TEXT NOT NULL,
    link TEXT,
    read_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, id DESC);
`)

const toIso = (value) => `${String(value).replace(' ', 'T')}Z`

const insertLog = db.prepare('INSERT INTO activity_log (text) VALUES (?)')
const insertNote = db.prepare(
  'INSERT INTO notifications (user_id, text, link) VALUES (?, ?, ?)'
)
const idsByRole = db.prepare(
  "SELECT id FROM users WHERE role IN (SELECT value FROM json_each(?)) AND status = 'Active'"
)
const listStmt = db.prepare(
  'SELECT id, text, link, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 30'
)
const readAll = db.prepare(
  "UPDATE notifications SET read_at = datetime('now') WHERE user_id = ? AND read_at IS NULL"
)
const readOne = db.prepare(
  "UPDATE notifications SET read_at = datetime('now') WHERE id = ? AND user_id = ? AND read_at IS NULL"
)
const recentLog = db.prepare(
  'SELECT id, text, created_at FROM activity_log ORDER BY id DESC LIMIT 8'
)

// Never let a logging problem break the real action.
function safe(work) {
  try {
    work()
  } catch (error) {
    console.error('notification error:', error.message)
  }
}

export function logActivity(text) {
  safe(() => insertLog.run(text))
}

export function notifyUser(userId, text, link = null) {
  if (!userId) return
  safe(() => insertNote.run(userId, text, link))
}

export function notifyRoles(roles, text, link = null) {
  safe(() => {
    idsByRole.all(JSON.stringify(roles)).forEach((row) => insertNote.run(row.id, text, link))
  })
}

export function listBell(userId) {
  const items = listStmt.all(userId).map((row) => ({
    id: row.id,
    text: row.text,
    link: row.link,
    unread: !row.read_at,
    at: toIso(row.created_at),
  }))
  return { items, unread: items.filter((item) => item.unread).length }
}

export function markAllBellRead(userId) {
  readAll.run(userId)
}

export function markBellRead(id, userId) {
  readOne.run(id, userId)
}

export function listLoggedActivity() {
  return recentLog.all().map((row) => ({
    id: `log-${row.id}`,
    text: row.text,
    at: toIso(row.created_at),
  }))
}

function backfill() {
  const empty = db.prepare('SELECT COUNT(*) AS n FROM notifications').get().n === 0
  if (!empty) return

  const put = db.prepare(
    'INSERT INTO notifications (user_id, text, link, created_at) VALUES (?, ?, ?, ?)'
  )
  const when = (value) => value || new Date().toISOString().slice(0, 19).replace('T', ' ')
  const peso = (cents) => `₱${(cents / 100).toLocaleString('en-PH')}`
  const admins = db.prepare("SELECT id FROM users WHERE role = 'admin'").all()
  const others = db.prepare("SELECT id FROM users WHERE role != 'admin'").all()

  const attempt = (work) => {
    try {
      work()
    } catch (error) {
      console.error('backfill skipped:', error.message)
    }
  }

  attempt(() => {
    db.prepare(
      "SELECT item, offered_by, status, decided_at, created_at FROM offers WHERE offered_by IS NOT NULL ORDER BY id DESC LIMIT 30"
    )
      .all()
      .forEach((row) => {
        if (row.status === 'Pending') {
          admins.forEach((a) => put.run(a.id, `New offer: ${row.item}.`, '/admin/offers', when(row.created_at)))
        } else {
          const verb = row.status === 'Accepted' ? 'accepted' : 'declined'
          put.run(row.offered_by, `Your offer of ${row.item} was ${verb}.`, null, when(row.decided_at || row.created_at))
        }
      })
  })

  attempt(() => {
    db.prepare(
      'SELECT amount_cents, donated_by, status, decided_at, created_at FROM donations WHERE donated_by IS NOT NULL ORDER BY id DESC LIMIT 30'
    )
      .all()
      .forEach((row) => {
        if (row.status === 'Pending') {
          admins.forEach((a) => put.run(a.id, `New ${peso(row.amount_cents)} donation.`, '/admin/money', when(row.created_at)))
        } else {
          put.run(row.donated_by, `Your ${peso(row.amount_cents)} donation was marked ${row.status.toLowerCase()}.`, '/volunteer/activities', when(row.decided_at || row.created_at))
        }
      })
  })

  attempt(() => {
    db.prepare(
      'SELECT id, category, barangay, status, reported_by, created_at, resolved_at FROM needs WHERE reported_by IS NOT NULL ORDER BY id DESC LIMIT 30'
    )
      .all()
      .forEach((row) => {
        if (row.status === 'Reported') {
          admins.forEach((a) => put.run(a.id, `New ${String(row.category).toLowerCase()} need reported in ${row.barangay}.`, '/admin/needs', when(row.created_at)))
        } else {
          put.run(row.reported_by, `Your report SW-${row.id} is now ${row.status}.`, '/community/my-reports', when(row.resolved_at || row.created_at))
        }
      })
  })

  attempt(() => {
    db.prepare('SELECT title, created_at FROM ann_posts WHERE draft = 0 ORDER BY id DESC LIMIT 3')
      .all()
      .forEach((post) => {
        others.forEach((u) => put.run(u.id, `New announcement: ${post.title}`, null, when(post.created_at)))
      })
  })
}

backfill()