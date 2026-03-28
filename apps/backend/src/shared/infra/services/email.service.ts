import { Resend } from 'resend'

interface SendEmailOptions {
  to: string
  subject: string
  html: string
}

let resendClient: Resend | null = null

function getResendClient(): Resend | null {
  if (!process.env.RESEND_API_KEY) return null
  if (!resendClient) resendClient = new Resend(process.env.RESEND_API_KEY)
  return resendClient
}

export async function sendEmail(options: SendEmailOptions): Promise<void> {
  const client = getResendClient()
  if (!client) {
    console.warn('[email] RESEND_API_KEY not set — email not sent to:', options.to)
    return
  }

  const from = process.env.RESEND_FROM_EMAIL ?? 'noreply@alfa.com.br'
  const { error } = await client.emails.send({
    from: `Alfa Logística <${from}>`,
    to: options.to,
    subject: options.subject,
    html: options.html,
  })

  if (error) {
    console.error('[email] Failed to send email:', error)
    throw new Error(`Email send failed: ${error.message}`)
  }
}
