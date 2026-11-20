export const DONATION_METHODS = [
  { value: 'GCash', badge: 'G', type: 'E-Wallet', text: 'Send to the official GCash account' },
  { value: 'Maya QR', badge: 'M', type: 'QR Code', text: 'Scan the official QR code' },
  { value: 'BDO Transfer', badge: 'B', type: 'Bank Transfer', text: 'Transfer to the official bank account' },
]

export const AMOUNT_CHIPS = [100, 500, 1000, 2500]

export function validateDonation(form) {
  const amount = String(form.amount).replace(/[,\s₱]/g, '')

  if (
    !/^\d{1,7}(\.\d{1,2})?$/.test(amount) ||
    Number(amount) < 1 ||
    Number(amount) > 1000000
  ) {
    return 'Enter an amount between ₱1 and ₱1,000,000.'
  }
  if (!/^[A-Za-z0-9]{6,30}$/.test(form.reference.trim())) {
    return 'Enter the reference number (6 or more letters or numbers).'
  }

  return ''
}