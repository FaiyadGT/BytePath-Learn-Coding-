import type { Language } from '../../shared/types.ts'
import type { Queryable } from '../db/client.ts'
import { notFound } from '../lib/errors.ts'

interface DraftRow {
  code: string
  updated_at: Date
}

export function createDraftService(db: Queryable) {
  return {
    async get(userId: string, slug: string, language: Language) {
      const [row] = await db.query<DraftRow>(
        `select d.code, d.updated_at from code_drafts d join problems p on p.id = d.problem_id
         where d.user_id = $1 and p.slug = $2 and d.language = $3`,
        [userId, slug, language],
      )
      return { code: row?.code ?? null, updatedAt: row?.updated_at.toISOString() ?? null }
    },

    async save(userId: string, slug: string, language: Language, code: string) {
      const [problem] = await db.query<{ id: number }>('select id from problems where slug = $1', [slug])
      if (!problem) throw notFound('Problem')
      const [row] = await db.query<DraftRow>(
        `insert into code_drafts (user_id, problem_id, language, code)
         values ($1, $2, $3, $4)
         on conflict (user_id, problem_id, language) do update set code = excluded.code, updated_at = now()
         returning code, updated_at`,
        [userId, problem.id, language, code],
      )
      return { code: row!.code, updatedAt: row!.updated_at.toISOString() }
    },

    async remove(userId: string, slug: string, language: Language) {
      await db.query(
        `delete from code_drafts d using problems p
         where d.problem_id = p.id and d.user_id = $1 and p.slug = $2 and d.language = $3`,
        [userId, slug, language],
      )
    },
  }
}

export type DraftService = ReturnType<typeof createDraftService>
