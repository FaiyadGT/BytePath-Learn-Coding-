import type { Difficulty, InterviewDetail, InterviewSummary } from '../../shared/types.ts'
import { INTERVIEW_FORMATS } from '../content/interviews.ts'
import type { Db } from '../db/client.ts'
import { ApiError, notFound } from '../lib/errors.ts'

const DEADLINE = 'i.started_at + make_interval(mins => i.minutes)'
const END = `least(i.ended_at, ${DEADLINE})`
/** How long an interview that ran out of time keeps asking to be reviewed. */
const REMIND_HOURS = 12

interface Row {
  id: string
  format: string
  minutes: number
  started_at: Date
  remaining_ms: number
  finished: boolean
  slug: string
  number: number
  title: string
  difficulty: Difficulty
  attempts: number
  solved_at: Date | null
}

const SELECT = `
  select i.id, i.format, i.minutes, i.started_at, i.ended_at is not null as finished,
    greatest(0, extract(epoch from (${DEADLINE} - now())) * 1000)::float8 as remaining_ms,
    p.slug, p.number, p.title, p.difficulty,
    (select count(*)::int from submissions s where s.user_id = i.user_id and s.problem_id = p.id
       and s.created_at between i.started_at and ${END}) as attempts,
    (select min(s.created_at) from submissions s where s.user_id = i.user_id and s.problem_id = p.id
       and s.verdict = 'Accepted' and s.created_at between i.started_at and ${END}) as solved_at
  from interviews i join interview_problems ip on ip.interview_id = i.id join problems p on p.id = ip.problem_id`

const title = (format: string) => INTERVIEW_FORMATS.find((f) => f.id === format)?.title ?? 'Mock interview'

function group(rows: Row[]): InterviewDetail[] {
  const byId = new Map<string, InterviewDetail>()
  for (const r of rows) {
    let interview = byId.get(r.id)
    if (!interview) {
      interview = {
        id: r.id,
        title: title(r.format),
        minutes: r.minutes,
        startedAt: r.started_at.toISOString(),
        remainingMs: r.finished ? 0 : Math.round(r.remaining_ms),
        finished: r.finished,
        problems: [],
      }
      byId.set(r.id, interview)
    }
    interview.problems.push({
      slug: r.slug,
      number: r.number,
      title: r.title,
      difficulty: r.difficulty,
      attempts: r.attempts,
      solvedAfterMs: r.solved_at ? r.solved_at.getTime() - r.started_at.getTime() : null,
    })
  }
  return [...byId.values()]
}

/** Timed practice. The server's clock decides what counts, not the browser's. */
export function createInterviewService(db: Db) {
  async function detail(userId: string, id: string): Promise<InterviewDetail> {
    const [interview] = group(await db.query<Row>(`${SELECT} where i.id = $1 and i.user_id = $2 order by ip.position`, [id, userId]))
    if (!interview) throw notFound('Interview')
    return interview
  }

  return {
    detail,

    /** The interview in progress, or one whose time ran out before the user finished it. */
    async active(userId: string): Promise<InterviewDetail | null> {
      const rows = await db.query<Row>(
        `${SELECT} where i.user_id = $1 and i.ended_at is null and ${DEADLINE} > now() - make_interval(hours => ${REMIND_HOURS})
         order by i.started_at desc, ip.position`,
        [userId],
      )
      return group(rows)[0] ?? null
    },

    async list(userId: string): Promise<InterviewSummary[]> {
      const rows = await db.query<Row>(
        `${SELECT} where i.id in (select id from interviews where user_id = $1 order by started_at desc limit 50)
         order by i.started_at desc, i.id, ip.position`,
        [userId],
      )
      return group(rows).map(({ problems, ...rest }) => ({
        ...rest,
        total: problems.length,
        solved: problems.filter((p) => p.solvedAfterMs !== null).length,
      }))
    },

    /** Picks problems the user hasn't solved or been asked before, as far as there are any left. */
    start: (userId: string, formatId: string): Promise<{ id: string }> =>
      db.transaction(async (tx) => {
        const format = INTERVIEW_FORMATS.find((f) => f.id === formatId)
        if (!format) throw notFound('Interview format')
        // Locking the user makes two simultaneous starts wait for each other.
        await tx.query('select 1 from users where id = $1 for update', [userId])
        const running = await tx.query(`select 1 from interviews i where user_id = $1 and ended_at is null and ${DEADLINE} > now()`, [userId])
        if (running.length) throw new ApiError(409, 'interview_running', 'You already have an interview in progress.')
        await tx.query(`update interviews i set ended_at = ${DEADLINE} where user_id = $1 and ended_at is null`, [userId])

        const [interview] = await tx.query<{ id: string }>(
          'insert into interviews (user_id, format, minutes) values ($1, $2, $3) returning id',
          [userId, format.id, format.minutes],
        )
        for (const [position, difficulty] of format.difficulties.entries()) {
          await tx.query(
            `insert into interview_problems (interview_id, problem_id, position)
             select $1, p.id, $3 from problems p
             left join user_progress up on up.problem_id = p.id and up.user_id = $2
             where p.difficulty = $4 and p.id not in (select problem_id from interview_problems where interview_id = $1)
             order by coalesce(up.status, '') = 'solved',
               (select count(*) from interview_problems ip join interviews i on i.id = ip.interview_id
                where i.user_id = $2 and ip.problem_id = p.id),
               random()
             limit 1`,
            [interview!.id, userId, position, difficulty],
          )
        }
        return { id: interview!.id }
      }),

    /** Finishing twice changes nothing. */
    async finish(userId: string, id: string): Promise<void> {
      const rows = await db.query(
        `update interviews i set ended_at = coalesce(i.ended_at, least(now(), ${DEADLINE})) where id = $1 and user_id = $2 returning id`,
        [id, userId],
      )
      if (!rows.length) throw notFound('Interview')
    },
  }
}
export type InterviewService = ReturnType<typeof createInterviewService>
