import { type Request, type Response, Router } from 'express'
import { ipKeyGenerator } from 'express-rate-limit'
import { z } from 'zod'
import { DIFFICULTIES, LANGUAGES } from '../../shared/types.ts'
import { INTERVIEW_FORMATS } from '../content/interviews.ts'
import { browserExecutor, ProgramReady } from '../execution/browser.ts'
import type { Executor } from '../execution/types.ts'
import { validTimeZone } from '../lib/dates.ts'
import { notFound } from '../lib/errors.ts'
import { browserRunLimit, executionLimit, guestExecutionLimit, publicLimit } from '../middleware/rate-limit.ts'
import { currentUser, requireUser } from '../middleware/session.ts'
import type { AchievementService } from '../services/achievements.ts'
import type { AuthService } from '../services/auth.ts'
import type { CollectionService } from '../services/collections.ts'
import type { DraftService } from '../services/drafts.ts'
import type { InterviewService } from '../services/interviews.ts'
import type { LessonService } from '../services/lessons.ts'
import type { LearningService } from '../services/learning.ts'
import type { ProblemService } from '../services/problems.ts'
import type { StatsService } from '../services/stats.ts'
import type { SubmissionService } from '../services/submissions.ts'

const paging = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
}
const problemQuery = z.object({
  search: z.string().trim().max(100).optional(),
  difficulty: z.enum(DIFFICULTIES).optional(),
  topic: z.string().max(50).optional(),
  status: z.enum(['todo', 'attempted', 'solved']).optional(),
  sort: z.enum(['number', 'title', 'difficulty', 'acceptance']).default('number'),
  order: z.enum(['asc', 'desc']).default('asc'),
  ...paging,
})
const submissionQuery = z.object({
  problem: z.string().max(100).optional(),
  verdict: z
    .enum(['Accepted', 'Wrong Answer', 'Runtime Error', 'Compilation Error', 'Time Limit Exceeded'])
    .optional(),
  language: z.enum(LANGUAGES).optional(),
  ...paging,
})
const codeBody = z.object({
  language: z.enum(LANGUAGES),
  code: z
    .string()
    .max(50_000, 'Your code is longer than 50,000 characters.')
    .refine((c) => c.trim() !== '', 'Write some code first.')
    .refine((c) => !c.includes('\0'), 'Your code contains an invalid character.'),
})

/** Sent when Python runs in the browser: first to get the program, then with its output. */
const browserBody = z.object({
  browser: z
    .union([
      z.literal('prepare'),
      z.object({
        marker: z.string().regex(/^@@[0-9a-f]{18}$/),
        outcome: z.enum(['ok', 'compile_error', 'runtime_error', 'time_limit']),
        stdout: z.string().max(900_000),
        stderr: z.string().max(50_000),
        runtimeMs: z.number().int().min(0).max(120_000).nullable(),
      }),
    ])
    .optional(),
})

/** Runs the work where the request asks: in the browser, or in the server's sandbox. */
async function runFor<T>(req: Request, res: Response, work: (executor: Executor | undefined) => Promise<T>, status = 200): Promise<void> {
  const { browser } = browserBody.parse(req.body)
  try {
    const result = await work(browser && browserExecutor(browser))
    res.status(status).json(result)
  } catch (error) {
    if (!(error instanceof ProgramReady)) throw error
    res.json({ program: error.program })
  }
}

const lessonCode = codeBody.pick({ code: true })
const checkBody = z.object({ answer: z.number().int().min(0).max(20) })
const playgroundBody = lessonCode.extend({ input: z.string().max(2000, 'Use at most 2,000 characters of input.').default('') })

const listBody = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(60, 'Use at most 60 characters.'),
  description: z.string().trim().max(200, 'Use at most 200 characters.').default(''),
})
const createListBody = listBody.extend({ problem: z.string().max(100).optional() })

/** A malformed id can't belong to anything, so it is a 404 rather than a database error. */
function idParam(value: unknown, what: string): string {
  const id = z.uuid().safeParse(value)
  if (!id.success) throw notFound(what)
  return id.data
}

export interface Services {
  auth: AuthService
  problems: ProblemService
  submissions: SubmissionService
  stats: StatsService
  learning: LearningService
  collections: CollectionService
  achievements: AchievementService
  interviews: InterviewService
  lessons: LessonService
  drafts: DraftService
}

/** One sample problem and the first lesson are open to visitors without an account. */
export function tryRoutes({ submissions, lessons }: Pick<Services, 'submissions' | 'lessons'>): Router {
  const router = Router()
  const visitorOf = (req: Request) => `guest:${ipKeyGenerator(req.ip ?? '')}`
  const browserRuns = browserRunLimit(visitorOf)
  router.post('/run', guestExecutionLimit(), browserRuns, async (req, res) => {
    const { language, code } = codeBody.parse(req.body)
    await runFor(req, res, (executor) => submissions.run(visitorOf(req), 'two-sum', language, code, language === 'python' ? executor : undefined))
  })

  const reading = publicLimit()
  // A first lesson means many small runs, so it gets more room than the sample problem.
  const lessonRuns = guestExecutionLimit(12)
  router.get('/lesson', reading, (_req, res) => {
    res.json(lessons.guest.lesson())
  })
  router.post('/lesson/checks/:id', reading, (req, res) => {
    res.json(lessons.guest.answer(String(req.params.id), checkBody.parse(req.body).answer))
  })
  router.post('/lesson/playground', lessonRuns, browserRuns, async (req, res) => {
    const { code, input } = playgroundBody.parse(req.body)
    await runFor(req, res, (executor) => lessons.guest.playground(visitorOf(req), code, input, executor))
  })
  router.post('/lesson/exercise/run', lessonRuns, browserRuns, async (req, res) => {
    const { code } = lessonCode.parse(req.body)
    await runFor(req, res, (executor) => lessons.guest.run(visitorOf(req), code, executor))
  })
  router.post('/lesson/exercise/submit', lessonRuns, browserRuns, async (req, res) => {
    const { code } = lessonCode.parse(req.body)
    await runFor(req, res, (executor) => lessons.guest.submit(visitorOf(req), code, executor))
  })
  return router
}

/** Everything here needs a signed-in user. */
export function apiRoutes({ auth, problems, submissions, stats, learning, collections, achievements, interviews, lessons, drafts }: Services): Router {
  const router = Router()
  router.use(requireUser(auth))
  const executions = executionLimit()
  const browserRuns = browserRunLimit((_req, res) => currentUser(res).id)
  const timeZone = (req: Request) => validTimeZone(req.get('X-Timezone'))

  router.get('/dashboard', async (req, res) => {
    const userId = currentUser(res).id
    const [data, learning] = await Promise.all([stats.dashboard(userId, timeZone(req)), lessons.summary(userId)])
    res.json({ ...data, learning })
  })
  router.get('/statistics', async (req, res) => {
    res.json(await stats.statistics(currentUser(res).id, timeZone(req)))
  })

  router.get('/curriculum', async (_req, res) => {
    res.json(await lessons.curriculum(currentUser(res).id))
  })
  router.get('/lessons/:slug', async (req, res) => {
    res.json(await lessons.detail(currentUser(res).id, req.params.slug))
  })
  router.post('/lessons/:slug/checks/:id', async (req, res) => {
    const { answer } = checkBody.parse(req.body)
    res.json(await lessons.answer(currentUser(res).id, req.params.slug, req.params.id, answer, timeZone(req)))
  })
  router.post('/lessons/:slug/playground', executions, browserRuns, async (req, res) => {
    const { code, input } = playgroundBody.parse(req.body)
    await runFor(req, res, (executor) => lessons.playground(currentUser(res).id, String(req.params.slug), code, input, executor))
  })
  router.post('/lessons/:slug/exercise/run', executions, browserRuns, async (req, res) => {
    const { code } = lessonCode.parse(req.body)
    await runFor(req, res, (executor) => lessons.run(currentUser(res).id, String(req.params.slug), code, executor))
  })
  router.post('/lessons/:slug/exercise/submit', executions, browserRuns, async (req, res) => {
    const { code } = lessonCode.parse(req.body)
    await runFor(req, res, (executor) => lessons.submit(currentUser(res).id, String(req.params.slug), code, timeZone(req), executor))
  })
  router.post('/lessons/:slug/time', async (req, res) => {
    const { seconds } = z.object({ seconds: z.number().min(0).max(600) }).parse(req.body)
    await lessons.addStudyTime(currentUser(res).id, req.params.slug, seconds, timeZone(req))
    res.status(204).end()
  })

  router.get('/achievements', async (req, res) => {
    res.json(await achievements.all(currentUser(res).id, timeZone(req)))
  })

  router.get('/interviews', async (_req, res) => {
    res.json({ formats: INTERVIEW_FORMATS, items: await interviews.list(currentUser(res).id) })
  })
  router.get('/interviews/active', async (_req, res) => {
    res.json({ interview: await interviews.active(currentUser(res).id) })
  })
  router.post('/interviews', async (req, res) => {
    const { format } = z.object({ format: z.string().max(50) }).parse(req.body)
    res.status(201).json(await interviews.start(currentUser(res).id, format))
  })
  router.get('/interviews/:id', async (req, res) => {
    res.json(await interviews.detail(currentUser(res).id, idParam(req.params.id, 'Interview')))
  })
  router.post('/interviews/:id/finish', async (req, res) => {
    await interviews.finish(currentUser(res).id, idParam(req.params.id, 'Interview'))
    res.status(204).end()
  })

  router.get('/topics', async (_req, res) => {
    res.json(await problems.topics(currentUser(res).id))
  })
  router.get('/topics/:slug', async (req, res) => {
    res.json(await learning.topic(currentUser(res).id, req.params.slug))
  })
  router.get('/study-plans', async (_req, res) => {
    res.json(await learning.plans(currentUser(res).id))
  })
  router.get('/study-plans/:slug', async (req, res) => {
    res.json(await learning.plan(currentUser(res).id, req.params.slug))
  })
  router.get('/problems', async (req, res) => {
    res.json(await problems.list(currentUser(res).id, problemQuery.parse(req.query)))
  })
  router.get('/problems/:slug', async (req, res) => {
    res.json(await problems.detail(currentUser(res).id, req.params.slug))
  })
  router.get('/drafts/:slug/:language', async (req, res) => {
    const language = z.enum(LANGUAGES).parse(req.params.language)
    res.json(await drafts.get(currentUser(res).id, req.params.slug, language))
  })
  router.put('/drafts/:slug/:language', async (req, res) => {
    const language = z.enum(LANGUAGES).parse(req.params.language)
    const { code } = z.object({ code: z.string().max(50_000).refine((c) => !c.includes('\0'), 'Your code contains an invalid character.') }).parse(req.body)
    res.json(await drafts.save(currentUser(res).id, req.params.slug, language, code))
  })
  router.delete('/drafts/:slug/:language', async (req, res) => {
    const language = z.enum(LANGUAGES).parse(req.params.language)
    await drafts.remove(currentUser(res).id, req.params.slug, language)
    res.status(204).end()
  })
  router.post('/problems/:slug/run', executions, browserRuns, async (req, res) => {
    const { language, code } = codeBody.parse(req.body)
    await runFor(req, res, (executor) => submissions.run(currentUser(res).id, String(req.params.slug), language, code, language === 'python' ? executor : undefined))
  })
  router.post('/problems/:slug/submissions', executions, browserRuns, async (req, res) => {
    const { language, code } = codeBody.parse(req.body)
    await runFor(req, res, (executor) => submissions.submit(currentUser(res).id, String(req.params.slug), language, code, timeZone(req), language === 'python' ? executor : undefined), 201)
  })

  router.get('/submissions', async (req, res) => {
    res.json(await submissions.list(currentUser(res).id, submissionQuery.parse(req.query)))
  })
  router.get('/submissions/:id', async (req, res) => {
    res.json(await submissions.detail(currentUser(res).id, idParam(req.params.id, 'Submission')))
  })

  router.get('/bookmarks', async (_req, res) => {
    res.json(await collections.bookmarks(currentUser(res).id))
  })
  router.put('/bookmarks/:slug', async (req, res) => {
    await collections.setBookmark(currentUser(res).id, req.params.slug, true)
    res.status(204).end()
  })
  router.delete('/bookmarks/:slug', async (req, res) => {
    await collections.setBookmark(currentUser(res).id, req.params.slug, false)
    res.status(204).end()
  })

  router.get('/lists', async (req, res) => {
    const { problem } = z.object({ problem: z.string().max(100).optional() }).parse(req.query)
    res.json(await collections.lists(currentUser(res).id, problem))
  })
  router.post('/lists', async (req, res) => {
    const { problem, ...input } = createListBody.parse(req.body)
    res.status(201).json(await collections.create(currentUser(res).id, input, problem))
  })
  router.get('/lists/:id', async (req, res) => {
    res.json(await collections.list(currentUser(res).id, idParam(req.params.id, 'List')))
  })
  router.patch('/lists/:id', async (req, res) => {
    await collections.update(currentUser(res).id, idParam(req.params.id, 'List'), listBody.parse(req.body))
    res.status(204).end()
  })
  router.delete('/lists/:id', async (req, res) => {
    await collections.remove(currentUser(res).id, idParam(req.params.id, 'List'))
    res.status(204).end()
  })
  router.put('/lists/:id/problems/:slug', async (req, res) => {
    await collections.setInList(currentUser(res).id, idParam(req.params.id, 'List'), req.params.slug, true)
    res.status(204).end()
  })
  router.delete('/lists/:id/problems/:slug', async (req, res) => {
    await collections.setInList(currentUser(res).id, idParam(req.params.id, 'List'), req.params.slug, false)
    res.status(204).end()
  })

  return router
}
