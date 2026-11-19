export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export function passwordRules(password) {
  return [
    { ok: password.length >= 6, label: 'At least 6 characters' },
    { ok: /[A-Z]/.test(password), label: 'One uppercase letter' },
    { ok: /[^A-Za-z0-9\s]/.test(password), label: 'One special character' },
  ]
}

export function isStrongPassword(password) {
  return passwordRules(password).every((rule) => rule.ok)
}