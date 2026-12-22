import type { ListDetail, ListSummary, ProblemSummary } from '../../shared/types.ts'
import type { Db, Queryable } from '../db/client.ts'
import { ApiError, notFound } from '../lib/errors.ts'
import type { ProblemService } from './problems.ts'

const MAX_LISTS = 50

export interface ListInput {
  name: string
  description: string
}

/** Bookmarks and custom lists. Every query is scoped to the owner. */
export function createCollectionService(db: Db, problems: ProblemService) {
  async function problemId(q: Queryable, slug: string): Promise<number> {
    const [row] = await q.query<{ id: number }>('select id from problems where slug = $1', [slug])
    if (!row) throw notFound('Problem')
    return row.id
  }

  async function assertOwner(q: Queryable, userId: string, listId: string) {
    const [row] = await q.query('select 1 from problem_lists where id = $1 and user_id = $2', [listId, userId])
    if (!row) throw notFound('List')
  }

  async function withUniqueName<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work()
    } catch (error) {
      if ((error as { code?: string }).code !== '23505') throw error
      const message = 'You already have a list with this name.'
      throw new ApiError(409, 'conflict', message, { name: message })
    }
  }

  /** `problem` marks which lists contain it. */
  async function lists(userId: string, problem?: string): Promise<ListSummary[]> {
    return db.query<ListSummary>(
      `select l.id, l.name, l.description, count(i.problem_id)::int as total,
         (count(*) filter (where up.status = 'solved'))::int as solved,
         coalesce(bool_or(p.slug = $2::text), false) as "containsProblem"
       from problem_lists l
       left join problem_list_items i on i.list_id = l.id
       left join problems p on p.id = i.problem_id
       left join user_progress up on up.problem_id = i.problem_id and up.user_id = l.user_id
       where l.user_id = $1
       group by l.id order by l.created_at, l.id`,
      [userId, problem ?? null],
    )
  }

  return {
    lists,

    bookmarks: (userId: string): Promise<ProblemSummary[]> => problems.bookmarked(userId),

    async setBookmark(userId: string, slug: string, saved: boolean) {
      const id = await problemId(db, slug)
      await db.query(
        saved
          ? 'insert into bookmarks (user_id, problem_id) values ($1, $2) on conflict do nothing'
          : 'delete from bookmarks where user_id = $1 and problem_id = $2',
        [userId, id],
      )
    },

    async list(userId: string, id: string): Promise<ListDetail> {
      const [row] = await db.query<{ id: string; name: string; description: string }>(
        'select id, name, description from problem_lists where id = $1 and user_id = $2',
        [id, userId],
      )
      if (!row) throw notFound('List')
      return { ...row, problems: await problems.inList(userId, id) }
    },

    /** Optionally starts the list with one problem. */
    create: (userId: string, input: ListInput, problem?: string): Promise<{ id: string }> =>
      withUniqueName(() =>
        db.transaction(async (tx) => {
          const [count] = await tx.query<{ n: number }>('select count(*)::int as n from problem_lists where user_id = $1', [userId])
          if (count!.n >= MAX_LISTS) throw new ApiError(400, 'limit', `You can have up to ${MAX_LISTS} lists.`)
          const [list] = await tx.query<{ id: string }>(
            'insert into problem_lists (user_id, name, description) values ($1, $2, $3) returning id',
            [userId, input.name, input.description],
          )
          if (problem) {
            await tx.query('insert into problem_list_items (list_id, problem_id) values ($1, $2)', [list!.id, await problemId(tx, problem)])
          }
          return { id: list!.id }
        }),
      ),

    update: (userId: string, id: string, input: ListInput): Promise<void> =>
      withUniqueName(async () => {
        const rows = await db.query('update problem_lists set name = $3, description = $4 where id = $1 and user_id = $2 returning id', [
          id,
          userId,
          input.name,
          input.description,
        ])
        if (!rows.length) throw notFound('List')
      }),

    async remove(userId: string, id: string) {
      const rows = await db.query('delete from problem_lists where id = $1 and user_id = $2 returning id', [id, userId])
      if (!rows.length) throw notFound('List')
    },

    async setInList(userId: string, listId: string, slug: string, included: boolean) {
      await assertOwner(db, userId, listId)
      const id = await problemId(db, slug)
      await db.query(
        included
          ? 'insert into problem_list_items (list_id, problem_id) values ($1, $2) on conflict do nothing'
          : 'delete from problem_list_items where list_id = $1 and problem_id = $2',
        [listId, id],
      )
    },
  }
}
export type CollectionService = ReturnType<typeof createCollectionService>
