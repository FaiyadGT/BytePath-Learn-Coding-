import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Express } from 'express'

let appPromise: Promise<Express> | undefined

async function getApp(host: string): Promise<Express> {
  appPromise ??= initialize(host).catch((error: unknown) => {
    appPromise = undefined
    throw error
  })
  return appPromise
}

async function initialize(host: string): Promise<Express> {
  // Vercel supplies the canonical request host. Use it for secure cookies and
  // password reset links when the project has not set APP_URL explicitly.
  process.env.APP_URL ||= `https://${host}`
  process.env.TRUST_PROXY ||= '1'

  const [{ config }, { createApp }, { connectEmbedded, connectPostgres }, { migrate }, { syncCurriculum }, { syncProblems }, { createExecutor }, { createMailer }] =
    await Promise.all([
      import('../server/config.ts'),
      import('../server/app.ts'),
      import('../server/db/client.ts'),
      import('../server/db/migrate.ts'),
      import('../server/db/sync-curriculum.ts'),
      import('../server/db/sync-problems.ts'),
      import('../server/execution/index.ts'),
      import('../server/lib/mailer.ts'),
    ])

  const db = config.DATABASE_URL ? connectPostgres(config.DATABASE_URL) : await connectEmbedded()
  if (!config.DATABASE_URL) {
    console.warn('DATABASE_URL is not set; this Vercel instance is using an in-memory database.')
  }

  await migrate(db)
  const updated = await syncProblems(db)
  if (updated) console.log(`Synced ${updated} problems`)
  await syncCurriculum(db)

  return createApp({ db, executor: createExecutor(), sendMail: createMailer() })
}

function apiUrl(req: IncomingMessage): string | null {
  const url = new URL(req.url ?? '/', `https://${req.headers.host ?? 'localhost'}`)
  const route = url.searchParams.get('__bytepathPath')
  if (route === null) return null
  url.searchParams.delete('__bytepathPath')
  const path = route.replace(/^\/+/, '')
  return `/api${path ? `/${path}` : ''}${url.search}`
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const path = apiUrl(req)
  if (path === null) {
    res.writeHead(400, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify({ error: { code: 'invalid_request', message: 'The API route is missing.' } }))
    return
  }

  try {
    const host = req.headers.host ?? 'bytepath-eight.vercel.app'
    const app = await getApp(host)
    req.url = path
    ;(app as unknown as (request: IncomingMessage, response: ServerResponse) => void)(req, res)
  } catch (error) {
    console.error('Bytepath API startup failed:', error)
    if (!res.headersSent) {
      res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Retry-After': '2' })
      res.end(JSON.stringify({ error: { code: 'starting', message: 'Bytepath is starting up. Please try again.' } }))
    }
  }
}
