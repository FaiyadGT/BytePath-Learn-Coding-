import { createHash, timingSafeEqual } from 'node:crypto'
import type { AdminOverview, AdminUser, Page } from '../../shared/types.ts'
import type { Db } from '../db/client.ts'
import { ApiError } from '../lib/errors.ts'

const MIN_SECRET = 16
const digest = (text: string) => createHash('sha256').update(text).digest()

export interface UserQuery {
  search?: string
  sort: 'joined' | 'active'
  page: number
  pageSize: number
}

/** The last sign of life: logging in, studying or submitting. */
const LAST_ACTIVE = `greatest(
  (select max(created_at) from sessions where user_id = u.id),
  (select max(created_at) from submissions where user_id = u.id),
  (select max(coalesce(last_active_at, started_at)) from lesson_progress where user_id = u.id),
  u.created_at)`

export function createAdminService(db: Db, secret: string | undefined) {
  return {
    /** Makes a signed-in user an admin if they know the secret set on the server. */
    async claim(userId: string, code: string): Promise<void> {
      if (!secret || secret.length < MIN_SECRET) {
        throw new ApiError(403, 'admin_not_set_up', `Admin access isn’t set up. Add an ADMIN_SECRET of at least ${MIN_SECRET} characters to the server’s settings, then redeploy.`)
      }
      if (!timingSafeEqual(digest(code), digest(secret))) {
        const message = 'That isn’t the admin code.'
        throw new ApiError(403, 'invalid_code', message, { code: message })
      }
      await db.query('update users set is_admin = true where id = $1', [userId])
    },

    async overview(): Promise<AdminOverview> {
      const [row] = await db.query<AdminOverview>(
        `select count(*)::int as users,
           count(*) filter (where u.created_at > now() - interval '7 days')::int as "newThisWeek",
           count(*) filter (where ${LAST_ACTIVE} > now() - interval '7 days')::int as "activeThisWeek",
           (select count(*) from lesson_progress where completed_at is not null)::int as "lessonsCompleted",
           (select count(*) from user_progress where status = 'solved')::int as "problemsSolved"
         from users u`,
      )
      return row!
    },

    /** Columns are listed by name, so password hashes can never be included. */
    async users({ search, sort, page, pageSize }: UserQuery): Promise<Page<AdminUser>> {
      const params: unknown[] = []
      let where = ''
      if (search) {
        params.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`)
        where = 'where u.username ilike $1 or u.email ilike $1 or u.display_name ilike $1'
      }
      const [count] = await db.query<{ n: number }>(`select count(*)::int as n from users u ${where}`, params)
      const rows = await db.query<Omit<AdminUser, 'createdAt' | 'lastActiveAt'> & { createdAt: Date; lastActiveAt: Date }>(
        `select u.id, u.username, u.email, u.display_name as "displayName", u.is_admin as "isAdmin",
           u.created_at as "createdAt", ${LAST_ACTIVE} as "lastActiveAt",
           (select count(*) from lesson_progress where user_id = u.id and completed_at is not null)::int as "lessonsCompleted",
           (select count(*) from user_progress where user_id = u.id and status = 'solved')::int as "problemsSolved",
           (select count(*) from submissions where user_id = u.id)::int as submissions
         from users u ${where}
         order by ${sort === 'active' ? '"lastActiveAt"' : 'u.created_at'} desc, u.id
         limit $${params.length + 1} offset $${params.length + 2}`,
        [...params, pageSize, (page - 1) * pageSize],
      )
      return {
        items: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString(), lastActiveAt: r.lastActiveAt.toISOString() })),
        total: count!.n,
        page,
        pageSize,
      }
    },
  }
}
export type AdminService = ReturnType<typeof createAdminService>
