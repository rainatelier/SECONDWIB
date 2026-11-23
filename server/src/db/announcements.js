import db from './index.js'

export const POST_CATEGORIES = ['Announcement', 'Update', 'Volunteers']
export const AUDIENCES = ['Everyone', 'Volunteers', 'Community']
export const EVENT_TYPES = ['Distribution', 'Event', 'Donation drive']

export function initAnnouncementTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ann_posts (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT NOT NULL,
      body        TEXT NOT NULL,
      category    TEXT NOT NULL DEFAULT 'Announcement'
                  CHECK (category IN ('Announcement','Update','Volunteers')),
      audience    TEXT NOT NULL DEFAULT 'Everyone'
                  CHECK (audience IN ('Everyone','Volunteers','Community')),
      pinned      INTEGER NOT NULL DEFAULT 0,
      draft       INTEGER NOT NULL DEFAULT 0,
      photos      TEXT NOT NULL DEFAULT '[]',
      author_id   INTEGER,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ann_post_likes (
      post_id INTEGER NOT NULL REFERENCES ann_posts(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL,
      PRIMARY KEY (post_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS ann_events (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT NOT NULL,
      type        TEXT NOT NULL DEFAULT 'Event'
                  CHECK (type IN ('Distribution','Event','Donation drive')),
      event_date  TEXT NOT NULL,
      event_time  TEXT NOT NULL,
      location    TEXT NOT NULL,
      audience    TEXT NOT NULL DEFAULT 'Everyone'
                  CHECK (audience IN ('Everyone','Volunteers','Community')),
      created_by  INTEGER,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ann_event_joins (
      event_id INTEGER NOT NULL REFERENCES ann_events(id) ON DELETE CASCADE,
      user_id  INTEGER NOT NULL,
      PRIMARY KEY (event_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS ann_event_reminders (
      event_id INTEGER NOT NULL REFERENCES ann_events(id) ON DELETE CASCADE,
      user_id  INTEGER NOT NULL,
      PRIMARY KEY (event_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_ann_posts_created ON ann_posts(created_at);
    CREATE INDEX IF NOT EXISTS idx_ann_events_date ON ann_events(event_date, event_time);
  `)
}

initAnnouncementTables()

function audienceList(kind) {
  if (kind === 'vol') return ['Everyone', 'Volunteers']
  if (kind === 'com') return ['Everyone', 'Community']
  return null
}

const mapPost = (r) => ({
  id: r.id,
  title: r.title,
  body: r.body,
  category: r.category,
  audience: r.audience,
  pinned: !!r.pinned,
  draft: !!r.draft,
  photos: JSON.parse(r.photos || '[]'),
  author: 'Second Wave Admin',
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  likes: r.likes ?? 0,
  liked: !!r.liked,
})

const POST_SELECT = `
  SELECT p.*,
    (SELECT COUNT(*) FROM ann_post_likes l WHERE l.post_id = p.id) AS likes,
    EXISTS(SELECT 1 FROM ann_post_likes l WHERE l.post_id = p.id AND l.user_id = ?) AS liked
  FROM ann_posts p`

export function listPosts(kind, userId) {
  const aud = audienceList(kind)
  const rows = aud
    ? db
        .prepare(
          `${POST_SELECT}
           WHERE p.draft = 0 AND p.audience IN (${aud.map(() => '?').join(',')})
           ORDER BY p.pinned DESC, p.created_at DESC, p.id DESC`
        )
        .all(userId, ...aud)
    : db
        .prepare(`${POST_SELECT} ORDER BY p.pinned DESC, p.created_at DESC, p.id DESC`)
        .all(userId)
  return rows.map(mapPost)
}

export function getPost(id, userId = 0) {
  const row = db.prepare(`${POST_SELECT} WHERE p.id = ?`).get(userId, id)
  return row ? mapPost(row) : null
}

function savePost(data, id, userId) {
  const pinned = data.pinned && !data.draft ? 1 : 0
  const photos = JSON.stringify(data.photos || [])

  db.exec('BEGIN')
  try {
    if (pinned) db.prepare('UPDATE ann_posts SET pinned = 0 WHERE id <> ?').run(id ?? 0)

    let postId = id
    if (id) {
      db.prepare(
        `UPDATE ann_posts SET title = ?, body = ?, category = ?, audience = ?, pinned = ?,
           draft = ?, photos = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(data.title, data.body, data.category, data.audience, pinned, data.draft ? 1 : 0, photos, id)
    } else {
      const info = db
        .prepare(
          `INSERT INTO ann_posts (title, body, category, audience, pinned, draft, photos, author_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(data.title, data.body, data.category, data.audience, pinned, data.draft ? 1 : 0, photos, userId)
      postId = Number(info.lastInsertRowid)
    }
    db.exec('COMMIT')
    return getPost(postId, userId)
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export const createPost = (data, userId) => savePost(data, null, userId)

export function updatePost(id, data, userId) {
  if (!db.prepare('SELECT 1 FROM ann_posts WHERE id = ?').get(id)) return null
  return savePost(data, id, userId)
}

export function deletePost(id) {
  return db.prepare('DELETE FROM ann_posts WHERE id = ?').run(id).changes > 0
}

export function toggleLike(postId, userId, kind) {
  const post = getPost(postId, userId)
  if (!post) return null
  const aud = audienceList(kind)
  if (aud && (post.draft || !aud.includes(post.audience))) return null

  const has = db
    .prepare('SELECT 1 FROM ann_post_likes WHERE post_id = ? AND user_id = ?')
    .get(postId, userId)
  if (has) {
    db.prepare('DELETE FROM ann_post_likes WHERE post_id = ? AND user_id = ?').run(postId, userId)
  } else {
    db.prepare('INSERT INTO ann_post_likes (post_id, user_id) VALUES (?, ?)').run(postId, userId)
  }
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM ann_post_likes WHERE post_id = ?').get(postId)
  return { liked: !has, likes: n }
}

const mapEvent = (r) => ({
  id: r.id,
  title: r.title,
  type: r.type,
  date: r.event_date,
  time: r.event_time,
  location: r.location,
  audience: r.audience,
  createdAt: r.created_at,
  joined: r.joined,
  isJoined: !!r.is_joined,
  isReminded: !!r.is_reminded,
})

const EVENT_SELECT = `
  SELECT e.*,
    (SELECT COUNT(*) FROM ann_event_joins j WHERE j.event_id = e.id) AS joined,
    EXISTS(SELECT 1 FROM ann_event_joins j WHERE j.event_id = e.id AND j.user_id = ?) AS is_joined,
    EXISTS(SELECT 1 FROM ann_event_reminders r WHERE r.event_id = e.id AND r.user_id = ?) AS is_reminded
  FROM ann_events e`

export function listEvents(kind, userId) {
  const aud = audienceList(kind)
  const rows = aud
    ? db
        .prepare(
          `${EVENT_SELECT}
           WHERE e.audience IN (${aud.map(() => '?').join(',')})
             AND e.event_date >= date('now','localtime')
           ORDER BY e.event_date, e.event_time, e.id`
        )
        .all(userId, userId, ...aud)
    : db
        .prepare(`${EVENT_SELECT} ORDER BY e.event_date, e.event_time, e.id`)
        .all(userId, userId)
  return rows.map(mapEvent)
}

export function getEvent(id, userId = 0) {
  const row = db.prepare(`${EVENT_SELECT} WHERE e.id = ?`).get(userId, userId, id)
  return row ? mapEvent(row) : null
}

export function createEvent(data, userId) {
  const info = db
    .prepare(
      `INSERT INTO ann_events (title, type, event_date, event_time, location, audience, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(data.title, data.type, data.date, data.time, data.location, data.audience, userId)
  return getEvent(Number(info.lastInsertRowid), userId)
}

export function deleteEvent(id) {
  return db.prepare('DELETE FROM ann_events WHERE id = ?').run(id).changes > 0
}

function toggleRow(table, eventId, userId) {
  const has = db
    .prepare(`SELECT 1 FROM ${table} WHERE event_id = ? AND user_id = ?`)
    .get(eventId, userId)
  if (has) {
    db.prepare(`DELETE FROM ${table} WHERE event_id = ? AND user_id = ?`).run(eventId, userId)
  } else {
    db.prepare(`INSERT INTO ${table} (event_id, user_id) VALUES (?, ?)`).run(eventId, userId)
  }
}

export function toggleJoin(eventId, userId) {
  toggleRow('ann_event_joins', eventId, userId)
  return getEvent(eventId, userId)
}

export function toggleRemind(eventId, userId) {
  toggleRow('ann_event_reminders', eventId, userId)
  return getEvent(eventId, userId)
}

export function listJoinedEvents(userId) {
  return db
    .prepare(
      `${EVENT_SELECT}
       WHERE EXISTS(SELECT 1 FROM ann_event_joins j2 WHERE j2.event_id = e.id AND j2.user_id = ?)
       ORDER BY e.event_date, e.event_time`
    )
    .all(userId, userId, userId)
    .map(mapEvent)
}

export function seedAnnouncements(ids = {}) {
  db.exec(
    'DELETE FROM ann_post_likes; DELETE FROM ann_event_joins; DELETE FROM ann_event_reminders; DELETE FROM ann_posts; DELETE FROM ann_events;'
  )
  db.exec("DELETE FROM sqlite_sequence WHERE name IN ('ann_posts', 'ann_events');")

  const addPost = db.prepare(
    `INSERT INTO ann_posts (title, body, category, audience, pinned, draft, author_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', ?))`
  )
  const admin = ids.annika ?? null
  addPost.run('Relief goods distribution this Saturday in Alangilan', 'Registered families in Alangilan and Bolbok can claim food packs from 8:00 AM. Bring a valid ID.', 'Announcement', 'Everyone', 1, 0, admin, '-2 hours')
  addPost.run('400 bottles of water delivered to Barangay 5', 'Thank you, Rotary Club of Diliman. Household distribution starts tomorrow morning.', 'Update', 'Everyone', 0, 0, admin, '-1 day')
  addPost.run('Volunteer sorting day: help us pack 500 kits', 'We need 20 more volunteers this Friday. Lunch and transport allowance are provided.', 'Volunteers', 'Volunteers', 0, 0, admin, '-2 days')
  addPost.run('Free medical check-up this week', 'Open to all residents of Bolbok and nearby barangays.', 'Announcement', 'Community', 0, 0, admin, '-3 days')

  const addEvent = db.prepare(
    `INSERT INTO ann_events (title, type, event_date, event_time, location, audience, created_by)
     VALUES (?, ?, date('now','localtime', ?), ?, ?, ?, ?)`
  )
  addEvent.run('Water distribution', 'Distribution', '+2 days', '09:00', 'Barangay 5 Hall', 'Everyone', admin)
  addEvent.run('Volunteer sorting day', 'Event', '+4 days', '08:00', 'Warehouse, Brgy. Calicanto', 'Volunteers', admin)
  addEvent.run('Relief goods distribution', 'Distribution', '+5 days', '08:00', 'Alangilan Covered Court', 'Everyone', admin)
  addEvent.run('Donation drive: hygiene kits', 'Donation drive', '+6 days', '14:00', 'Santa Rita Karsada Chapel', 'Everyone', admin)
  addEvent.run('Community meeting', 'Event', '+10 days', '10:00', 'Libjo Barangay Hall', 'Everyone', admin)
}