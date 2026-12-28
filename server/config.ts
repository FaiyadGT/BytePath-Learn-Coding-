import { existsSync } from 'node:fs'
import { z } from 'zod'

if (existsSync('.env')) process.loadEnvFile('.env')
// Some hosts name their database variable differently.
process.env.DATABASE_URL ||= process.env.POSTGRES_URL ?? ''

const optional = z
  .string()
  .optional()
  .transform((v) => v || undefined)
const defaultAppUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : process.env.NODE_ENV === 'production'
      ? 'https://bytepath-eight.vercel.app'
      : 'http://localhost:5173'

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  /** Public origin of the client; used in emailed links and the CSRF origin check. */
  APP_URL: z.url().default(defaultAppUrl),
  /** Set to 1 when running behind one reverse proxy, so rate limits see real client IPs. */
  TRUST_PROXY: z.coerce.number().int().default(process.env.NODE_ENV === 'production' ? 1 : 0),

  /** PostgreSQL connection string. Without it, an embedded Postgres in PGLITE_DIR is used. */
  DATABASE_URL: optional,
  PGLITE_DIR: z.string().default('.data/pg'),

  /** Private code that unlocks the admin page. At least 16 characters. */
  ADMIN_SECRET: optional,

  EXECUTOR: z.enum(['judge0', 'docker']).default('judge0'),
  JUDGE0_URL: z
    .url()
    .default('https://ce.judge0.com')
    .transform((u) => u.replace(/\/+$/, '')),
  JUDGE0_API_KEY: optional,
  JUDGE0_RAPIDAPI_HOST: optional,
  SANDBOX_IMAGE: z.string().default('bytepath-sandbox'),
  SANDBOX_CONCURRENCY: z.coerce.number().int().min(1).default(4),

  /** e.g. smtps://user:pass@smtp.example.com. Without it, emails are printed to the console. */
  SMTP_URL: optional,
  MAIL_FROM: z.string().default('Bytepath <no-reply@bytepath.local>'),
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid configuration:\n' + z.prettifyError(parsed.error))
  process.exit(1)
}
export const config = parsed.data
export const isProduction = config.NODE_ENV === 'production'
