import { readdirSync, readFileSync } from 'node:fs'
import type { Db } from './client.ts'

const DIR = new URL('./migrations/', import.meta.url)

/** Applies new files from ./migrations in name order. Never edit one that has shipped. */
export async function migrate(db: Db): Promise<void> {
  await db.exec('create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())')
  const applied = new Set((await db.query<{ name: string }>('select name from schema_migrations')).map((r) => r.name))
  for (const name of readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort()) {
    if (applied.has(name)) continue
    const sql = readFileSync(new URL(name, DIR), 'utf8')
    await db.exec(`begin;\n${sql}\ninsert into schema_migrations (name) values ('${name}');\ncommit;`)
    console.log(`Applied migration ${name}`)
  }
}
