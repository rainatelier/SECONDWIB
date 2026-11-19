import { BARANGAYS } from '../data/barangays'

export const OFFER_UNITS = [
  'pcs',
  'bottles',
  'boxes',
  'kg',
  'packs',
  'cans',
  'sets',
  'liters',
]

export const OFFER_CATEGORIES = [
  'Food',
  'Water / Beverages',
  'Hygiene / Medicine',
  'Cleaning',
  'Shelter / Blankets',
  'Clothing',
]

export const HANDOVER_OPTIONS = [
  { value: 'Drop-off', place: 'Warehouse', text: 'Bring it to our warehouse', icon: 'mapPin' },
  { value: 'Pick-up', place: 'By our team', text: 'We collect it from you', icon: 'truck' },
  { value: 'Deliver', place: 'To a barangay', text: 'Give it to the barangay hall', icon: 'package' },
]

export function todayLocal() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

const normalize = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

export function validateOffer(form) {
  if (!form.item.trim()) return 'Enter the item name.'
  if (!form.category.trim()) return 'Enter or choose a category.'
  if (!/^[1-9]\d{0,5}$/.test(String(form.quantity).trim())) {
    return 'Enter a quantity of 1 or more.'
  }

  if (form.handover === 'Deliver') {
    const wanted = normalize(form.barangay)
    if (!BARANGAYS.some((name) => normalize(name) === wanted)) {
      return 'Choose the barangay for delivery.'
    }
  }

  if (!form.preferredDate || form.preferredDate < todayLocal()) {
    return 'Choose a preferred date (today or later).'
  }
  if (!/^[0-9+\-\s]{7,20}$/.test(String(form.contactNumber).trim())) {
    return 'Enter a valid contact number.'
  }

  return ''
}