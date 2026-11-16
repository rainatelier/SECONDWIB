export function roleKind(role) {
  if (role === 'admin') return 'admin'
  if (role === 'community') return 'community'
  return 'volunteer'
}

export const HOME_PATH = {
  admin: '/admin/dashboard',
  volunteer: '/volunteer/home',
  community: '/community/home',
}

export const ROLE_PILL = {
  admin: 'Admin',
  community: 'Community',
  volunteer: 'Volunteer',
  organization: 'Organization',
}

export function homePathFor(user) {
  return HOME_PATH[roleKind(user.role)]
}