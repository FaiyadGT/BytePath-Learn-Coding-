import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Express } from 'express'
import { config } from './config.ts'
import { createApp } from './app.ts'
import { connectEmbedded, connectPostgres } from './db/client.ts'
import { migrate } from './db/migrate.ts'
import { syncCurriculum } from './db/sync-curriculum.ts'
import { syncProblems } from './db/sync-problems.ts'
import { createExecutor } from './execution/index.ts'
import { createMailer } from './lib/mailer.ts'

let appPromise: Promise<Express> | undefined

async function getApp(): Promise<Express> {
  appPromise ??= initialize().catch((error: unknown) => {
    appPromise = undefined
    throw error
  })
  return appPromise
}

async function initialize(): Promise<Express> {
  const db = config.DATABASE_URL ? connectPostgres(config.DATABASE_URL) : await connectEmbedded()
  if (!config.DATABASE_URL) {
    console.warn('DATABASE_URL is not set, so accounts are kept in memory and lost when this instance stops.')
  }

  await migrate(db)
  const updated = await syncProblems(db)
  if (updated) console.log(`Synced ${updated} problems`)
  await syncCurriculum(db)

  return createApp({ db, executor: createExecutor(), sendMail: createMailer(), permanent: !!config.DATABASE_URL })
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
    const app = await getApp()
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
