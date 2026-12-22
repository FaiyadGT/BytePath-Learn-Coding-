import nodemailer from 'nodemailer'
import { config, isProduction } from '../config.ts'

export interface Mail {
  to: string
  subject: string
  text: string
}
export type SendMail = (mail: Mail) => Promise<void>

export function createMailer(): SendMail {
  if (config.SMTP_URL) {
    const transport = nodemailer.createTransport(config.SMTP_URL)
    return async (mail) => {
      await transport.sendMail({ from: config.MAIL_FROM, ...mail })
    }
  }
  if (isProduction) {
    console.warn('SMTP_URL is not set: password reset emails will not be delivered.')
    // Reset links are credentials, so they must not end up in production logs.
    return async (mail) => console.error(`Email "${mail.subject}" was not sent because SMTP_URL is not set.`)
  }
  return async (mail) => console.log(`\n--- email to ${mail.to} ---\n${mail.subject}\n\n${mail.text}\n---\n`)
}
