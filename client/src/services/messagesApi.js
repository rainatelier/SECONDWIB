import { api } from './api'

export const messagesApi = {
  unread: () => api.get('/messages/unread').then((r) => r.unread),

  threads: () => api.get('/messages/threads').then((r) => r.threads),
  thread: (userId) => api.get(`/messages/threads/${userId}`),
  readThread: (userId) => api.post(`/messages/threads/${userId}/read`, {}),
  reply: (userId, text) => api.post(`/messages/threads/${userId}`, { text }).then((r) => r.message),

  mine: () => api.get('/messages/mine').then((r) => r.messages),
  readMine: () => api.post('/messages/mine/read', {}),
  send: (text) => api.post('/messages/mine', { text }).then((r) => r.message),
}