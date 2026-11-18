import { BARANGAYS } from '../data/barangays'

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

const normalize = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

export function validateNeed(form) {
  const wanted = normalize(form.barangay)
  const knownBarangay = BARANGAYS.some((name) => normalize(name) === wanted)

  if (!wanted || !knownBarangay) {
    return 'Choose a barangay from the Batangas City list.'
  }
  if (!/^[1-9]\d{0,5}$/.test(String(form.peopleAffected).trim())) {
    return 'Enter the number of people affected.'
  }

  const contact = String(form.contactNumber).trim()
  if (contact && !/^[0-9+\-\s]{7,20}$/.test(contact)) {
    return 'Enter a valid contact number.'
  }
  if (String(form.description).trim().length < 5) {
    return 'Describe the need (at least 5 characters).'
  }

  return ''
}