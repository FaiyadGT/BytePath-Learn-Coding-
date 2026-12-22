import { LESSONS } from '../content/curriculum/index.ts'
import type { Db } from './client.ts'

/** Brings the lessons table in line with server/content/curriculum. Lessons are never deleted, so progress is kept. */
export async function syncCurriculum(db: Db): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.query('select pg_advisory_xact_lock(727002)')
    for (const { lesson, level, module, index } of LESSONS) {
      await tx.query(
        `insert into lessons (slug, level_number, module_slug, position, title) values ($1, $2, $3, $4, $5)
         on conflict (slug) do update set level_number = excluded.level_number, module_slug = excluded.module_slug,
           position = excluded.position, title = excluded.title`,
        [lesson.slug, level.number, module.slug, index, lesson.title],
      )
    }
  })
}
