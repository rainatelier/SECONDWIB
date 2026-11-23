import { api } from './api'

export const announcementsApi = {
  listPosts: () => api.get('/announcements/posts').then((r) => r.posts),
  createPost: (post) => api.post('/announcements/posts', post).then((r) => r.post),
  updatePost: (id, post) => api.patch(`/announcements/posts/${id}`, post).then((r) => r.post),
  deletePost: (id) => api.delete(`/announcements/posts/${id}`),
  likePost: (id) => api.post(`/announcements/posts/${id}/like`, {}),

  listEvents: () => api.get('/announcements/events').then((r) => r.events),
  listJoined: () => api.get('/announcements/events/joined').then((r) => r.events),
  createEvent: (event) => api.post('/announcements/events', event).then((r) => r.event),
  deleteEvent: (id) => api.delete(`/announcements/events/${id}`),
  joinEvent: (id) => api.post(`/announcements/events/${id}/join`, {}).then((r) => r.event),
  remindEvent: (id) => api.post(`/announcements/events/${id}/remind`, {}).then((r) => r.event),
}