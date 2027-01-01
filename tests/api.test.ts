/**
 * Drives the real HTTP API against a real database. Uses in-memory Postgres, or
 * TEST_DATABASE_URL when set (which must point at an empty, disposable database).
 * Only the sandbox and mailer are replaced.
 */
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../server/app.ts'
import { connectEmbedded, connectPostgres, type Db } from '../server/db/client.ts'
import { migrate } from '../server/db/migrate.ts'
import { syncCurriculum } from '../server/db/sync-curriculum.ts'
import { syncProblems } from '../server/db/sync-problems.ts'
import { type ExecutionRequest, type ExecutionResult, ExecutionUnavailableError } from '../server/execution/types.ts'
import type { Mail } from '../server/lib/mailer.ts'
import { casesOf, PROBLEMS } from '../server/problems/index.ts'
import { python, runLocally } from './local-python.ts'
import type { Achievement, AdminLessons, AdminOverview, BrowserProgram, AdminUser, User, CheckAnswerResult, CurriculumData, DashboardData, ExerciseSubmitResult, LessonDetail, InterviewDetail, InterviewSummary, ListDetail, ListSummary, Page, ProblemDetail, ProblemSummary, PublicProfile, RunResult, StatisticsData, StudyPlanDetail, StudyPlanSummary, SubmissionDetail, SubmissionSummary, SubmitResult, TopicDetail, TopicSummary } from '../shared/types.ts'

const ADMIN_SECRET = 'test-secret-0123456789'
let db: Db
let server: Server
let base: string
const mails: Mail[] = []

/** Stands in for the sandbox: the submitted "code" says how to behave. */
async function fakeExecute(r: ExecutionRequest): Promise<ExecutionResult> {
  // Lesson exercises: the programs come from these tests, so they can run on this machine.
  if (r.source.includes('base64.b64decode')) return runLocally(r)
  const marker = /@@[0-9a-f]{18}/.exec(r.source)![0]
  const total = Number(r.stdin.split(' ')[0])
  const base = { stderr: '', runtimeMs: 42, memoryKb: 9000.6 }
  if (r.source.includes('DOWN')) throw new ExecutionUnavailableError('offline')
  if (r.source.includes('SLOW')) await new Promise((resolve) => setTimeout(resolve, 300))
  if (r.source.includes('NO_COMPILE')) return { ...base, outcome: 'compile_error', stdout: '', stderr: 'bad syntax' }
  const answers = casesOf(PROBLEMS.find((p) => p.slug === 'valid-anagram')!).map((c) => c.expected)
  const wrongAt = r.source.includes('WRONG') ? 1 : -1
  const lines = Array.from({ length: total }, (_, i) => `${marker} 10 ${i === wrongAt ? '"nope\\u0000"' : answers[i]}`)
  return { ...base, outcome: 'ok', stdout: lines.join('\n') + '\n' }
}

beforeAll(async () => {
  const url = process.env.TEST_DATABASE_URL
  db = url ? connectPostgres(url) : await connectEmbedded()
  await migrate(db)
  await syncProblems(db)
  await syncCurriculum(db)
  const app = createApp({ db, executor: { name: 'fake', execute: fakeExecute }, sendMail: async (m) => void mails.push(m), adminSecret: ADMIN_SECRET })
  server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`
})
afterAll(async () => {
  server?.close()
  await db?.close()
})

class Client {
  cookie = ''
  async send<T>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', Cookie: this.cookie, 'X-Timezone': 'America/New_York', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const set = res.headers.getSetCookie()[0]
    if (set) this.cookie = set.split(';')[0]!
    const text = await res.text()
    return { status: res.status, body: (text ? JSON.parse(text) : null) as T, setCookie: set }
  }
  get = <T>(path: string) => this.send<T>('GET', path)
  post = <T>(path: string, body: unknown, headers?: Record<string, string>) => this.send<T>('POST', path, body, headers)
}

type ErrorBody = { error: { code: string; message: string; fields?: Record<string, string> } }
let counter = 0
async function newUser() {
  const client = new Client()
  const username = `user_${++counter}`
  const email = `${username}@example.com`
  const res = await client.post('/auth/signup', { username, email, password: 'correct horse' })
  expect(res.status).toBe(201)
  return { client, username, email }
}
const submit = async (c: Client, code: string) => {
  const res = await c.post<SubmitResult>('/problems/valid-anagram/submissions', { language: 'python', code })
  return { status: res.status, body: res.body.submission, earned: res.body.earned?.map((a) => a.id) }
}

describe('accounts', () => {
  it('signs up, stays logged in, logs out and logs back in', async () => {
    const { client, username, email } = await newUser()
    expect((await client.get<{ user: { username: string } }>('/auth/me')).body.user.username).toBe(username)
    const old = client.cookie
    await client.post('/auth/logout', {})
    client.cookie = old
    expect((await client.get<{ user: null }>('/auth/me')).body.user).toBeNull()
    expect((await client.get('/dashboard')).status).toBe(401)

    const login = await client.post('/auth/login', { email: email.toUpperCase(), password: 'correct horse' })
    expect(login.status).toBe(200)
    expect(login.setCookie).toMatch(/HttpOnly/i)
    expect(login.setCookie).toMatch(/SameSite=Lax/i)
  })

  it('logs in with a username too', async () => {
    const { username } = await newUser()
    const login = (name: string, password = 'correct horse') => new Client().post<{ user: User }>('/auth/login', { email: name, password })
    expect((await login(` ${username.toUpperCase()} `)).body.user.username).toBe(username)
    expect((await login(username, 'wrong horse')).status).toBe(401)
  })

  it('never stores or returns the password', async () => {
    const { client, email } = await newUser()
    const [row] = await db.query<{ password_hash: string }>('select password_hash from users where email = $1', [email])
    expect(row!.password_hash).toMatch(/^scrypt\$/)
    expect(JSON.stringify((await client.get('/auth/me')).body)).not.toMatch(/scrypt|password/)
  })

  it('explains what is wrong with a sign-up', async () => {
    const { username, email } = await newUser()
    const c = new Client()
    const invalid = await c.post<ErrorBody>('/auth/signup', { username: 'a b', email: 'nope', password: 'short' })
    expect(invalid.status).toBe(400)
    expect(Object.keys(invalid.body.error.fields!).sort()).toEqual(['email', 'password', 'username'])
    const taken = await c.post<ErrorBody>('/auth/signup', { username: username.toUpperCase(), email, password: 'long enough' })
    expect(taken.status).toBe(409)
    expect(Object.keys(taken.body.error.fields!).sort()).toEqual(['email', 'username'])
  })

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const { email } = await newUser()
    const c = new Client()
    const a = await c.post('/auth/login', { email, password: 'wrong' })
    const b = await c.post('/auth/login', { email: 'nobody@example.com', password: 'wrong' })
    expect([a.status, b.status]).toEqual([401, 401])
    expect(a.body).toEqual(b.body)
  })

  it('resets a password once and signs out other sessions', async () => {
    const { client, email } = await newUser()
    const c = new Client()
    expect((await c.post('/auth/forgot-password', { email: 'nobody@example.com' })).status).toBe(202)
    expect((await c.post('/auth/forgot-password', { email })).status).toBe(202)
    await expect.poll(() => mails.filter((m) => m.to === email).length).toBe(1)
    expect(mails.some((m) => m.to === 'nobody@example.com')).toBe(false)
    const token = /token=(\S+)/.exec(mails.find((m) => m.to === email)!.text)![1]
    expect((await c.post('/auth/reset-password', { token, password: 'brand new pass' })).status).toBe(200)
    expect((await c.post('/auth/reset-password', { token, password: 'another pass' })).status).toBe(400)
    expect((await client.get('/dashboard')).status).toBe(401)
    expect((await c.post('/auth/login', { email, password: 'correct horse' })).status).toBe(401)
    expect((await c.post('/auth/login', { email, password: 'brand new pass' })).status).toBe(200)
  })

  it('updates the profile and password', async () => {
    const { client, email } = await newUser()
    const res = await client.send<{ user: { displayName: string } }>('PATCH', '/auth/profile', { displayName: 'Ada', bio: 'Hi' })
    expect(res.body.user).toMatchObject({ displayName: 'Ada', bio: 'Hi' })
    expect((await client.post('/auth/change-password', { currentPassword: 'nope', newPassword: 'next password' })).status).toBe(400)
    expect((await client.post('/auth/change-password', { currentPassword: 'correct horse', newPassword: 'next password' })).status).toBe(200)
    expect((await client.get('/dashboard')).status).toBe(200)
    expect((await new Client().post('/auth/login', { email, password: 'next password' })).status).toBe(200)
  })

  it('refuses requests from other sites', async () => {
    const res = await new Client().post<ErrorBody>('/auth/logout', {}, { Origin: 'https://evil.example' })
    expect(res.status).toBe(403)
  })
})

describe('problem library', () => {
  it('searches, filters, sorts and paginates', async () => {
    const { client } = await newUser()
    const list = async (query: string) => (await client.get<Page<ProblemSummary>>(`/problems?${query}`)).body
    expect((await list('')).total).toBe(PROBLEMS.length)
    expect((await list('pageSize=10&page=2')).items[0]!.number).toBe(11)
    expect((await list('search=TWO%20sum')).items.map((p) => p.slug)).toEqual(['two-sum', 'two-sum-ii'])
    expect((await list('search=3')).items.map((p) => p.number)).toContain(3)
    expect((await list('search=%25')).total).toBe(0)
    expect((await list('difficulty=Hard')).items.every((p) => p.difficulty === 'Hard')).toBe(true)
    expect((await list('topic=graphs')).items.map((p) => p.slug)).toEqual(['number-of-islands', 'course-schedule'])
    expect((await list('sort=title')).items[0]!.title).toBe('3Sum')
    expect((await list('sort=difficulty&order=desc')).items[0]!.difficulty).toBe('Hard')
    expect((await list('status=solved')).total).toBe(0)
    expect((await client.get('/problems?difficulty=Impossible')).status).toBe(400)
  })

  it('shows samples but never hidden cases', async () => {
    const { client } = await newUser()
    const { body } = await client.get<ProblemDetail>('/problems/two-sum')
    expect(body.sampleCases).toHaveLength(3)
    expect(body.totalCases).toBeGreaterThan(3)
    expect(Object.keys(body.starterCode).sort()).toEqual(['cpp', 'java', 'javascript', 'python'])
    expect(JSON.stringify(body)).not.toContain('200001')
    expect((await client.get('/problems/nope')).status).toBe(404)
  })
})

describe('running and submitting', () => {
  it('runs samples without recording anything', async () => {
    const { client } = await newUser()
    const run = await client.post<RunResult>('/problems/valid-anagram/run', { language: 'python', code: 'ok' })
    expect(run.body).toMatchObject({ verdict: 'Accepted', passed: 2, total: 2 })
    expect((await client.get<Page<SubmissionSummary>>('/submissions')).body.total).toBe(0)
  })

  it('records attempts, progress, statistics and activity', async () => {
    const { client } = await newUser()
    const wrong = await submit(client, 'WRONG')
    expect(wrong.status).toBe(201)
    expect(wrong.body).toMatchObject({ verdict: 'Wrong Answer', passed: 7, total: 8, memoryKb: 9001 })
    expect(wrong.body.failedCase).toMatchObject({ index: 1, status: 'failed' })
    expect((await client.get<ProblemDetail>('/problems/valid-anagram')).body.status).toBe('attempted')

    expect((await submit(client, 'NO_COMPILE')).body).toMatchObject({ verdict: 'Compilation Error', errorMessage: 'bad syntax', failedCase: null })
    expect((await submit(client, 'ok')).body.verdict).toBe('Accepted')
    // A later failure must not undo a solve, and a second solve must not count twice.
    await submit(client, 'WRONG')
    await submit(client, 'ok')

    const { body: dash } = await client.get<DashboardData>('/dashboard')
    expect(dash.stats).toMatchObject({ solved: 1, submissions: 5, accepted: 2, acceptanceRate: 40, currentStreak: 1, longestStreak: 1, activeToday: true })
    expect(dash.stats.breakdown.map((b) => b.solved)).toEqual([1, 0, 0])
    expect(dash.activity.map((a) => a.type)).toEqual(['achievement', 'problem_solved', 'account_created'])
    expect(dash.recommended).toHaveLength(4)
    expect(dash.recommended.map((p) => p.slug)).not.toContain('valid-anagram')

    const { body: stats } = await client.get<StatisticsData>('/statistics')
    expect(stats.days.length).toBeGreaterThanOrEqual(365)
    expect(new Date(`${stats.days[0]!.date}T00:00:00Z`).getUTCDay()).toBe(0)
    expect(stats.days.at(-1)).toMatchObject({ solved: 1, submissions: 5 })
    expect(stats.solving).toEqual({ firstTry: 0, averageSubmissions: 3 })
    expect(stats.verdicts.find((v) => v.verdict === 'Wrong Answer')!.count).toBe(2)

    const list = await client.get<Page<SubmissionSummary>>('/submissions?verdict=Accepted')
    expect(list.body.total).toBe(2)
    const problem = (await client.get<Page<ProblemSummary>>('/problems?status=solved')).body.items[0]!
    expect(problem.slug).toBe('valid-anagram')
    expect(problem.acceptanceRate).toBeGreaterThan(0)
  })

  it('keeps submissions private', async () => {
    const [a, b] = [await newUser(), await newUser()]
    const { id } = (await submit(a.client, 'ok')).body
    expect((await a.client.get<SubmissionDetail>(`/submissions/${id}`)).body.code).toBe('ok')
    expect((await b.client.get(`/submissions/${id}`)).status).toBe(404)
    expect((await a.client.get('/submissions/not-a-uuid')).status).toBe(404)
  })

  it('records nothing when the sandbox is down', async () => {
    const { client } = await newUser()
    const res = await client.post<ErrorBody>('/problems/valid-anagram/submissions', { language: 'python', code: 'DOWN' })
    expect(res.status).toBe(503)
    expect(res.body.error.code).toBe('execution_unavailable')
    expect((await client.get<Page<SubmissionSummary>>('/submissions')).body.total).toBe(0)
  })

  it('allows one execution at a time and validates input', async () => {
    const { client } = await newUser()
    const [first, second] = await Promise.all([submit(client, 'SLOW'), new Promise((r) => setTimeout(r, 100)).then(() => submit(client, 'ok'))])
    expect([first.status, second.status]).toEqual([201, 429])
    expect((await submit(client, '   ')).status).toBe(400)
    expect((await client.post('/problems/valid-anagram/run', { language: 'ruby', code: 'x' })).status).toBe(400)
  })
})

describe('running in the browser', () => {
  const path = '/problems/valid-anagram/submissions'
  const answers = (program: BrowserProgram) => casesOf(PROBLEMS.find((p) => p.slug === 'valid-anagram')!).map((c) => `${program.marker} 10 ${JSON.stringify(c.expected)}`).join('\n')

  it('hands out the program first, and stores nothing until the output comes back', async () => {
    const { client } = await newUser()
    const attempt = { language: 'python', code: 'DOWN' } // would fail on the server
    const { program } = (await client.post<{ program: BrowserProgram }>(path, { ...attempt, browser: 'prepare' })).body
    expect(program.source).toContain('DOWN')
    expect((await client.get<Page<SubmissionSummary>>('/submissions')).body.total).toBe(0)

    const browser = { marker: program.marker, outcome: 'ok', stdout: answers(program), stderr: '', runtimeMs: 12 }
    const done = await client.post<SubmitResult>(path, { ...attempt, browser })
    expect(done.status).toBe(201)
    expect(done.body.submission).toMatchObject({ verdict: 'Accepted', runtimeMs: 12, memoryKb: null })
    expect(done.body.earned.map((a) => a.id)).toEqual(['first-solve'])
  })

  it('still checks the answers, and refuses malformed results', async () => {
    const { client } = await newUser()
    const attempt = { language: 'python', code: 'x' }
    const marker = `@@${'0'.repeat(18)}`
    const send = (browser: unknown, language = 'python') => client.post<SubmitResult>(path, { ...attempt, language, browser })
    expect((await send({ marker, outcome: 'ok', stdout: `${marker} 1 "no"`, stderr: '', runtimeMs: 1 })).body.submission.verdict).toBe('Wrong Answer')
    expect((await send({ marker, outcome: 'ok', stdout: '', stderr: '', runtimeMs: 1 })).body.submission.verdict).toBe('Runtime Error')
    expect((await send({ marker: 'x', outcome: 'ok', stdout: '', stderr: '', runtimeMs: 1 })).status).toBe(400)
    expect((await send({ marker, outcome: 'Accepted', stdout: '', stderr: '', runtimeMs: 1 })).status).toBe(400)
    // Other languages always use the sandbox, whatever the request says.
    expect((await send({ marker, outcome: 'ok', stdout: '', stderr: '', runtimeMs: 1 }, 'java')).body.submission.verdict).toBe('Accepted')
  })

  it('works for visitors', async () => {
    const { body } = await new Client().post<{ program: BrowserProgram }>('/try/lesson/playground', { code: 'print(1)', input: '', browser: 'prepare' })
    expect(body.program.timeLimitSec).toBeGreaterThan(5)
  })
})

describe('learning', () => {
  it('shows topics and study plans with the user’s own progress', async () => {
    const { client } = await newUser()
    await submit(client, 'ok')
    const topics = (await client.get<TopicSummary[]>('/topics')).body
    expect(topics.find((t) => t.slug === 'strings')).toMatchObject({ solved: 1, name: 'Strings' })
    expect(topics.every((t) => t.summary && t.total > 0)).toBe(true)

    const topic = (await client.get<TopicDetail>('/topics/strings')).body
    expect(topic.problems).toHaveLength(topics.find((t) => t.slug === 'strings')!.total)
    expect(topic.breakdown[0]).toMatchObject({ difficulty: 'Easy', solved: 1 })
    expect(JSON.stringify(topic)).not.toContain('assert')
    expect((await client.get('/topics/nope')).status).toBe(404)
    expect((await client.get('/topics/constructor')).status).toBe(404)

    const plans = (await client.get<StudyPlanSummary[]>('/study-plans')).body
    expect(plans[0]).toMatchObject({ slug: 'first-steps', solved: 1, next: { slug: 'fizz-buzz' } })
    const plan = (await client.get<StudyPlanDetail>('/study-plans/first-steps')).body
    expect(plan.stages[0]!.problems.map((p) => p.status)).toEqual(['todo', 'todo', 'solved', 'todo'])
    expect((await client.get('/study-plans/nope')).status).toBe(404)
  })
})

describe('bookmarks and lists', () => {
  it('saves and removes bookmarks', async () => {
    const { client } = await newUser()
    expect((await client.send('PUT', '/bookmarks/two-sum')).status).toBe(204)
    expect((await client.send('PUT', '/bookmarks/two-sum')).status).toBe(204)
    await client.send('PUT', '/bookmarks/3sum')
    expect((await client.get<ProblemSummary[]>('/bookmarks')).body.map((p) => p.slug)).toEqual(['3sum', 'two-sum'])
    expect((await client.get<ProblemDetail>('/problems/two-sum')).body.bookmarked).toBe(true)
    await client.send('DELETE', '/bookmarks/two-sum')
    expect((await client.get<ProblemDetail>('/problems/two-sum')).body.bookmarked).toBe(false)
    expect((await client.send('PUT', '/bookmarks/nope')).status).toBe(404)
    const other = await newUser()
    expect((await other.client.get<ProblemSummary[]>('/bookmarks')).body).toEqual([])
  })

  it('creates, edits, fills and deletes lists', async () => {
    const { client } = await newUser()
    const { id } = (await client.post<{ id: string }>('/lists', { name: 'Week 1', problem: 'valid-anagram' })).body
    await client.send('PUT', `/lists/${id}/problems/two-sum`)
    await client.send('PUT', `/lists/${id}/problems/two-sum`)
    await submit(client, 'ok')
    expect((await client.get<ListSummary[]>('/lists?problem=two-sum')).body).toMatchObject([{ name: 'Week 1', total: 2, solved: 1, containsProblem: true }])
    expect((await client.get<ListSummary[]>('/lists?problem=3sum')).body[0]!.containsProblem).toBe(false)
    expect((await client.get<ListDetail>(`/lists/${id}`)).body.problems.map((p) => p.slug)).toEqual(['valid-anagram', 'two-sum'])

    const duplicate = await client.post<ErrorBody>('/lists', { name: 'week 1' })
    expect(duplicate.status).toBe(409)
    expect(duplicate.body.error.fields!.name).toBeTruthy()
    expect((await client.post('/lists', { name: '  ' })).status).toBe(400)
    // A failed create must not leave an empty list behind.
    expect((await client.post('/lists', { name: 'Broken', problem: 'nope' })).status).toBe(404)
    expect((await client.get<ListSummary[]>('/lists')).body).toHaveLength(1)

    expect((await client.send('PATCH', `/lists/${id}`, { name: 'Week one', description: 'Basics' })).status).toBe(204)
    await client.send('DELETE', `/lists/${id}/problems/valid-anagram`)
    expect((await client.get<ListDetail>(`/lists/${id}`)).body).toMatchObject({ name: 'Week one', description: 'Basics', problems: [{ slug: 'two-sum' }] })
    expect((await client.send('DELETE', `/lists/${id}`)).status).toBe(204)
    expect((await client.get(`/lists/${id}`)).status).toBe(404)
  })

  it('never exposes or changes someone else’s list', async () => {
    const [a, b] = [await newUser(), await newUser()]
    const { id } = (await a.client.post<{ id: string }>('/lists', { name: 'Private' })).body
    const attempts = [
      b.client.get(`/lists/${id}`),
      b.client.send('PATCH', `/lists/${id}`, { name: 'Mine now' }),
      b.client.send('DELETE', `/lists/${id}`),
      b.client.send('PUT', `/lists/${id}/problems/two-sum`),
      b.client.send('DELETE', `/lists/${id}/problems/two-sum`),
    ]
    expect((await Promise.all(attempts)).map((r) => r.status)).toEqual([404, 404, 404, 404, 404])
    expect((await a.client.get<ListDetail>(`/lists/${id}`)).body).toMatchObject({ name: 'Private', problems: [] })
    expect((await a.client.get('/lists/not-a-uuid')).status).toBe(404)
  })
})

describe('achievements', () => {
  it('are reported once, with the submission that earned them', async () => {
    const { client } = await newUser()
    expect((await submit(client, 'WRONG')).earned).toEqual([])
    expect((await submit(client, 'ok')).earned).toEqual(['first-solve'])
    expect((await submit(client, 'ok')).earned).toEqual([])
    const all = (await client.get<Achievement[]>('/achievements')).body
    expect(all.find((a) => a.id === 'first-solve')!.earnedAt).toBeTruthy()
    expect(all.find((a) => a.id === 'ten-solved')).toMatchObject({ progress: 1, earnedAt: null })
  })
})

describe('public profiles', () => {
  it('show progress to anyone, but nothing private', async () => {
    const { client, username, email } = await newUser()
    await client.send('PATCH', '/auth/profile', { displayName: 'Ada', bio: 'Hi' })
    const { id } = (await submit(client, 'ok')).body
    const res = await new Client().get<PublicProfile>(`/users/${username.toUpperCase()}`)
    expect(res.body).toMatchObject({ username, displayName: 'Ada', bio: 'Hi', isOwner: false, stats: { solved: 1, currentStreak: 1 } })
    expect(res.body.recentSolves.map((s) => s.slug)).toEqual(['valid-anagram'])
    expect(res.body.achievements.map((a) => a.id)).toEqual(['first-solve'])
    expect(res.body.days.at(-1)).toMatchObject({ submissions: 1 })
    const [user] = await db.query<{ id: string }>('select id from users where email = $1', [email])
    const text = JSON.stringify(res.body)
    for (const secret of [email, user!.id, id, 'time_zone', 'scrypt']) expect(text).not.toContain(secret)
  })

  it('can be hidden from everyone but the owner', async () => {
    const { client, username } = await newUser()
    const hidden = await client.send<{ user: { profilePublic: boolean } }>('PATCH', '/auth/profile', { displayName: 'A', bio: '', profilePublic: false })
    expect(hidden.body.user.profilePublic).toBe(false)
    const [stranger, missing] = [await new Client().get<ErrorBody>(`/users/${username}`), await new Client().get<ErrorBody>('/users/nobody_here')]
    expect(stranger).toMatchObject({ status: 404 })
    expect(stranger.body).toEqual(missing.body)
    expect((await (await newUser()).client.get(`/users/${username}`)).status).toBe(404)
    expect((await client.get<PublicProfile>(`/users/${username}`)).body).toMatchObject({ isOwner: true, isPublic: false })
    // Saving the form without the setting must not publish the profile again.
    await client.send('PATCH', '/auth/profile', { displayName: 'B', bio: '' })
    expect((await new Client().get(`/users/${username}`)).status).toBe(404)
  })
})

describe('mock interviews', () => {
  const active = async (c: Client) => (await c.get<{ interview: InterviewDetail | null }>('/interviews/active')).body.interview
  /** Swaps the random problems for the one the fake sandbox can answer. */
  const useAnagram = async (id: string) => {
    // Two statements: in one, the insert would clash if the interview had already picked this problem.
    await db.query('delete from interview_problems where interview_id = $1', [id])
    await db.query(`insert into interview_problems (interview_id, problem_id, position) select $1, id, 9 from problems where slug = 'valid-anagram'`, [id])
  }
  const start = async (c: Client, format = 'warm-up') => (await c.post<{ id: string }>('/interviews', { format })).body.id

  it('picks matching problems and allows one at a time', async () => {
    const { client } = await newUser()
    expect(await active(client)).toBeNull()
    const id = await start(client, 'phone-screen')
    const interview = (await client.get<InterviewDetail>(`/interviews/${id}`)).body
    expect(interview.problems.map((p) => p.difficulty)).toEqual(['Easy', 'Medium'])
    expect(interview.remainingMs).toBeGreaterThan(44 * 60_000)
    expect(interview.remainingMs).toBeLessThanOrEqual(45 * 60_000)
    expect((await client.post('/interviews', { format: 'warm-up' })).status).toBe(409)
    expect((await client.post('/interviews', { format: 'nope' })).status).toBe(404)
    expect((await active(client))!.id).toBe(id)
    expect((await client.post(`/interviews/${id}/finish`, {})).status).toBe(204)
    expect(await active(client)).toBeNull()
    expect((await client.get<{ items: InterviewSummary[] }>('/interviews')).body.items).toMatchObject([{ id, solved: 0, total: 2, finished: true, remainingMs: 0 }])
  })

  it('scores only what was submitted during the interview', async () => {
    const { client } = await newUser()
    await submit(client, 'ok')
    const id = await start(client)
    await useAnagram(id)
    const result = async () => (await client.get<InterviewDetail>(`/interviews/${id}`)).body.problems[0]
    expect(await result()).toMatchObject({ attempts: 0, solvedAfterMs: null })
    await submit(client, 'WRONG')
    expect((await submit(client, 'ok')).earned).toEqual(['interview-passed'])
    const scored = await result()
    expect(scored).toMatchObject({ attempts: 2 })
    expect(scored!.solvedAfterMs).toBeGreaterThanOrEqual(0)
    await client.post(`/interviews/${id}/finish`, {})
    await submit(client, 'ok')
    expect(await result()).toEqual(scored)
  })

  it('ends by itself when time runs out', async () => {
    const { client } = await newUser()
    const id = await start(client)
    await useAnagram(id)
    await db.query(`update interviews set started_at = now() - interval '31 minutes' where id = $1`, [id])
    expect((await submit(client, 'ok')).earned).toEqual(['first-solve'])
    expect(await active(client)).toMatchObject({ id, remainingMs: 0, finished: false, problems: [{ solvedAfterMs: null }] })
    // It no longer blocks a new one.
    expect((await client.post('/interviews', { format: 'warm-up' })).status).toBe(201)
  })

  it('stay private', async () => {
    const [a, b] = [await newUser(), await newUser()]
    const id = await start(a.client)
    expect((await b.client.get(`/interviews/${id}`)).status).toBe(404)
    expect((await b.client.post(`/interviews/${id}/finish`, {})).status).toBe(404)
    expect((await active(a.client))!.finished).toBe(false)
    expect((await new Client().get('/interviews')).status).toBe(401)
  })
})

describe('admin', () => {
  it('is closed to visitors and ordinary accounts, and opens with the secret', async () => {
    const { client, username, email } = await newUser()
    for (const path of ['/admin/overview', '/admin/users']) {
      expect((await new Client().get(path)).status).toBe(401)
      expect((await client.get(path)).status).toBe(403)
    }
    expect((await new Client().post('/admin/claim', { code: ADMIN_SECRET })).status).toBe(401)
    expect((await client.post<ErrorBody>('/admin/claim', { code: 'wrong' })).body.error.fields).toHaveProperty('code')
    // Saying so in a profile update changes nothing.
    await client.send('PATCH', '/auth/profile', { displayName: 'A', bio: '', isAdmin: true, is_admin: true })
    expect((await client.get('/admin/users')).status).toBe(403)

    expect((await client.post<{ user: User }>('/admin/claim', { code: ADMIN_SECRET })).body.user.isAdmin).toBe(true)
    expect((await client.get<{ user: User }>('/auth/me')).body.user.isAdmin).toBe(true)

    const other = await newUser()
    await submit(other.client, 'ok')
    const overview = (await client.get<AdminOverview>('/admin/overview')).body
    const list = (await client.get<Page<AdminUser>>('/admin/users?pageSize=1')).body
    expect(list.total).toBe(overview.users)
    expect(list.items[0]).toMatchObject({ username: other.username, email: other.email, isAdmin: false, problemsSolved: 1, submissions: 1, lessonsCompleted: 0 })
    expect(JSON.stringify(list)).not.toMatch(/scrypt|password/)

    const found = (await client.get<Page<AdminUser>>(`/admin/users?sort=active&search=${encodeURIComponent(email.toUpperCase())}`)).body
    expect(found.items.map((u) => u.username)).toEqual([username])
    // Wildcards are searched for literally.
    expect((await client.get<Page<AdminUser>>('/admin/users?search=%25')).body.total).toBe(0)

    await db.query('update users set is_admin = false where username = $1', [username])
    expect((await client.get('/admin/users')).status).toBe(403)
  })
})

describe('help from an admin', () => {
  it('shows who asked for a new password, and makes a link that works once', async () => {
    const admin = await newUser()
    await admin.client.post('/admin/claim', { code: ADMIN_SECRET })
    const lost = await newUser()
    await new Client().post('/auth/forgot-password', { email: lost.email })
    const find = async () => (await admin.client.get<Page<AdminUser>>(`/admin/users?search=${lost.username}`)).body.items.find((u) => u.username === lost.username)!
    await expect.poll(async () => (await find()).resetRequestedAt).not.toBeNull()
    const { id } = await find()

    expect((await lost.client.post(`/admin/users/${id}/reset-link`, {})).status).toBe(403)
    expect((await admin.client.post('/admin/users/nope/reset-link', {})).status).toBe(404)
    const link = await admin.client.post<{ url: string }>(`/admin/users/${id}/reset-link`, {})
    expect(link.status).toBe(201)
    const token = new URL(link.body.url).searchParams.get('token')
    expect((await new Client().post('/auth/reset-password', { token, password: 'from the admin' })).status).toBe(200)
    expect((await new Client().post('/auth/reset-password', { token, password: 'second time' })).status).toBe(400)
    expect((await new Client().post('/auth/login', { email: lost.username, password: 'from the admin' })).status).toBe(200)
    expect((await find()).resetRequestedAt).toBeNull()
  })

  it('shows where people stop', async () => {
    const admin = await newUser()
    await admin.client.post('/admin/claim', { code: ADMIN_SECRET })
    const { client, username } = await newUser()
    expect((await client.get('/admin/lessons')).status).toBe(403)
    await client.get('/lessons/what-is-programming')
    const first = async () => (await admin.client.get<AdminLessons>('/admin/lessons')).body.lessons[0]!
    const before = await first()
    expect(before.started).toBeGreaterThan(0)
    await db.query(`update users set created_at = now() - interval '9 days' where username = $1`, [username])
    for (const [table, column] of [['sessions', 'created_at'], ['lesson_progress', 'started_at']]) {
      await db.query(`update ${table} set ${column} = now() - interval '9 days' where user_id = (select id from users where username = $1)`, [username])
    }
    const after = await first()
    expect(after.stopped).toBe(before.stopped + 1)
    expect(after.here).toBe(before.here)
  })
})

describe('short menus', () => {
  it('end after the basics, after solving problems, or when asked', async () => {
    const { client } = await newUser()
    const learning = async () => (await client.get<DashboardData>('/dashboard')).body.learning
    expect(await learning()).toMatchObject({ settledIn: false, foundations: { completed: 0 } })
    expect((await client.send<{ user: User }>('PATCH', '/auth/preferences', { showEverything: true })).body.user.showEverything).toBe(true)
    expect((await client.get<{ user: User }>('/auth/me')).body.user.showEverything).toBe(true)
    await db.query(`insert into user_progress (user_id, problem_id, status, attempts, solved_at)
      select u.id, p.id, 'solved', 1, now() from problems p, users u where p.number <= 3 and u.id = (select user_id from sessions order by created_at desc limit 1)`)
    expect((await learning()).settledIn).toBe(true)
  })

  it('the dashboard covers the last seven days', async () => {
    const { client } = await newUser()
    await submit(client, 'ok')
    const { week } = (await client.get<DashboardData>('/dashboard')).body
    expect(week).toHaveLength(7)
    expect(week.at(-1)).toMatchObject({ minutes: 0, finished: 1 })
    expect(week[0]!.date < week[6]!.date).toBe(true)
  })
})

describe.skipIf(!python)('lessons', () => {
  const FIRST = 'what-is-programming'
  const GOOD = 'print("Hello, Bytepath!")\nprint("I am learning to code.")'
  const lesson = (c: Client, slug = FIRST) => c.get<LessonDetail>(`/lessons/${slug}`)
  const checksOf = (l: LessonDetail) => l.sections.flatMap((x) => (x.kind === 'check' ? [x.check] : []))
  /** Reads the right answer from a first, wrong attempt, as a learner would. */
  async function answerAll(c: Client, slug = FIRST) {
    for (const check of checksOf((await lesson(c, slug)).body)) {
      const first = (await c.post<CheckAnswerResult>(`/lessons/${slug}/checks/${check.id}`, { answer: 0 })).body
      if (!first.result.correct) await c.post(`/lessons/${slug}/checks/${check.id}`, { answer: first.result.answer })
    }
  }

  it('opens one lesson at a time, starting with the first', async () => {
    const { client } = await newUser()
    const { body } = await client.get<CurriculumData>('/curriculum')
    expect(body.levels).toHaveLength(6)
    const lessons = body.levels[0]!.modules[0]!.lessons
    expect(lessons.map((l) => l.status)).toEqual(['available', 'locked', 'locked'])
    expect(body.levels[1]!.modules[0]!.lessons.every((l) => l.status === 'locked')).toBe(true)
    expect(body.levels[2]!.modules[0]!.lessons).toEqual([])
    expect(body.learning).toMatchObject({ completed: 0, next: { slug: FIRST, moduleCompleted: 0, progress: { checksCorrect: 0, checksTotal: 3, exerciseSolved: false } } })

    const locked = (await lesson(client, 'languages-and-syntax')).body
    expect(locked.locked).toEqual({ slug: FIRST, title: 'What is programming?' })
    expect(locked.sections).toEqual([])
    expect(locked.exercise).toBeNull()
    expect((await client.post('/lessons/languages-and-syntax/checks/which-error', { answer: 2 })).status).toBe(403)
    expect((await client.post('/lessons/languages-and-syntax/exercise/run', { code: 'print(1)' })).status).toBe(403)
    expect((await lesson(client, 'nope')).status).toBe(404)
  })

  it('keeps answers and the model solution back until they are earned', async () => {
    const { client } = await newUser()
    const text = JSON.stringify((await lesson(client)).body)
    expect(text).not.toContain('Lines run in the order they are written')
    expect(text).not.toContain('I am learning to code.")')
    expect(text).not.toMatch(/"answer"/)
  })

  it('explains every answer, right or wrong, and remembers it', async () => {
    const { client } = await newUser()
    const wrong = (await client.post<CheckAnswerResult>(`/lessons/${FIRST}/checks/order`, { answer: 0 })).body
    expect(wrong.result).toMatchObject({ chosen: 0, correct: false, answer: 1 })
    expect(wrong.result.explanation).toMatch(/order/)
    expect(wrong.progress.checksCorrect).toBe(0)
    const right = (await client.post<CheckAnswerResult>(`/lessons/${FIRST}/checks/order`, { answer: 1 })).body
    expect(right.progress.checksCorrect).toBe(1)
    const section = (await lesson(client)).body.sections.find((x) => x.kind === 'check' && x.check.id === 'order')
    expect(section).toMatchObject({ result: { chosen: 1, correct: true } })
    expect((await client.post(`/lessons/${FIRST}/checks/order`, { answer: 9 })).status).toBe(400)
    expect((await client.post(`/lessons/${FIRST}/checks/nope`, { answer: 0 })).status).toBe(404)
  })

  it('opens the first lesson to visitors, without giving away answers or storing anything', async () => {
    const guest = new Client()
    const { status, body } = await guest.get<LessonDetail>('/try/lesson')
    expect(status).toBe(200)
    expect(body).toMatchObject({ slug: FIRST, locked: null, progress: { checksCorrect: 0, exerciseSolved: false }, exercise: { solution: null } })
    expect(JSON.stringify(body)).not.toContain('explanation')

    const count = async () => (await db.query<{ n: number }>('select (select count(*) from check_attempts)::int + (select count(*) from exercise_attempts)::int as n'))[0]!.n
    const before = await count()
    expect((await guest.post('/try/lesson/checks/order', { answer: 1 })).body).toMatchObject({ result: { correct: true, answer: 1 } })
    expect((await guest.post('/try/lesson/checks/nope', { answer: 1 })).status).toBe(404)
    expect((await guest.post('/try/lesson/playground', { code: 'print(input())', input: 'hey' })).body).toEqual({ status: 'ok', output: 'hey', errorMessage: null })
    expect((await guest.post('/try/lesson/exercise/submit', { code: 'print("no")' })).body).toMatchObject({ result: { verdict: 'Wrong Answer' }, solution: null })
    expect((await guest.post('/try/lesson/exercise/submit', { code: GOOD })).body).toMatchObject({ result: { verdict: 'Accepted' }, solution: expect.stringContaining('learning to code') })
    expect(await count()).toBe(before)
    expect((await guest.get(`/lessons/${FIRST}`)).status).toBe(401)
  })

  it('runs lesson examples only in lessons that are open', async () => {
    const { client } = await newUser()
    expect((await client.post(`/lessons/${FIRST}/playground`, { code: 'print(1 + 1)' })).body).toMatchObject({ status: 'ok', output: '2' })
    expect((await client.post('/lessons/languages-and-syntax/playground', { code: 'print(1)' })).status).toBe(403)
    expect((await client.post(`/lessons/${FIRST}/playground`, { code: 'print(1)', input: 'x'.repeat(2001) })).status).toBe(400)
  })

  it('completes a lesson after the checks and the exercise, and opens the next', async () => {
    const { client } = await newUser()
    const run = (await client.post<RunResult>(`/lessons/${FIRST}/exercise/run`, { code: 'print("Hello, Bytepath!")' })).body
    expect(run).toMatchObject({ verdict: 'Wrong Answer', cases: [{ actual: 'Hello, Bytepath!' }] })

    const solved = (await client.post<ExerciseSubmitResult>(`/lessons/${FIRST}/exercise/submit`, { code: GOOD })).body
    expect(solved.result.verdict).toBe('Accepted')
    expect(solved.solution).toContain('learning to code')
    // Not complete yet: the questions are still unanswered.
    expect(solved.progress).toMatchObject({ exerciseSolved: true, completedAt: null })
    expect(solved.earned).toEqual([])

    const checks = checksOf((await lesson(client)).body)
    for (const [i, check] of checks.entries()) {
      const answer = (await client.post<CheckAnswerResult>(`/lessons/${FIRST}/checks/${check.id}`, { answer: 0 })).body.result.answer
      const res = (await client.post<CheckAnswerResult>(`/lessons/${FIRST}/checks/${check.id}`, { answer })).body
      if (i < checks.length - 1) expect(res.progress.completedAt).toBeNull()
      else {
        expect(res.progress.completedAt).toBeTruthy()
        expect(res.earned.map((a) => a.id)).toEqual(['first-lesson'])
      }
    }
    const { body } = await client.get<CurriculumData>('/curriculum')
    expect(body.levels[0]!.modules[0]!.lessons.map((l) => l.status)).toEqual(['completed', 'available', 'locked'])
    expect(body.learning).toMatchObject({ completed: 1, next: { slug: 'languages-and-syntax', moduleCompleted: 1, moduleTotal: 3 } })
    const dash = (await client.get<DashboardData>('/dashboard')).body
    expect(dash.learning.completed).toBe(1)
    expect(dash.activity.find((a) => a.type === 'lesson_completed')!.lesson).toEqual({ slug: FIRST, title: 'What is programming?' })
    // Another user's progress is separate.
    expect((await (await newUser()).client.get<CurriculumData>('/curriculum')).body.learning.completed).toBe(0)
  })

  it('records failed attempts without completing anything', async () => {
    const { client } = await newUser()
    await answerAll(client)
    const res = (await client.post<ExerciseSubmitResult>(`/lessons/${FIRST}/exercise/submit`, { code: 'print("Hello)' })).body
    expect(res.result.verdict).toBe('Compilation Error')
    expect(res.solution).toBeNull()
    expect(res.progress.completedAt).toBeNull()
    const [row] = await db.query<{ n: number }>('select count(*)::int as n from exercise_attempts a join lessons l on l.id = a.lesson_id where l.slug = $1', [FIRST])
    expect(row!.n).toBeGreaterThan(0)
  })

  it('counts study time no faster than real time', async () => {
    const { client, email } = await newUser()
    await lesson(client)
    expect((await client.post(`/lessons/${FIRST}/time`, { seconds: 30 })).status).toBe(204)
    await client.post(`/lessons/${FIRST}/time`, { seconds: 60 })
    await client.post(`/lessons/${FIRST}/time`, { seconds: 60 })
    const [row] = await db.query<{ s: number; t: number }>(
      `select lp.study_seconds as s, (select sum(seconds)::int from study_time st where st.user_id = u.id) as t
       from users u join lesson_progress lp on lp.user_id = u.id where u.email = $1`,
      [email],
    )
    expect(row!.s).toBeGreaterThanOrEqual(30)
    expect(row!.s).toBeLessThanOrEqual(32)
    expect(row!.t).toBe(row!.s)
    expect((await client.get<CurriculumData>('/curriculum')).body.learning.studySeconds).toBe(row!.s)
  })
})
