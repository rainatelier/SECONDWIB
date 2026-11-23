import { api } from './api'

export const programsApi = {
  list: () => api.get('/programs').then((r) => r.programs),
  join: (id) => api.post(`/programs/${id}/join`, {}).then((r) => r.program),
}