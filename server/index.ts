import { createServer, type RequestListener } from 'node:http'
import { createApp } from './app.ts'
import { config } from './config.ts'
import { connectEmbedded, connectPostgres } from './db/client.ts'
import { migrate } from './db/migrate.ts'
import { syncCurriculum } from './db/sync-curriculum.ts'
import { syncProblems } from './db/sync-problems.ts'
import { createExecutor } from './execution/index.ts'
import { createMailer } from './lib/mailer.ts'

let handler: RequestListener = (_req, res) => {
  res.writeHead(503, { 'Content-Type': 'application/json', 'Retry-After': '2' })
  res.end(JSON.stringify({ error: { code: 'starting', message: 'Bytepath is starting up.' } }))
}
const server = createServer((req, res) => handler(req, res))

// Claim the port before opening the database: the embedded one allows a single
// process, and a second server must fail here rather than corrupt it.
await new Promise<void>((resolve, reject) => server.once('error', reject).listen(config.PORT, resolve)).catch(
  (error: NodeJS.ErrnoException) => {
    console.error(error.code === 'EADDRINUSE' ? `Port ${config.PORT} is already in use.` : error)
    process.exit(1)
  },
)

const db = config.DATABASE_URL ? connectPostgres(config.DATABASE_URL) : await connectEmbedded(config.PGLITE_DIR)
await migrate(db)
const updated = await syncProblems(db)
if (updated) console.log(`Synced ${updated} problems`)
await syncCurriculum(db)

const executor = createExecutor()
handler = createApp({ db, executor, sendMail: createMailer() })
console.log(
  `API ready on http://localhost:${config.PORT} (database: ${config.DATABASE_URL ? 'PostgreSQL' : `embedded, ${config.PGLITE_DIR}`}; execution: ${executor.name})`,
)

let closing = false
async function shutdown() {
  if (closing) return
  closing = true
  server.close()
  await db.close()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
