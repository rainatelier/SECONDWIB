export const POST_CATEGORIES = ['Announcement', 'Update', 'Volunteers']
export const AUDIENCES = ['Everyone', 'Volunteers', 'Community']
export const EVENT_TYPES = ['Distribution', 'Event', 'Donation drive']

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const pad = (n) => String(n).padStart(2, '0')

export function toIso(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function dateParts(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return { mon: MONTHS[m - 1], day: d, dow: DAYS[new Date(y, m - 1, d).getDay()] }
}

export function fmtTime(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`
}

export function timeAgo(sqliteUtc) {
  const t = new Date(sqliteUtc.replace(' ', 'T') + 'Z').getTime()
  const mins = Math.max(0, Math.round((Date.now() - t) / 60000))
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} hr${hrs > 1 ? 's' : ''} ago`
  const days = Math.round(hrs / 24)
  if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`
  return new Date(t).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function thisWeek() {
  const now = new Date()
  const offset = (now.getDay() + 6) % 7
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset + i)
    return {
      iso: toIso(d),
      letter: 'SMTWTFS'[d.getDay()],
      day: d.getDate(),
      label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric' }),
    }
  })
  const first = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset)
  return {
    today: toIso(now),
    month: first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    days,
  }
}

export function readPhoto(file) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|png)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
      reject(new Error('Photos must be JPG or PNG, up to 5 MB each.'))
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, 1200 / img.width)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('That image could not be read.'))
    }
    img.src = url
  })
}