import db from './index.js'

export const CATEGORIES = ['Announcement', 'Update', 'Volunteers']
export const AUDIENCES = ['Everyone', 'Volunteers', 'Community']

const BASE = `
  SELECT a.*, u.name AS author
  FROM announcements a
  JOIN users u ON u.id = a.created_by
`

const allPosts = db.prepare(
  `${BASE} ORDER BY a.pinned DESC, a.created_at DESC, a.id DESC`
)
const findPost = db.prepare(`${BASE} WHERE a.id = ?`)
const insertPost = db.prepare(
  'INSERT INTO announcements (title, body, category, audience, pinned, created_by) VALUES (?, ?, ?, ?, ?, ?)'
)
const setPinned = db.prepare('UPDATE announcements SET pinned = ? WHERE id = ?')
const removePost = db.prepare('DELETE FROM announcements WHERE id = ?')

const toIso = (value) => `${value.replace(' ', 'T')}Z`

function toPost(row) {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    category: row.category,
    audience: row.audience,
    pinned: Boolean(row.pinned),
    author: row.author,
    createdAt: toIso(row.created_at),
  }
}

function visibleTo(role) {
  if (role === 'admin') return AUDIENCES
  if (role === 'community') return ['Everyone', 'Community']
  return ['Everyone', 'Volunteers']
}

export function listPosts() {
  return allPosts.all().map(toPost)
}

export function listFeed(role) {
  const audiences = visibleTo(role)
  return listPosts()
    .filter((post) => audiences.includes(post.audience))
    .slice(0, 20)
}

export function getPost(id) {
  const row = findPost.get(id)
  return row ? toPost(row) : undefined
}

export function createPost({ title, body, category, audience, pinned }, userId) {
  const result = insertPost.run(title, body, category, audience, pinned ? 1 : 0, userId)
  return getPost(Number(result.lastInsertRowid))
}

export function pinPost(id, pinned) {
  setPinned.run(pinned ? 1 : 0, id)
  return getPost(id)
}

export function deletePost(id) {
  return removePost.run(id).changes > 0
}