import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import {
  getThreadUser,
  listThreads,
  listMessages,
  addMessage,
  markThreadRead,
  unreadCount,
} from '../db/messages.js'

const router = Router()

const admin = requireRole('admin')
const member = requireRole('volunteer', 'organization', 'community')

function fail(res, status, code, message) {
  return res.status(status).json({ code, message })
}

function cleanText(body) {
  const text = String(body?.text ?? '').trim()
  if (!text) return { error: ['EMPTY_MESSAGE', 'Type a message first.'] }
  if (text.length > 500) return { error: ['TOO_LONG', 'Messages can be up to 500 characters.'] }
  return { text }
}

router.use(requireAuth)

router.get('/unread', (req, res) => {
  res.json({ unread: unreadCount(req.user) })
})

router.get('/threads', admin, (req, res) => {
  res.json({ threads: listThreads() })
})

router.get('/threads/:userId', admin, (req, res) => {
  const user = getThreadUser(Number.parseInt(req.params.userId, 10))
  if (!user) return fail(res, 404, 'NOT_FOUND', 'Conversation not found.')
  res.json({ user, messages: listMessages(user.id) })
})

router.post('/threads/:userId/read', admin, (req, res) => {
  const user = getThreadUser(Number.parseInt(req.params.userId, 10))
  if (!user) return fail(res, 404, 'NOT_FOUND', 'Conversation not found.')
  res.json({ updated: markThreadRead(user.id, 'admin') })
})

router.post('/threads/:userId', admin, (req, res) => {
  const user = getThreadUser(Number.parseInt(req.params.userId, 10))
  if (!user) return fail(res, 404, 'NOT_FOUND', 'Conversation not found.')
  const { text, error } = cleanText(req.body)
  if (error) return fail(res, 400, ...error)
  res.status(201).json({ message: addMessage(user.id, true, text) })
})

router.get('/mine', member, (req, res) => {
  res.json({ messages: listMessages(req.user.id) })
})

router.post('/mine/read', member, (req, res) => {
  res.json({ updated: markThreadRead(req.user.id, 'user') })
})

router.post('/mine', member, (req, res) => {
  const { text, error } = cleanText(req.body)
  if (error) return fail(res, 400, ...error)
  res.status(201).json({ message: addMessage(req.user.id, false, text) })
})

export default router