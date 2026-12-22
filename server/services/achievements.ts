import type { Achievement, Difficulty, Language } from '../../shared/types.ts'
import { LESSONS } from '../content/curriculum/index.ts'
import { STUDY_PLANS } from '../content/study-plans.ts'
import type { Queryable } from '../db/client.ts'
import { addDays } from '../lib/dates.ts'

/** Everything achievements are derived from, oldest first. Times are ISO strings. */
export interface History {
  library: { slug: string; topics: string[] }[]
  solves: { slug: string; difficulty: Difficulty; topics: string[]; failedBefore: number; at: string }[]
  /** Calendar days with an accepted submission, and when the first one came in. */
  days: { day: string; at: string }[]
  languages: { language: Language; at: string }[]
  /** When the last problem of each fully solved mock interview was accepted. */
  interviews: string[]
  /** Completed lessons, oldest first. */
  lessons: { slug: string; module: string; at: string }[]
}

/** The first time each value turns up. */
function firsts(items: { key: string; at: string }[]): string[] {
  const seen = new Map<string, string>()
  for (const { key, at } of items) if (!seen.has(key)) seen.set(key, at)
  return [...seen.values()]
}

/** The time a streak first reached 1 day, 2 days, and so on. */
function streakMilestones(days: History['days']): string[] {
  const reached: string[] = []
  let run = 0
  let previous = ''
  for (const { day, at } of days) {
    run = previous && addDays(previous, 1) === day ? run + 1 : 1
    if (run > reached.length) reached.push(at)
    previous = day
  }
  return reached
}

/** The time each group was completed, for groups that are. */
function completions(groups: string[][], solves: History['solves']): string[] {
  const solvedAt = new Map(solves.map((s) => [s.slug, s.at]))
  return groups
    .filter((slugs) => slugs.length && slugs.every((s) => solvedAt.has(s)))
    .map((slugs) => slugs.map((s) => solvedAt.get(s)!).sort().at(-1)!)
    .sort()
}

/** When each module with written lessons was finished. */
function moduleCompletions(done: History['lessons']): string[] {
  const at = new Map(done.map((l) => [l.slug, l.at]))
  const modules = [...new Set(LESSONS.map((p) => p.module.slug))]
  return modules
    .map((m) => LESSONS.filter((p) => p.module.slug === m).map((p) => at.get(p.lesson.slug)))
    .filter((times): times is string[] => times.every(Boolean))
    .map((times) => times.sort().at(-1)!)
    .sort()
}

/**
 * Each achievement is a list of moments and how many are needed: it is earned at the
 * moment the target is reached. Nothing is stored, so achievements can't disagree with
 * the activity behind them, and new ones apply to past work.
 */
export function achievementsFor(h: History): Achievement[] {
  const all = h.solves.map((s) => s.at)
  const where = (test: (s: History['solves'][number]) => boolean) => h.solves.filter(test).map((s) => s.at)
  const topics = [...new Set(h.library.flatMap((p) => p.topics))]
  const streak = streakMilestones(h.days)

  const rules: [id: string, title: string, description: string, moments: string[], target: number][] = [
    ['first-lesson', 'First lesson', 'Complete a lesson.', h.lessons.map((l) => l.at), 1],
    ['module-complete', 'Module complete', 'Complete every lesson in a module.', moduleCompletions(h.lessons), 1],
    ['first-solve', 'First solve', 'Solve a problem.', all, 1],
    ['ten-solved', 'Getting going', 'Solve 10 problems.', all, 10],
    ['twenty-five-solved', 'Well practised', 'Solve 25 problems.', all, 25],
    ['library-complete', 'Whole library', 'Solve every problem on Bytepath.', all, h.library.length],
    ['first-medium', 'Stepping up', 'Solve a medium problem.', where((s) => s.difficulty === 'Medium'), 1],
    ['first-hard', 'Hard won', 'Solve a hard problem.', where((s) => s.difficulty === 'Hard'), 1],
    ['streak-3', 'Three in a row', 'Get an accepted solution three days in a row.', streak, 3],
    ['streak-7', 'Full week', 'Get an accepted solution seven days in a row.', streak, 7],
    ['streak-30', 'Full month', 'Get an accepted solution 30 days in a row.', streak, 30],
    ['first-try', 'Clean start', 'Solve 5 problems with your first submission.', where((s) => s.failedBefore === 0), 5],
    ['persistence', 'Didn’t give up', 'Solve a problem after 5 or more failed submissions.', where((s) => s.failedBefore >= 5), 1],
    ['polyglot', 'Polyglot', 'Get accepted solutions in all 4 languages.', h.languages.map((l) => l.at), 4],
    ['explorer', 'Explorer', 'Solve problems from 10 different topics.', firsts(h.solves.flatMap((s) => s.topics.map((key) => ({ key, at: s.at })))), 10],
    [
      'topic-complete',
      'Topic complete',
      'Solve every problem in a topic.',
      completions(topics.map((t) => h.library.filter((p) => p.topics.includes(t)).map((p) => p.slug)), h.solves),
      1,
    ],
    [
      'plan-complete',
      'Plan complete',
      'Finish a study plan.',
      completions(STUDY_PLANS.map((plan) => plan.stages.flatMap((s) => s.problems)), h.solves),
      1,
    ],
    ['interview-passed', 'Under pressure', 'Solve every problem of a mock interview in time.', h.interviews, 1],
  ]
  return rules.map(([id, title, description, moments, target]) => ({
    id,
    title,
    description,
    target,
    progress: Math.min(moments.length, target),
    earnedAt: moments[target - 1] ?? null,
  }))
}

export function createAchievementService(db: Queryable) {
  async function history(userId: string, timeZone: string): Promise<History> {
    const [library, solves, days, languages, interviews, lessons] = await Promise.all([
      db.query<{ id: number; slug: string; topics: string[] }>(
        `select p.id, p.slug, array_agg(t.slug) as topics from problems p
         join problem_topics pt on pt.problem_id = p.id join topics t on t.id = pt.topic_id group by p.id`,
      ),
      db.query<{ slug: string; difficulty: Difficulty; solved_at: Date; failed_before: number }>(
        `select p.slug, p.difficulty, up.solved_at,
           (select count(*)::int from submissions s where s.user_id = up.user_id and s.problem_id = up.problem_id
              and s.verdict <> 'Accepted' and s.created_at < up.solved_at) as failed_before
         from user_progress up join problems p on p.id = up.problem_id
         where up.user_id = $1 and up.status = 'solved' order by up.solved_at, p.id`,
        [userId],
      ),
      db.query<{ day: string; at: Date }>(
        `select to_char(created_at at time zone $2::text, 'YYYY-MM-DD') as day, min(created_at) as at
         from submissions where user_id = $1 and verdict = 'Accepted' group by day order by day`,
        [userId, timeZone],
      ),
      db.query<{ language: Language; at: Date }>(
        `select language, min(created_at) as at from submissions where user_id = $1 and verdict = 'Accepted' group by language order by at`,
        [userId],
      ),
      db.query<{ at: Date }>(
        `select max(solved.at) as at from interviews i
         join interview_problems ip on ip.interview_id = i.id
         left join lateral (
           select min(s.created_at) as at from submissions s
           where s.user_id = i.user_id and s.problem_id = ip.problem_id and s.verdict = 'Accepted'
             and s.created_at between i.started_at and least(i.ended_at, i.started_at + make_interval(mins => i.minutes))
         ) solved on true
         where i.user_id = $1 group by i.id having count(*) = count(solved.at) order by at`,
        [userId],
      ),
      db.query<{ slug: string; module_slug: string; completed_at: Date }>(
        `select l.slug, l.module_slug, lp.completed_at from lesson_progress lp join lessons l on l.id = lp.lesson_id
         where lp.user_id = $1 and lp.completed_at is not null order by lp.completed_at, l.position`,
        [userId],
      ),
    ])
    const topicsOf = new Map(library.map((p) => [p.slug, p.topics]))
    return {
      library,
      solves: solves.map((s) => ({
        slug: s.slug,
        difficulty: s.difficulty,
        topics: topicsOf.get(s.slug) ?? [],
        failedBefore: s.failed_before,
        at: s.solved_at.toISOString(),
      })),
      days: days.map((d) => ({ day: d.day, at: d.at.toISOString() })),
      languages: languages.map((l) => ({ language: l.language, at: l.at.toISOString() })),
      interviews: interviews.map((i) => i.at.toISOString()),
      lessons: lessons.map((l) => ({ slug: l.slug, module: l.module_slug, at: l.completed_at.toISOString() })),
    }
  }

  return {
    all: async (userId: string, timeZone: string): Promise<Achievement[]> => achievementsFor(await history(userId, timeZone)),
  }
}
export type AchievementService = ReturnType<typeof createAchievementService>
