import type {
  ActivityItem,
  CoreStats,
  DayActivity,
  DashboardData,
  Difficulty,
  Language,
  ProblemSummary,
  SolvedBreakdown,
  SubmissionSummary,
  StatisticsData,
  Verdict,
} from '../../shared/types.ts'
import type { Queryable } from '../db/client.ts'
import { addDays, dayIn, streaks } from '../lib/dates.ts'
import type { AchievementService } from './achievements.ts'
import { percentage, type ProblemService } from './problems.ts'
import type { SubmissionService } from './submissions.ts'


/** Everybody gets the same problem on the same calendar day. */
export function dailyProblem(problems: ProblemSummary[], day: string): ProblemSummary {
  const dayNumber = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000)
  // A step that shares no factor with the length visits every problem before repeating.
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
  let step = 17
  while (gcd(step, problems.length) !== 1) step++
  return problems[(dayNumber * step) % problems.length]!
}

/** Unfinished attempts first, then new problems at the user's level that build on topics they know. */
export function recommend(
  all: ProblemSummary[],
  dailySlug: string,
  count = 4,
  recentSubmissions: SubmissionSummary[] = [],
): DashboardData['recommended'] {
  const solved = all.filter((p) => p.status === 'solved')
  const known = new Set(solved.flatMap((p) => p.topics.map((t) => t.slug)))
  const solvedAt = (d: Difficulty) => solved.filter((p) => p.difficulty === d).length
  const level: Difficulty = solvedAt('Easy') < 5 ? 'Easy' : solvedAt('Medium') < 10 ? 'Medium' : 'Hard'
  const rank: Record<Difficulty, number> = { Easy: 0, Medium: 1, Hard: 2 }

  const recentOrder = new Map(recentSubmissions.map((s, index) => [s.problem.slug, index]))
  const latestUnsolvedAttempt = recentSubmissions.find(
    (s) => s.verdict !== 'Accepted' && all.some((p) => p.slug === s.problem.slug && p.status === 'attempted'),
  )
  const attemptedTopics = all.find((p) => p.slug === latestUnsolvedAttempt?.problem.slug)?.topics ?? []
  const started = all
    .filter((p) => p.status === 'attempted')
    .sort((a, b) => (recentOrder.get(a.slug) ?? Number.MAX_SAFE_INTEGER) - (recentOrder.get(b.slug) ?? Number.MAX_SAFE_INTEGER))
    .slice(0, 2)
  const fresh = all
    .filter((p) => p.status === 'todo' && p.slug !== dailySlug)
    .map((p) => {
      const shared = p.topics.find((t) => known.has(t.slug))
      const focus = p.topics.find((t) => attemptedTopics.some((attempted) => attempted.slug === t.slug))
      return { p, shared, focus, distance: Math.abs(rank[p.difficulty] - rank[level]) }
    })
    .sort((a, b) => a.distance - b.distance || Number(!a.focus) - Number(!b.focus) || Number(!a.shared) - Number(!b.shared) || a.p.number - b.p.number)

  return [
    ...started.map((p) => ({ ...p, reason: p.slug === latestUnsolvedAttempt?.problem.slug ? 'Pick up where your last attempt stopped' : 'Attempted, not solved yet' })),
    ...fresh.map(({ p, shared, focus }) => ({
      ...p,
      reason: focus ? `More ${focus.name} practice after your attempt` : shared ? `More practice with ${shared.name}` : `Introduces ${p.topics[0]?.name ?? 'a new topic'}`,
    })),
  ].slice(0, count)
}

export function createStatsService(db: Queryable, problems: ProblemService, submissions: SubmissionService, achievements: AchievementService) {
  async function core(userId: string, timeZone: string): Promise<CoreStats> {
    const breakdown = await db.query<SolvedBreakdown>(
      `select p.difficulty, count(*)::int as total, (count(*) filter (where up.status = 'solved'))::int as solved
       from problems p left join user_progress up on up.problem_id = p.id and up.user_id = $1
       group by p.difficulty order by case p.difficulty when 'Easy' then 1 when 'Medium' then 2 else 3 end`,
      [userId],
    )
    const [counts] = await db.query<{ submissions: number; accepted: number }>(
      `select count(*)::int as submissions, (count(*) filter (where verdict = 'Accepted'))::int as accepted
       from submissions where user_id = $1`,
      [userId],
    )
    const days = await db.query<{ day: string }>(
      `select distinct to_char(created_at at time zone $2::text, 'YYYY-MM-DD') as day
       from submissions where user_id = $1 and verdict = 'Accepted' order by day`,
      [userId, timeZone],
    )
    const streak = streaks(days.map((d) => d.day), dayIn(timeZone))
    return {
      solved: breakdown.reduce((sum, b) => sum + b.solved, 0),
      totalProblems: breakdown.reduce((sum, b) => sum + b.total, 0),
      breakdown,
      submissions: counts!.submissions,
      accepted: counts!.accepted,
      acceptanceRate: percentage(counts!.accepted, counts!.submissions),
      currentStreak: streak.current,
      longestStreak: streak.longest,
      activeToday: streak.activeToday,
    }
  }

  /** The past year, starting on a Sunday so it splits into calendar weeks. */
  async function days(userId: string, timeZone: string): Promise<DayActivity[]> {
    const today = dayIn(timeZone)
    const yearAgo = addDays(today, -364)
    const first = addDays(yearAgo, -new Date(`${yearAgo}T00:00:00Z`).getUTCDay())
    const count = (table: string, column: string) =>
      db.query<{ day: string; n: number }>(
        `select to_char(${column} at time zone $2::text, 'YYYY-MM-DD') as day, count(*)::int as n
         from ${table} where user_id = $1 and ${column} > now() - interval '375 days' group by day`,
        [userId, timeZone],
      )
    const [submitted, solved] = await Promise.all([count('submissions', 'created_at'), count('user_progress', 'solved_at')])
    const submittedOn = new Map(submitted.map((r) => [r.day, r.n]))
    const solvedOn = new Map(solved.map((r) => [r.day, r.n]))
    const result: DayActivity[] = []
    for (let date = first; date <= today; date = addDays(date, 1)) {
      result.push({ date, solved: solvedOn.get(date) ?? 0, submissions: submittedOn.get(date) ?? 0 })
    }
    return result
  }

  async function week(userId: string, timeZone: string): Promise<DashboardData['week']> {
    const today = dayIn(timeZone)
    const first = addDays(today, -6)
    const [studied, finished] = await Promise.all([
      db.query<{ day: string; seconds: number }>(
        `select to_char(day, 'YYYY-MM-DD') as day, seconds from study_time where user_id = $1 and day >= $2::date`,
        [userId, first],
      ),
      db.query<{ day: string; n: number }>(
        `select to_char(created_at at time zone $2::text, 'YYYY-MM-DD') as day, count(*)::int as n from user_activity
         where user_id = $1 and type in ('lesson_completed', 'problem_solved') and created_at > now() - interval '8 days' group by 1`,
        [userId, timeZone],
      ),
    ])
    const secondsOn = new Map(studied.map((r) => [r.day, r.seconds]))
    const finishedOn = new Map(finished.map((r) => [r.day, r.n]))
    return Array.from({ length: 7 }, (_, i) => addDays(first, i)).map((date) => ({
      date,
      minutes: Math.ceil((secondsOn.get(date) ?? 0) / 60),
      finished: finishedOn.get(date) ?? 0,
    }))
  }

  return {
    core,
    days,

    async dashboard(userId: string, timeZone: string): Promise<Omit<DashboardData, 'learning'>> {
      const [stats, all, recent, activity, earned, dueRows, lastWeek] = await Promise.all([
        core(userId, timeZone),
        problems.all(userId),
        submissions.list(userId, { page: 1, pageSize: 5 }),
        db.query<{ type: ActivityItem['type']; created_at: Date; slug: string | null; title: string; difficulty: Difficulty; lesson_slug: string | null; lesson_title: string }>(
          `select a.type, a.created_at, p.slug, p.title, p.difficulty, l.slug as lesson_slug, l.title as lesson_title
           from user_activity a left join problems p on p.id = a.problem_id left join lessons l on l.id = a.lesson_id
           where a.user_id = $1 order by a.created_at desc, a.id desc limit 6`,
          [userId],
        ),
        achievements.all(userId, timeZone),
        db.query<{ slug: string }>(
          `select p.slug from problem_reviews r join problems p on p.id = r.problem_id
           where r.user_id = $1 and r.next_review_at <= now() order by r.next_review_at, p.number limit 5`,
          [userId],
        ),
        week(userId, timeZone),
      ])
      const daily = dailyProblem(all, dayIn(timeZone))
      const dueOrder = new Map(dueRows.map((row, index) => [row.slug, index]))
      return {
        stats,
        daily,
        dueReviews: all.filter((problem) => dueOrder.has(problem.slug)).sort((a, b) => dueOrder.get(a.slug)! - dueOrder.get(b.slug)!),
        recommended: recommend(all, daily.slug, 4, recent.items),
        recentSubmissions: recent.items,
        activity: [
          // First, so that an achievement is listed above the solve that earned it.
          ...earned.flatMap((a): ActivityItem[] =>
            a.earnedAt ? [{ type: 'achievement', createdAt: a.earnedAt, achievement: { id: a.id, title: a.title }, problem: null }] : [],
          ),
          ...activity.map((a) => ({
            type: a.type,
            createdAt: a.created_at.toISOString(),
            problem: a.slug ? { slug: a.slug, title: a.title, difficulty: a.difficulty } : null,
            ...(a.lesson_slug ? { lesson: { slug: a.lesson_slug, title: a.lesson_title } } : {}),
          })),
        ]
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 6),
        week: lastWeek,
      }
    },

    async statistics(userId: string, timeZone: string): Promise<StatisticsData> {
      const [stats, year, attempts, verdicts, languages, topics] = await Promise.all([
        core(userId, timeZone),
        days(userId, timeZone),
        // Submissions up to and including the one that solved each problem.
        db.query<{ n: number }>(
          `select count(s.id)::int as n from user_progress up
           join submissions s on s.user_id = up.user_id and s.problem_id = up.problem_id and s.created_at <= up.solved_at
           where up.user_id = $1 and up.status = 'solved' group by up.problem_id`,
          [userId],
        ),
        db.query<{ verdict: Verdict; count: number }>(
          'select verdict, count(*)::int as count from submissions where user_id = $1 group by verdict order by count desc, verdict',
          [userId],
        ),
        db.query<{ language: Language; count: number }>(
          'select language, count(*)::int as count from submissions where user_id = $1 group by language order by count desc, language',
          [userId],
        ),
        problems.topics(userId),
      ])
      const solving = attempts.length
        ? {
            firstTry: percentage(attempts.filter((a) => a.n === 1).length, attempts.length)!,
            averageSubmissions: Math.round((attempts.reduce((sum, a) => sum + a.n, 0) / attempts.length) * 10) / 10,
          }
        : null
      return { stats, days: year, solving, verdicts, languages, topics }
    },
  }
}
export type StatsService = ReturnType<typeof createStatsService>
