export const NEED_CATEGORIES = [
  'Food & water',
  'Hygiene supplies',
  'Cleaning materials',
  'Medical assistance',
  'Temporary shelter',
  'Clothing',
]

export const URGENCY_LEVELS = ['Low', 'Medium', 'High']

export const STATUS_FLOW = ['Reported', 'Verified', 'In Progress', 'Resolved']

export function statusGroup(status) {
  if (status === 'Resolved') return 'Resolved'
  if (status === 'In Progress') return 'In Progress'
  return 'Pending'
}