import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Db } from './client.ts'

const DIR = join(process.cwd(), 'server', 'db', 'migrations')

/**
 * Applies new files from ./migrations in name order. Never edit one that has shipped.
 * Several serverless instances can start together, so only one may do this at a time.
 */
export async function migrate(db: Db): Promise<void> {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort()
  await db.transaction(async (tx) => {
    await tx.query('select pg_advisory_xact_lock(727000)')
    await tx.exec('create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())')
    const applied = new Set((await tx.query<{ name: string }>('select name from schema_migrations')).map((r) => r.name))
    for (const name of files) {
      if (applied.has(name)) continue
      await tx.exec(readFileSync(join(DIR, name), 'utf8'))
      await tx.query('insert into schema_migrations (name) values ($1)', [name])
      console.log(`Applied migration ${name}`)
    }
  })
}
