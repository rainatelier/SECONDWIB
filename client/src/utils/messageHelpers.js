const AVATAR_COLORS = ['#B04A47', '#D92B2B', '#5C2A4A', '#3B82C4', '#2FA36B', '#7A5C5E']

export const ROLE_LABELS = {
  community: 'Community',
  volunteer: 'Volunteer',
  organization: 'Organization',
}

export const avatarColor = (id) => AVATAR_COLORS[id % AVATAR_COLORS.length]

const parseUtc = (sqliteUtc) => new Date(sqliteUtc.replace(' ', 'T') + 'Z')

export function clockTime(sqliteUtc) {
  return parseUtc(sqliteUtc).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function listTime(sqliteUtc) {
  const date = parseUtc(sqliteUtc)
  if (date.toDateString() === new Date().toDateString()) return clockTime(sqliteUtc)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}