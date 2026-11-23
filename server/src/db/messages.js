import db from './index.js'

export function initMessageTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS chat_messages (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      thread_user_id  INTEGER NOT NULL,
      from_admin      INTEGER NOT NULL DEFAULT 0,
      body            TEXT NOT NULL,
      is_read         INTEGER NOT NULL DEFAULT 0,
      created_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_chat_messages_thread ON chat_messages(thread_user_id, id);
  `)
}

initMessageTables()

const mapMessage = (r) => ({
  id: r.id,
  fromAdmin: !!r.from_admin,
  text: r.body,
  isRead: !!r.is_read,
  createdAt: r.created_at,
})

export function getThreadUser(userId) {
  return (
    db
      .prepare("SELECT id, name, email, role, barangay FROM users WHERE id = ? AND role <> 'admin'")
      .get(userId) ?? null
  )
}

export function listThreads() {
  return db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.barangay,
         (SELECT MAX(m.id) FROM chat_messages m WHERE m.thread_user_id = u.id) AS last_id,
         (SELECT COUNT(*) FROM chat_messages m
            WHERE m.thread_user_id = u.id AND m.from_admin = 0 AND m.is_read = 0) AS unread
       FROM users u
       WHERE u.role <> 'admin'
         AND EXISTS (SELECT 1 FROM chat_messages m WHERE m.thread_user_id = u.id)
       ORDER BY last_id DESC`
    )
    .all()
    .map((r) => {
      const last = db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(r.last_id)
      return {
        user: { id: r.id, name: r.name, email: r.email, role: r.role, barangay: r.barangay },
        last: mapMessage(last),
        unread: r.unread,
      }
    })
}

export function listMessages(userId) {
  return db
    .prepare('SELECT * FROM chat_messages WHERE thread_user_id = ? ORDER BY id')
    .all(userId)
    .map(mapMessage)
}

export function addMessage(userId, fromAdmin, text) {
  const info = db
    .prepare('INSERT INTO chat_messages (thread_user_id, from_admin, body) VALUES (?, ?, ?)')
    .run(userId, fromAdmin ? 1 : 0, text)
  return mapMessage(db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(Number(info.lastInsertRowid)))
}

export function markThreadRead(userId, reader) {
  const fromAdmin = reader === 'admin' ? 0 : 1
  return db
    .prepare(
      'UPDATE chat_messages SET is_read = 1 WHERE thread_user_id = ? AND from_admin = ? AND is_read = 0'
    )
    .run(userId, fromAdmin).changes
}

export function unreadCount(user) {
  if (user.role === 'admin') {
    return db.prepare('SELECT COUNT(*) AS n FROM chat_messages WHERE from_admin = 0 AND is_read = 0').get().n
  }
  return db
    .prepare(
      'SELECT COUNT(*) AS n FROM chat_messages WHERE thread_user_id = ? AND from_admin = 1 AND is_read = 0'
    )
    .get(user.id).n
}

export function seedMessages(ids = {}) {
  db.exec('DELETE FROM chat_messages;')
  db.exec("DELETE FROM sqlite_sequence WHERE name = 'chat_messages';")

  const add = db.prepare(
    `INSERT INTO chat_messages (thread_user_id, from_admin, body, is_read, created_at)
     VALUES (?, ?, ?, ?, datetime('now', ?))`
  )

  if (ids.summer) {
    add.run(ids.summer, 0, 'Hi! I just submitted an offer of 50 bottles of water. Where can I drop it off?', 1, '-70 minutes')
    add.run(ids.summer, 1, 'Hello Summer! Thank you for your offer. You can drop it off at our warehouse in Brgy. Calicanto, Mon–Sat, 8:00 AM – 5:00 PM.', 1, '-67 minutes')
  }

  if (ids.barangayuno) {
    add.run(ids.barangayuno, 0, 'Can you confirm if it was received?', 0, '-25 minutes')
    add.run(ids.barangayuno, 0, 'We sent the ₱10,000 transfer yesterday afternoon.', 0, '-24 minutes')
  }
}