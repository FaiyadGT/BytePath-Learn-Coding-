import { describe, expect, it } from 'vitest'
import { CURRICULUM, LESSONS } from '../server/content/curriculum/index.ts'
import { judge } from '../server/execution/judge.ts'
import { normalizeOutput, runPlayground, runScript } from '../server/execution/script.ts'
import { localExecutor, python } from './local-python.ts'

describe('curriculum', () => {
  it('has unique slugs and complete lessons', () => {
    const slugs = LESSONS.map((p) => p.lesson.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    const modules = CURRICULUM.flatMap((l) => l.modules.map((m) => m.slug))
    expect(new Set(modules).size).toBe(modules.length)
    expect(CURRICULUM.map((l) => l.number)).toEqual([0, 1, 2, 3, 4, 5])
    for (const { lesson } of LESSONS) {
      expect(lesson.objectives.length, lesson.slug).toBeGreaterThan(0)
      expect(lesson.takeaways.length, lesson.slug).toBeGreaterThan(0)
      expect(lesson.exercise.hints.length, lesson.slug).toBeGreaterThan(0)
      const checks = lesson.sections.flatMap((s) => (s.kind === 'check' ? [s.check] : []))
      expect(checks.length, lesson.slug).toBeGreaterThan(0)
      expect(new Set(checks.map((c) => c.id)).size, lesson.slug).toBe(checks.length)
      for (const c of checks) {
        expect(c.answer, c.id).toBeGreaterThanOrEqual(0)
        expect(c.answer, c.id).toBeLessThan(c.options.length)
        expect(new Set(c.options).size, c.id).toBe(c.options.length)
      }
      if (lesson.exercise.kind === 'output') expect(lesson.exercise.cases.some((c) => c.sample), lesson.slug).toBe(true)
    }
  })

  it('steps through traces line by line within the code', () => {
    for (const { lesson } of LESSONS) {
      for (const s of lesson.sections) {
        if (s.kind !== 'trace') continue
        const lines = s.code.split('\n').length
        expect(s.steps.every((step) => step.line >= 1 && step.line <= lines), lesson.slug).toBe(true)
      }
    }
  })
})

describe.skipIf(!python)('exercises', () => {
  it.each(LESSONS.map((p) => [p.lesson.slug, p.lesson] as const))('%s: the model answer passes and the starter does not', async (_slug, lesson) => {
    const e = lesson.exercise
    if (e.kind === 'function') {
      const cases = [...e.examples, ...e.hidden].map((input) => ({ input, expected: e.solve(...structuredClone(input)) }))
      const signature = { fn: e.fn, params: e.params.map(([name, type]) => ({ name, type })), returns: e.returns }
      const verdict = async (code: string) => (await judge(localExecutor, { signature, comparator: 'exact', timeLimitSec: 5 }, cases, 'python', code)).verdict
      expect(await verdict(e.solution)).toBe('Accepted')
      expect(await verdict(e.starter)).not.toBe('Accepted')
      return
    }
    expect((await runScript(localExecutor, e.solution, e.cases)).verdict).toBe('Accepted')
    expect((await runScript(localExecutor, e.starter, e.cases)).verdict).not.toBe('Accepted')
  })

  it('the trace outputs match what Python prints', async () => {
    for (const { lesson } of LESSONS) {
      for (const s of lesson.sections) {
        if (s.kind !== 'trace') continue
        const printed = s.steps.flatMap((step) => (step.output ? [step.output] : [])).join('\n')
        expect((await runScript(localExecutor, s.code, [{ stdin: '', stdout: printed }])).verdict, lesson.slug).toBe('Accepted')
      }
      for (const s of lesson.sections) {
        if ((s.kind !== 'code' && s.kind !== 'playground') || s.output.includes('Error')) continue
        expect((await runScript(localExecutor, s.code, [{ stdin: s.input ?? '', stdout: s.output }])).verdict, lesson.slug).toBe('Accepted')
      }
    }
  })
})

describe.skipIf(!python)('playground', () => {
  it('returns what the program printed, or why it stopped', async () => {
    expect(await runPlayground(localExecutor, 'print("Hi", input())', 'Ada\n')).toEqual({ status: 'ok', output: 'Hi Ada', errorMessage: null })
    expect(await runPlayground(localExecutor, 'x = 1', '')).toEqual({ status: 'ok', output: '', errorMessage: null })
    expect(await runPlayground(localExecutor, 'print("Hi)', '')).toMatchObject({ status: 'syntax', output: '' })
    expect(await runPlayground(localExecutor, 'print("first")\nprint(nope)', '')).toMatchObject({ status: 'error', output: 'first' })
  })
})

describe.skipIf(!python)('output checking', () => {
  const cases = [
    { stdin: 'Ada\n', stdout: 'Hi Ada' },
    { stdin: 'Bo\n', stdout: 'Hi Bo' },
  ]

  it('feeds each case its own input and ignores trailing spaces', async () => {
    const result = await runScript(localExecutor, 'print("Hi", input(), "  ")\nprint()', cases)
    expect(result).toMatchObject({ verdict: 'Accepted', passed: 2 })
  })

  it('shows what was printed when it differs', async () => {
    const result = await runScript(localExecutor, 'print("Hello", input())', cases)
    expect(result.verdict).toBe('Wrong Answer')
    expect(result.cases[0]).toMatchObject({ status: 'failed', actual: 'Hello Ada', expected: 'Hi Ada', input: [{ name: 'input', value: 'Ada' }] })
  })

  it('reports syntax errors with the line, and runtime errors with a traceback of the learner’s code only', async () => {
    const syntax = await runScript(localExecutor, 'print("Hi)', cases)
    expect(syntax.verdict).toBe('Compilation Error')
    expect(syntax.errorMessage).toMatch(/line 1/)
    expect(syntax.cases.every((c) => c.status === 'not_run')).toBe(true)

    const crash = await runScript(localExecutor, 'name = input()\nprint(int(name))', cases)
    expect(crash.verdict).toBe('Runtime Error')
    expect(crash.errorMessage).toMatch(/File "main.py", line 2/)
    expect(crash.errorMessage).toMatch(/ValueError/)
    expect(crash.errorMessage).not.toMatch(/_cases|base64/)
    expect(crash.cases.map((c) => c.status)).toEqual(['error', 'not_run'])
  })

  it('explains reading more input than there is', async () => {
    const result = await runScript(localExecutor, 'input()\ninput()', [{ stdin: 'one\n', stdout: '' }])
    expect(result.verdict).toBe('Runtime Error')
    expect(result.errorMessage).toMatch(/EOFError/)
  })

  it('stops programs that never finish', async () => {
    const result = await runScript(localExecutor, 'while True:\n    pass', cases)
    expect(result.verdict).toBe('Time Limit Exceeded')
  }, 15_000)

  it('treats exit() as a normal end', async () => {
    expect((await runScript(localExecutor, 'print("Hi", input())\nexit()\nprint("no")', cases)).verdict).toBe('Accepted')
  })

  it('normalises line endings and trailing blank lines', () => {
    expect(normalizeOutput('a  \r\nb\n\n\n')).toBe('a\nb')
  })
})
