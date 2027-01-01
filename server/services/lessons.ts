import type {
  Achievement,
  CheckAnswerResult,
  CheckResult,
  CurriculumData,
  ExerciseSubmitResult,
  ExerciseView,
  GuestCheckResult,
  GuestSubmitResult,
  LearningSummary,
  LessonDetail,
  LessonProgress,
  LessonSection,
  LessonStatus,
  PlaygroundResult,
  RunResult,
} from '../../shared/types.ts'
import { CURRICULUM, LESSONS, type PlacedLesson } from '../content/curriculum/index.ts'
import type { CheckDefinition, LessonDefinition } from '../content/curriculum/types.ts'
import type { Db, Queryable } from '../db/client.ts'
import { displayInput, displayValue, judge } from '../execution/judge.ts'
import { runPlayground, runScript } from '../execution/script.ts'
import type { Signature } from '../execution/starter.ts'
import type { Executor } from '../execution/types.ts'
import type { UserLock } from '../execution/user-lock.ts'
import { ApiError, notFound } from '../lib/errors.ts'
import { dayIn } from '../lib/dates.ts'
import type { AchievementService } from './achievements.ts'

const checksOf = (lesson: LessonDefinition): CheckDefinition[] => lesson.sections.flatMap((s) => (s.kind === 'check' ? [s.check] : []))

const FOUNDATIONS = LESSONS.filter((p) => p.level.number === 0).map((p) => p.lesson.slug)

/** Solving this many library problems shows someone doesn't need the basics. */
const SETTLED_IN = 3

const BY_SLUG = new Map(LESSONS.map((placed) => [placed.lesson.slug, placed]))

/** Reported study time is capped per report, and never more than the time that really passed. */
const MAX_REPORT_SECONDS = 60

/** What a visitor without an account has done, as far as the server knows. */
const newcomer = (): UserState => ({ completed: new Map(), solved: new Set(), answers: new Map(), studySeconds: 0, problemsSolved: 0 })

interface UserState {
  completed: Map<string, Date>
  solved: Set<string>
  /** Last answer and whether any answer was right, per lesson and question. */
  answers: Map<string, { last: number; anyCorrect: boolean }>
  studySeconds: number
  problemsSolved: number
}

const answerKey = (lesson: string, question: string) => `${lesson}/${question}`

function signatureOf(e: Extract<LessonDefinition['exercise'], { kind: 'function' }>): Signature {
  return { fn: e.fn, params: e.params.map(([name, type]) => ({ name, type })), returns: e.returns }
}

export function createLessonService(db: Db, sandbox: Executor, achievements: AchievementService, lock: UserLock) {
  async function lessonId(q: Queryable, slug: string): Promise<number> {
    const [row] = await q.query<{ id: number }>('select id from lessons where slug = $1', [slug])
    if (!row) throw notFound('Lesson')
    return row.id
  }

  async function state(userId: string): Promise<UserState> {
    const [progress, answers, [problems]] = await Promise.all([
      db.query<{ slug: string; completed_at: Date | null; exercise_solved_at: Date | null; study_seconds: number }>(
        `select l.slug, lp.completed_at, lp.exercise_solved_at, lp.study_seconds
         from lesson_progress lp join lessons l on l.id = lp.lesson_id where lp.user_id = $1`,
        [userId],
      ),
      db.query<{ slug: string; question_id: string; last: number; any_correct: boolean }>(
        `select distinct on (l.slug, a.question_id) l.slug, a.question_id, a.answer as last,
           bool_or(a.correct) over (partition by l.slug, a.question_id) as any_correct
         from check_attempts a join lessons l on l.id = a.lesson_id where a.user_id = $1
         order by l.slug, a.question_id, a.created_at desc, a.id desc`,
        [userId],
      ),
      db.query<{ solved: number }>(`select count(*)::int as solved from user_progress where user_id = $1 and status = 'solved'`, [userId]),
    ])
    return {
      completed: new Map(progress.flatMap((p) => (p.completed_at ? [[p.slug, p.completed_at] as const] : []))),
      solved: new Set(progress.filter((p) => p.exercise_solved_at).map((p) => p.slug)),
      answers: new Map(answers.map((a) => [answerKey(a.slug, a.question_id), { last: a.last, anyCorrect: a.any_correct }])),
      studySeconds: progress.reduce((sum, p) => sum + p.study_seconds, 0),
      problemsSolved: problems!.solved,
    }
  }

  /** A lesson opens once the one before it in the course is complete. */
  const statusOf = (placed: PlacedLesson, s: UserState): LessonStatus => {
    if (s.completed.has(placed.lesson.slug)) return 'completed'
    const previous = LESSONS[placed.index - 1]
    return !previous || s.completed.has(previous.lesson.slug) ? 'available' : 'locked'
  }

  function progressOf(lesson: LessonDefinition, s: UserState): LessonProgress {
    const checks = checksOf(lesson)
    return {
      checksCorrect: checks.filter((c) => s.answers.get(answerKey(lesson.slug, c.id))?.anyCorrect).length,
      checksTotal: checks.length,
      exerciseSolved: s.solved.has(lesson.slug),
      completedAt: s.completed.get(lesson.slug)?.toISOString() ?? null,
    }
  }

  function summary(s: UserState): LearningSummary {
    const next = LESSONS.find((p) => statusOf(p, s) === 'available')
    const inModule = next ? LESSONS.filter((p) => p.module.slug === next.module.slug) : []
    const foundations = { completed: FOUNDATIONS.filter((slug) => s.completed.has(slug)).length, total: FOUNDATIONS.length }
    return {
      completed: s.completed.size,
      total: LESSONS.length,
      studySeconds: s.studySeconds,
      foundations,
      settledIn: foundations.completed === foundations.total || s.problemsSolved >= SETTLED_IN,
      next: next
        ? {
            slug: next.lesson.slug,
            title: next.lesson.title,
            minutes: next.lesson.minutes,
            module: next.module.title,
            level: next.level.number,
            levelTitle: next.level.title,
            moduleCompleted: inModule.filter((p) => s.completed.has(p.lesson.slug)).length,
            moduleTotal: inModule.length,
            objectives: next.lesson.objectives,
            progress: progressOf(next.lesson, s),
          }
        : null,
    }
  }

  function exerciseView(lesson: LessonDefinition, solved: boolean): ExerciseView {
    const e = lesson.exercise
    const examples =
      e.kind === 'output'
        ? e.cases.filter((c) => c.sample).map((c) => ({ input: c.stdin.trimEnd(), output: c.stdout }))
        : e.examples.map((args) => ({
            input: displayInput(signatureOf(e), args).map((a) => `${a.name} = ${a.value}`).join(', '),
            output: displayValue(e.solve(...structuredClone(args))),
          }))
    return { kind: e.kind, instructions: e.instructions, starter: e.starter, hints: e.hints, examples, solution: solved ? e.solution : null }
  }

  function grade(lesson: LessonDefinition, questionId: string, answer: number): CheckResult {
    const check = checksOf(lesson).find((c) => c.id === questionId)
    if (!check) throw notFound('Question')
    if (!Number.isInteger(answer) || answer < 0 || answer >= check.options.length) throw new ApiError(400, 'invalid_answer', 'Choose one of the options.')
    return { chosen: answer, correct: answer === check.answer, answer: check.answer, explanation: check.explanation }
  }

  function detailFor(placed: PlacedLesson, s: UserState): LessonDetail {
    const { lesson, level, module, index } = placed
    const { slug } = lesson
    const neighbour = (p: PlacedLesson | undefined) => (p ? { slug: p.lesson.slug, title: p.lesson.title, status: statusOf(p, s) } : null)
    const inModule = module.lessons.map((l) => l.slug)
    const previous = LESSONS[index - 1]
    const locked = statusOf(placed, s) === 'locked' && previous ? { slug: previous.lesson.slug, title: previous.lesson.title } : null

    const sections: LessonSection[] = locked
      ? []
      : lesson.sections.map((section) => {
          if (section.kind !== 'check') return section
          const { answer, explanation, ...check } = section.check
          const given = s.answers.get(answerKey(slug, check.id))
          const result: CheckResult | null = given ? { chosen: given.last, correct: given.last === answer, answer, explanation } : null
          return { kind: 'check', check, result }
        })
    return {
      slug,
      title: lesson.title,
      minutes: lesson.minutes,
      levelNumber: level.number,
      levelTitle: level.title,
      moduleTitle: module.title,
      position: { index: inModule.indexOf(slug) + 1, total: inModule.length },
      locked,
      objectives: lesson.objectives,
      sections,
      exercise: locked ? null : exerciseView(lesson, s.solved.has(slug)),
      takeaways: lesson.takeaways,
      progress: progressOf(lesson, s),
      prev: neighbour(LESSONS[index - 1]),
      next: neighbour(LESSONS[index + 1]),
    }
  }

  function placedOrThrow(slug: string): PlacedLesson {
    const placed = BY_SLUG.get(slug)
    if (!placed) throw notFound('Lesson')
    return placed
  }

  async function unlocked(userId: string, slug: string): Promise<{ placed: PlacedLesson; s: UserState; id: number }> {
    const placed = placedOrThrow(slug)
    const s = await state(userId)
    if (statusOf(placed, s) === 'locked') throw new ApiError(403, 'locked', 'Finish the previous lesson to open this one.')
    const id = await lessonId(db, slug)
    await db.query('insert into lesson_progress (user_id, lesson_id) values ($1, $2) on conflict do nothing', [userId, id])
    return { placed, s, id }
  }

  /** Marks the lesson complete once every check has been answered correctly and the exercise is solved. */
  async function completeIfDone(tx: Queryable, userId: string, id: number, lesson: LessonDefinition): Promise<Date | null> {
    const [row] = await tx.query<{ ready: boolean }>(
      `select lp.exercise_solved_at is not null and lp.completed_at is null
         and (select count(distinct question_id) from check_attempts
              where user_id = $1 and lesson_id = $2 and correct and question_id = any($3::text[])) = cardinality($3::text[]) as ready
       from lesson_progress lp where lp.user_id = $1 and lp.lesson_id = $2 for update`,
      [userId, id, checksOf(lesson).map((c) => c.id)],
    )
    if (!row?.ready) return null
    const [done] = await tx.query<{ completed_at: Date }>(
      'update lesson_progress set completed_at = now() where user_id = $1 and lesson_id = $2 returning completed_at',
      [userId, id],
    )
    await tx.query(`insert into user_activity (user_id, type, lesson_id) values ($1, 'lesson_completed', $2)`, [userId, id])
    return done!.completed_at
  }

  async function earnedAt(userId: string, timeZone: string, at: Date | null): Promise<Achievement[]> {
    if (!at) return []
    return (await achievements.all(userId, timeZone)).filter((a) => a.earnedAt === at.toISOString())
  }

  async function execute(lesson: LessonDefinition, code: string, all: boolean, executor: Executor): Promise<RunResult> {
    const e = lesson.exercise
    if (e.kind === 'output') return runScript(executor, code, e.cases.filter((c) => all || c.sample))
    const inputs = all ? [...e.examples, ...e.hidden] : e.examples
    const cases = inputs.map((input) => ({ input, expected: e.solve(...structuredClone(input)) }))
    return judge(executor, { signature: signatureOf(e), comparator: 'exact', timeLimitSec: 5 }, cases, 'python', code)
  }

  return {
    async summary(userId: string): Promise<LearningSummary> {
      return summary(await state(userId))
    },

    async curriculum(userId: string): Promise<CurriculumData> {
      const s = await state(userId)
      return {
        levels: CURRICULUM.map((level) => ({
          number: level.number,
          title: level.title,
          summary: level.summary,
          modules: level.modules.map((m) => ({
            slug: m.slug,
            title: m.title,
            summary: m.summary,
            topics: m.topics,
            lessons: m.lessons.map((lesson) => ({
              slug: lesson.slug,
              title: lesson.title,
              minutes: lesson.minutes,
              status: statusOf(BY_SLUG.get(lesson.slug)!, s),
            })),
          })),
        })),
        learning: summary(s),
      }
    },

    async detail(userId: string, slug: string): Promise<LessonDetail> {
      const placed = placedOrThrow(slug)
      let s = await state(userId)
      if (statusOf(placed, s) !== 'locked') {
        await db.query('insert into lesson_progress (user_id, lesson_id) values ($1, $2) on conflict do nothing', [userId, await lessonId(db, slug)])
        s = await state(userId)
      }
      return detailFor(placed, s)
    },

    async answer(userId: string, slug: string, questionId: string, answer: number, timeZone: string): Promise<CheckAnswerResult> {
      const { placed, id } = await unlocked(userId, slug)
      const result = grade(placed.lesson, questionId, answer)
      const completedAt = await db.transaction(async (tx) => {
        await tx.query('insert into check_attempts (user_id, lesson_id, question_id, answer, correct) values ($1, $2, $3, $4, $5)', [userId, id, questionId, answer, result.correct])
        return result.correct ? completeIfDone(tx, userId, id, placed.lesson) : null
      })
      return {
        result,
        progress: progressOf(placed.lesson, await state(userId)),
        earned: await earnedAt(userId, timeZone, completedAt),
      }
    },

    /** A lesson's example, as the learner has changed it. Nothing is stored. */
    async playground(userId: string, slug: string, code: string, input: string, executor = sandbox): Promise<PlaygroundResult> {
      await unlocked(userId, slug)
      return lock(userId, () => runPlayground(executor, code, input))
    },

    /**
     * The first lesson, open to anyone. Nothing is stored: the browser remembers what a
     * visitor has done, and sends it through the normal checks if they create an account.
     */
    guest: {
      lesson: (): LessonDetail => detailFor(LESSONS[0]!, newcomer()),
      answer: (questionId: string, answer: number): GuestCheckResult => ({ result: grade(LESSONS[0]!.lesson, questionId, answer) }),
      playground: (visitor: string, code: string, input: string, executor = sandbox): Promise<PlaygroundResult> => lock(visitor, () => runPlayground(executor, code, input)),
      run: (visitor: string, code: string, executor = sandbox): Promise<RunResult> => lock(visitor, () => execute(LESSONS[0]!.lesson, code, false, executor)),
      async submit(visitor: string, code: string, executor = sandbox): Promise<GuestSubmitResult> {
        const { lesson } = LESSONS[0]!
        const result = await lock(visitor, () => execute(lesson, code, true, executor))
        return { result, solution: result.verdict === 'Accepted' ? lesson.exercise.solution : null }
      },
    },

    /** Sample cases only; nothing is stored. */
    async run(userId: string, slug: string, code: string, executor = sandbox): Promise<RunResult> {
      const { placed } = await unlocked(userId, slug)
      return lock(userId, () => execute(placed.lesson, code, false, executor))
    },

    async submit(userId: string, slug: string, code: string, timeZone: string, executor = sandbox): Promise<ExerciseSubmitResult> {
      const { placed, id } = await unlocked(userId, slug)
      const result = await lock(userId, () => execute(placed.lesson, code, true, executor))
      const accepted = result.verdict === 'Accepted'
      const completedAt = await db.transaction(async (tx) => {
        await tx.query('insert into exercise_attempts (user_id, lesson_id, code, verdict, passed, total) values ($1, $2, $3, $4, $5, $6)', [
          userId,
          id,
          code,
          result.verdict,
          result.passed,
          result.total,
        ])
        if (!accepted) return null
        await tx.query('update lesson_progress set exercise_solved_at = coalesce(exercise_solved_at, now()) where user_id = $1 and lesson_id = $2', [userId, id])
        return completeIfDone(tx, userId, id, placed.lesson)
      })
      const s = await state(userId)
      return {
        result,
        progress: progressOf(placed.lesson, s),
        solution: s.solved.has(slug) ? placed.lesson.exercise.solution : null,
        earned: await earnedAt(userId, timeZone, completedAt),
      }
    },

    /** Called every so often while a lesson is open and visible. */
    async addStudyTime(userId: string, slug: string, seconds: number, timeZone: string): Promise<void> {
      const { id } = await unlocked(userId, slug)
      await db.transaction(async (tx) => {
        const [row] = await tx.query<{ elapsed: number | null }>(
          'select extract(epoch from now() - last_active_at)::float8 as elapsed from lesson_progress where user_id = $1 and lesson_id = $2 for update',
          [userId, id],
        )
        const added = Math.floor(Math.max(0, Math.min(seconds, MAX_REPORT_SECONDS, row?.elapsed ?? MAX_REPORT_SECONDS)))
        await tx.query('update lesson_progress set study_seconds = study_seconds + $3, last_active_at = now() where user_id = $1 and lesson_id = $2', [userId, id, added])
        if (!added) return
        await tx.query(
          `insert into study_time (user_id, day, seconds) values ($1, $2::date, $3)
           on conflict (user_id, day) do update set seconds = study_time.seconds + excluded.seconds`,
          [userId, dayIn(timeZone), added],
        )
      })
    },
  }
}
export type LessonService = ReturnType<typeof createLessonService>
