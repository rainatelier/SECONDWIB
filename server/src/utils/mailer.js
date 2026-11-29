
export const MAIL_CONSOLE = process.env.MAIL_MODE !== 'smtp'

let transporter = null

async function getTransporter() {
  if (transporter) return transporter

  const { default: nodemailer } = await import('nodemailer')

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })

  return transporter
}

async function send(to, subject, text, html) {
  if (MAIL_CONSOLE) {
    console.log(`[mail] To: ${to} | ${subject}\n${text}`)
    return
  }

  const mail = await getTransporter()
  await mail.sendMail({
    from: process.env.MAIL_FROM ?? process.env.SMTP_USER,
    to,
    subject,
    text,
    ...(html ? { html } : {}),
  })
}

export function sendVerificationCode(email, code) {
  return send(
    email,
    'Your SECOND WAVE verification code',
    `Your SECOND WAVE verification code is ${code}.\n\nIt expires in 15 minutes. If you did not sign up, you can ignore this email.`
  )
}

export function sendResetCode(email, code) {
  return send(
    email,
    'Your SECOND WAVE password reset code',
    `Your SECOND WAVE password reset code is ${code}.\n\nIt expires in 15 minutes. If you did not ask to reset your password, you can ignore this email.`
  )
}

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

export function sendDonationReceipt(email, { number, amount, rows }) {
  const lines = rows.map(([label, value]) => `${label}: ${value}`).join('\n')

  const text = `SECOND WAVE - Official donation receipt\n\nReceipt no.: ${number}\nAmount: ${amount}\n\n${lines}\n\nThis receipt confirms that your donation was recorded and received by the SECOND WAVE team. Thank you for helping communities recover.`

  const body = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 0;color:#7a5c5e">${esc(label)}</td><td style="padding:8px 0;text-align:right;font-weight:700">${esc(value)}</td></tr>`
    )
    .join('')

  const html = `<div style="font-family:Arial,sans-serif;color:#3a0a0e;max-width:460px;margin:0 auto;padding:28px;border:1px solid #ebdcdb;border-radius:16px"><h2 style="margin:0">SECOND <span style="color:#d92b2b">WAVE</span></h2><p style="margin:2px 0 18px;color:#7a5c5e">Official donation receipt</p><p style="margin:0;color:#7a5c5e">Receipt no.</p><h1 style="margin:0 0 4px">${esc(number)}</h1><p style="font-size:30px;font-weight:700;margin:6px 0 14px">${esc(amount)}</p><table style="width:100%;border-collapse:collapse;border-top:1px solid #ebdcdb">${body}</table><p style="margin-top:20px;font-size:12px;color:#7a5c5e">This receipt confirms that your donation was recorded and received by the SECOND WAVE team. Thank you for helping communities recover.</p></div>`

  return send(email, `Your SECOND WAVE donation receipt ${number}`, text, html)
}
