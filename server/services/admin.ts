import { createHash, timingSafeEqual } from 'node:crypto'
import type { AdminLessons, AdminOverview, AdminUser, Page } from '../../shared/types.ts'
import { LESSONS } from '../content/curriculum/index.ts'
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

const QUIET_DAYS = 3
const SLUGS = LESSONS.map((p) => p.lesson.slug)
const TITLES = new Map(LESSONS.map((p) => [p.lesson.slug, p.lesson.title]))

/** The first lesson, in course order, that user `u` hasn't finished. `$1` is the list of slugs. */
const CURRENT_LESSON = `(select l.slug from lessons l where l.slug = any($1::text[]) and not exists (
    select 1 from lesson_progress p where p.user_id = u.id and p.lesson_id = l.id and p.completed_at is not null)
  order by l.position limit 1)`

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

    async lessons(): Promise<AdminLessons> {
      const [progress, places] = await Promise.all([
        db.query<{ slug: string; started: number; completed: number; averageMinutes: number | null; averageTries: number | null }>(
          `with tries as (
             select e.user_id, e.lesson_id, count(*) as n from exercise_attempts e
             join lesson_progress p on p.user_id = e.user_id and p.lesson_id = e.lesson_id
             where e.created_at <= p.exercise_solved_at group by 1, 2)
           select l.slug, count(*)::int as started, count(p.completed_at)::int as completed,
             (avg(p.study_seconds) filter (where p.completed_at is not null) / 60)::float8 as "averageMinutes",
             avg(t.n)::float8 as "averageTries"
           from lesson_progress p
           join lessons l on l.id = p.lesson_id
           join users u on u.id = p.user_id and not u.is_admin
           left join tries t on t.user_id = p.user_id and t.lesson_id = p.lesson_id
           group by l.slug`,
        ),
        db.query<{ slug: string | null; here: number; stopped: number }>(
          `select slug, count(*)::int as here, count(*) filter (where quiet)::int as stopped
           from (select ${CURRENT_LESSON} as slug, ${LAST_ACTIVE} < now() - make_interval(days => $2) as quiet from users u where not u.is_admin) at
           group by slug`,
          [SLUGS, QUIET_DAYS],
        ),
      ])
      const done = new Map(progress.map((p) => [p.slug, p]))
      const at = new Map(places.map((p) => [p.slug, p]))
      return {
        learners: places.reduce((sum, p) => sum + p.here, 0),
        quietDays: QUIET_DAYS,
        lessons: LESSONS.map(({ lesson: { slug, title }, module }) => ({
          slug,
          title,
          module: module.title,
          started: done.get(slug)?.started ?? 0,
          completed: done.get(slug)?.completed ?? 0,
          here: at.get(slug)?.here ?? 0,
          stopped: at.get(slug)?.stopped ?? 0,
          averageMinutes: done.get(slug)?.averageMinutes ?? null,
          averageTries: done.get(slug)?.averageTries ?? null,
        })),
      }
    },

    /** Columns are listed by name, so password hashes can never be included. */
    async users({ search, sort, page, pageSize }: UserQuery): Promise<Page<AdminUser>> {
      const params: unknown[] = [SLUGS]
      let where = ''
      if (search) {
        params.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`)
        where = 'where u.username ilike $2 or u.email ilike $2 or u.display_name ilike $2'
      }
      const [count] = await db.query<{ n: number }>(`select count(*)::int as n from users u ${where.replaceAll('$2', '$1')}`, params.slice(1))
      const rows = await db.query<Omit<AdminUser, 'createdAt' | 'lastActiveAt' | 'resetRequestedAt'> & { createdAt: Date; lastActiveAt: Date; resetRequestedAt: Date | null }>(
        `select u.id, u.username, u.email, u.display_name as "displayName", u.is_admin as "isAdmin",
           u.created_at as "createdAt", ${LAST_ACTIVE} as "lastActiveAt",
           (select count(*) from lesson_progress where user_id = u.id and completed_at is not null)::int as "lessonsCompleted",
           (select count(*) from user_progress where user_id = u.id and status = 'solved')::int as "problemsSolved",
           (select count(*) from submissions where user_id = u.id)::int as submissions,
           ${CURRENT_LESSON} as "currentLesson", u.reset_requested_at as "resetRequestedAt"
         from users u ${where}
         order by u.reset_requested_at is null, ${sort === 'active' ? '"lastActiveAt"' : 'u.created_at'} desc, u.id
         limit $${params.length + 1} offset $${params.length + 2}`,
        [...params, pageSize, (page - 1) * pageSize],
      )
      return {
        items: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString(), lastActiveAt: r.lastActiveAt.toISOString(), resetRequestedAt: r.resetRequestedAt?.toISOString() ?? null, currentLesson: r.currentLesson && (TITLES.get(r.currentLesson) ?? null) })),
        total: count!.n,
        page,
        pageSize,
      }
    },
  }
}
export type AdminService = ReturnType<typeof createAdminService>
