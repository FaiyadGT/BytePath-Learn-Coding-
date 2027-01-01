import type {
  CaseResult,
  Difficulty,
  Language,
  Page,
  RunResult,
  SubmissionDetail,
  SubmissionSummary,
  SubmitResult,
  Verdict,
} from '../../shared/types.ts'
import type { Db } from '../db/client.ts'
import { judge } from '../execution/judge.ts'
import type { Executor } from '../execution/types.ts'
import { notFound } from '../lib/errors.ts'
import { createUserLock, type UserLock } from '../execution/user-lock.ts'
import type { AchievementService } from './achievements.ts'
import type { ProblemService } from './problems.ts'

interface SubmissionRow {
  id: string
  number: number
  slug: string
  title: string
  difficulty: Difficulty
  language: Language
  verdict: Verdict
  passed: number
  total: number
  runtime_ms: number | null
  memory_kb: number | null
  created_at: Date
}
const COLUMNS = `s.id, p.number, p.slug, p.title, p.difficulty, s.language, s.verdict, s.passed, s.total,
  s.runtime_ms, s.memory_kb, s.created_at`

const toSummary = (r: SubmissionRow): SubmissionSummary => ({
  id: r.id,
  problem: { number: r.number, slug: r.slug, title: r.title, difficulty: r.difficulty },
  language: r.language,
  verdict: r.verdict,
  passed: r.passed,
  total: r.total,
  runtimeMs: r.runtime_ms,
  memoryKb: r.memory_kb,
  createdAt: r.created_at.toISOString(),
})

export interface SubmissionFilters {
  problem?: string
  verdict?: Verdict
  language?: Language
  page: number
  pageSize: number
}

export function createSubmissionService(db: Db, problems: ProblemService, sandbox: Executor, achievements: AchievementService, exclusively: UserLock = createUserLock()) {

  /** Stores the attempt and everything derived from it, all or nothing. */
  async function record(userId: string, problemId: number, language: Language, code: string, result: RunResult, timeZone: string) {
    const accepted = result.verdict === 'Accepted'
    const failedCase =
      accepted || result.verdict === 'Compilation Error'
        ? null
        : (result.cases.find((c) => c.status !== 'passed') ?? null)

    return db.transaction(async (tx) => {
      const [submission] = await tx.query<{ id: string }>(
        `insert into submissions
           (user_id, problem_id, language, code, verdict, passed, total, runtime_ms, memory_kb, error_message, failed_case)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb) returning id`,
        [
          userId,
          problemId,
          language,
          code,
          result.verdict,
          result.passed,
          result.total,
          result.runtimeMs,
          result.memoryKb === null ? null : Math.round(result.memoryKb),
          result.errorMessage,
          failedCase && JSON.stringify(failedCase),
        ],
      )
      const id = submission!.id
      await tx.query('update users set time_zone = $2 where id = $1 and time_zone <> $2', [userId, timeZone])
      // Locks the problem row, which also serialises concurrent submissions by one user.
      await tx.query(
        'update problems set submission_count = submission_count + 1, accepted_count = accepted_count + $2 where id = $1',
        [problemId, accepted ? 1 : 0],
      )
      const [before] = await tx.query<{ status: string }>(
        'select status from user_progress where user_id = $1 and problem_id = $2',
        [userId, problemId],
      )
      await tx.query(
        `insert into user_progress (user_id, problem_id, status, attempts, solved_at)
         values ($1, $2, $3::text, 1, case when $3::text = 'solved' then now() end)
         on conflict (user_id, problem_id) do update set
           attempts = user_progress.attempts + 1,
           last_submitted_at = now(),
           status = case when user_progress.status = 'solved' then 'solved' else excluded.status end,
           solved_at = coalesce(user_progress.solved_at, excluded.solved_at)`,
        [userId, problemId, accepted ? 'solved' : 'attempted'],
      )
      if (accepted && before?.status !== 'solved') {
        await tx.query(
          `insert into user_activity (user_id, type, problem_id, submission_id) values ($1, 'problem_solved', $2, $3)`,
          [userId, problemId, id],
        )
      }
      if (accepted) {
        await tx.query(
          `insert into problem_reviews (user_id, problem_id)
           values ($1, $2)
           on conflict (user_id, problem_id) do update set
             interval_days = case when problem_reviews.next_review_at <= now() then least(30, problem_reviews.interval_days * 2) else problem_reviews.interval_days end,
             review_count = problem_reviews.review_count + case when problem_reviews.next_review_at <= now() then 1 else 0 end,
             last_reviewed_at = now(),
             next_review_at = case
               when problem_reviews.next_review_at <= now()
               then now() + make_interval(days => least(30, problem_reviews.interval_days * 2))
               else problem_reviews.next_review_at
             end`,
          [userId, problemId],
        )
      }
      return id
    })
  }

  async function detail(userId: string, id: string): Promise<SubmissionDetail> {
    const [row] = await db.query<
      SubmissionRow & { code: string; error_message: string | null; failed_case: CaseResult | null }
    >(
      `select ${COLUMNS}, s.code, s.error_message, s.failed_case
       from submissions s join problems p on p.id = s.problem_id where s.id = $1 and s.user_id = $2`,
      [id, userId],
    )
    if (!row) throw notFound('Submission')
    return { ...toSummary(row), code: row.code, errorMessage: row.error_message, failedCase: row.failed_case }
  }

  async function list(userId: string, f: SubmissionFilters): Promise<Page<SubmissionSummary>> {
    const params: unknown[] = [userId]
    const where = ['s.user_id = $1']
    const add = (column: string, value: unknown) => {
      if (value === undefined) return
      params.push(value)
      where.push(`${column} = $${params.length}`)
    }
    add('p.slug', f.problem)
    add('s.verdict', f.verdict)
    add('s.language', f.language)
    const from = `from submissions s join problems p on p.id = s.problem_id where ${where.join(' and ')}`
    const [count] = await db.query<{ total: number }>(`select count(*)::int as total ${from}`, params)
    const rows = await db.query<SubmissionRow>(
      `select ${COLUMNS} ${from} order by s.created_at desc, s.id limit $${params.length + 1} offset $${params.length + 2}`,
      [...params, f.pageSize, (f.page - 1) * f.pageSize],
    )
    return { items: rows.map(toSummary), total: count!.total, page: f.page, pageSize: f.pageSize }
  }

  return {
    detail,
    list,

    /** Sample cases only; nothing is stored. */
    run: (userId: string, slug: string, language: Language, code: string, executor = sandbox): Promise<RunResult> =>
      exclusively(userId, async () => {
        const problem = await problems.forJudging(slug, true)
        return judge(executor, problem, problem.cases, language, code)
      }),

    submit: (userId: string, slug: string, language: Language, code: string, timeZone: string, executor = sandbox): Promise<SubmitResult> =>
      exclusively(userId, async () => {
        const problem = await problems.forJudging(slug, false)
        const result = await judge(executor, problem, problem.cases, language, code)
        const submission = await detail(userId, await record(userId, problem.id, language, code, result, timeZone))
        const earned =
          submission.verdict === 'Accepted'
            ? (await achievements.all(userId, timeZone)).filter((a) => a.earnedAt === submission.createdAt)
            : []
        return { submission, earned }
      }),
  }
}
export type SubmissionService = ReturnType<typeof createSubmissionService>
