export const MAIL_CONSOLE = process.env.MAIL_MODE !== 'smtp'

export async function sendVerificationCode(email, code) {
  console.log(`[mail] Verification code for ${email}: ${code}`)
}