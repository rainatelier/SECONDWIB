export const MAIL_CONSOLE = process.env.MAIL_MODE !== 'smtp'

let transporter = null

async function getTransporter() {
  if (transporter) return transporter

  // nodemailer is only loaded when MAIL_MODE=smtp, so the app still runs
  // without it while you are developing.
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

async function send(to, subject, text) {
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