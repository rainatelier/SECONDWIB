import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import {
  AUDIENCES,
  CATEGORIES,
  createPost,
  deletePost,
  getPost,
  listFeed,
  listPosts,
  pinPost,
} from '../db/announcements.js'

const router = Router()

function fail(res, status, code, message) {
  return res.status(status).json({ code, message })
}

router.use(requireAuth)

router.get('/feed', (req, res) => {
  res.json({ posts: listFeed(req.user.role) })
})

router.get('/', requireRole('admin'), (req, res) => {
  res.json({ posts: listPosts() })
})

router.post('/', requireRole('admin'), (req, res) => {
  const body = req.body ?? {}
  const title = String(body.title ?? '').trim()
  const text = String(body.body ?? '').trim()

  if (title.length < 3 || title.length > 90) {
    return fail(res, 400, 'BAD_TITLE', 'Add a title (3 to 90 characters).')
  }
  if (text.length < 5 || text.length > 400) {
    return fail(res, 400, 'BAD_BODY', 'Write the announcement (5 to 400 characters).')
  }
  if (!CATEGORIES.includes(body.category)) {
    return fail(res, 400, 'BAD_CATEGORY', 'Choose a category.')
  }
  if (!AUDIENCES.includes(body.audience)) {
    return fail(res, 400, 'BAD_AUDIENCE', 'Choose who can see this post.')
  }

  const post = createPost(
    {
      title,
      body: text,
      category: body.category,
      audience: body.audience,
      pinned: Boolean(body.pinned),
    },
    req.user.id
  )

  res.status(201).json({ post })
})

router.patch('/:id/pin', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id)

  if (!Number.isInteger(id) || !getPost(id)) {
    return fail(res, 404, 'NOT_FOUND', 'Post not found.')
  }

  res.json({ post: pinPost(id, Boolean(req.body?.pinned)) })
})

router.delete('/:id', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id)

  if (!Number.isInteger(id) || !deletePost(id)) {
    return fail(res, 404, 'NOT_FOUND', 'Post not found.')
  }

  res.json({ ok: true })
})

export default router