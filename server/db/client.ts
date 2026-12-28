import { mkdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'

/** Runs one parameterised statement. Implemented by both the pool and transactions. */
export interface Queryable {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>
}

export interface Transaction extends Queryable {
  /** Several statements, no parameters. Used for migrations. */
  exec(sql: string): Promise<void>
}

export interface Db extends Transaction {
  transaction<T>(work: (tx: Transaction) => Promise<T>): Promise<T>
  close(): Promise<void>
}

/** A PostgreSQL server, for production. */
export function connectPostgres(connectionString: string): Db {
  const pool = new pg.Pool({ connectionString, max: 10 })
  pool.on('error', (error) => console.error('Idle database connection failed:', error.message))
  const wrap = (client: pg.Pool | pg.PoolClient): Queryable => ({
    query: async <T>(text: string, params?: unknown[]) => (await client.query(text, params)).rows as T[],
  })
  return {
    ...wrap(pool),
    exec: async (sql) => {
      await pool.query(sql)
    },
    transaction: async (work) => {
      const client = await pool.connect()
      try {
        await client.query('begin')
        const result = await work({ ...wrap(client), exec: async (sql) => void (await client.query(sql)) })
        await client.query('commit')
        return result
      } catch (error) {
        await client.query('rollback').catch(() => {})
        throw error
      } finally {
        client.release()
      }
    },
    close: () => pool.end(),
  }
}

/** PostgreSQL compiled to WebAssembly, for development and tests. Omit `dir` for in-memory. */
export async function connectEmbedded(dir?: string): Promise<Db> {
  if (dir) mkdirSync(dir, { recursive: true })
  const db = await PGlite.create(dir)
  return {
    query: async <T>(text: string, params?: unknown[]) => (await db.query<T>(text, params)).rows,
    exec: async (sql) => {
      await db.exec(sql)
    },
    transaction: (work) =>
      db.transaction((tx) =>
        work({ query: async <T>(text: string, params?: unknown[]) => (await tx.query<T>(text, params)).rows, exec: async (sql) => void (await tx.exec(sql)) }),
      ),
    close: () => db.close(),
  }
}
