import { loadPyodide } from 'pyodide'
import { beforeAll, describe, expect, it } from 'vitest'
import type { BrowserProgram, RunResult } from '../shared/types.ts'
import { LESSONS } from '../server/content/curriculum/index.ts'
import { browserExecutor, ProgramReady } from '../server/execution/browser.ts'
import { judge, type JudgeProblem } from '../server/execution/judge.ts'
import { runScript } from '../server/execution/script.ts'
import type { Executor } from '../server/execution/types.ts'
import { casesOf, DEFAULT_TIME_LIMIT_SEC, PROBLEMS, signatureOf } from '../server/problems/index.ts'
import { createRunner } from '../src/lib/python/runner.ts'
import { trimOutput } from '../src/lib/python/index.ts'

let run: ReturnType<typeof createRunner>
beforeAll(async () => {
  run = createRunner(await loadPyodide())
}, 60_000)

function inBrowser(program: BrowserProgram) {
  const output: string[] = []
  const ran = run(program.source, program.stdin, (text) => output.push(text))
  return { ...ran, marker: program.marker, stdout: trimOutput(output.join(''), program.marker) }
}

/** The same two steps the site takes: get the program, run it here, send the output back. */
async function roundTrip(work: (executor: Executor) => Promise<RunResult>): Promise<RunResult> {
  const program = await work(browserExecutor('prepare')).then(
    () => expect.unreachable(),
    (e: unknown) => {
      if (e instanceof ProgramReady) return e.program
      throw e
    },
  )
  return work(browserExecutor(inBrowser(program)))
}

const double: JudgeProblem = { signature: { fn: 'double', params: [{ name: 'n', type: 'int' }], returns: 'int' }, comparator: 'exact', timeLimitSec: 5 }
const two = [{ input: [2], expected: 4 }]
const solve = (code: string, problem = double, cases: { input: unknown[]; expected: unknown }[] = two) => roundTrip((e) => judge(e, problem, cases, 'python', code))

describe('Python in the browser', () => {
  it.each(PROBLEMS.map((p) => [p.slug, p] as const))('solves %s', async (_slug, p) => {
    const problem = { signature: signatureOf(p), comparator: p.comparator ?? ('exact' as const), timeLimitSec: p.timeLimitSec ?? DEFAULT_TIME_LIMIT_SEC }
    expect(await solve(p.editorial.code, problem, casesOf(p))).toMatchObject({ verdict: 'Accepted', errorMessage: null })
  })

  it('completes every lesson', async () => {
    for (const { lesson } of LESSONS) {
      const e = lesson.exercise
      const result = await roundTrip((executor) =>
        e.kind === 'output'
          ? runScript(executor, e.solution, e.cases)
          : judge(executor, { signature: { fn: e.fn, params: e.params.map(([name, type]) => ({ name, type })), returns: e.returns }, comparator: 'exact', timeLimitSec: 5 }, [...e.examples, ...e.hidden].map((input) => ({ input, expected: e.solve(...structuredClone(input)) })), 'python', e.solution),
      )
      expect(result, lesson.slug).toMatchObject({ verdict: 'Accepted' })
    }
  }, 60_000)

  it('never sends expected answers to the browser', async () => {
    const work = judge(browserExecutor('prepare'), double, [{ input: [2], expected: 987654 }], 'python', 'x = 1')
    const program = await work.catch((e: ProgramReady) => e.program)
    expect(JSON.stringify(program)).not.toContain('987654')
  })

  it('reports mistakes with the learner’s own line numbers', async () => {
    const crash = await solve('def double(n):\n    return m * 2')
    expect(crash.verdict).toBe('Runtime Error')
    expect(crash.errorMessage).toMatch(/Line 2, in double\n.*\n?.*NameError/s)
    expect(crash.errorMessage).not.toMatch(/_bp_|exec/)
    const syntax = await solve('def double(n:\n    return n')
    expect(syntax.verdict).toBe('Compilation Error')
    expect(syntax.errorMessage).toMatch(/Line 1/)
    expect((await solve('def double(n):\n    return n')).verdict).toBe('Wrong Answer')
  })

  it('starts every run afresh', async () => {
    await solve('import sys\nleftover = 1\nsys.setrecursionlimit(50)\ndef double(n):\n    return n * 2')
    expect((await solve('def double(n):\n    return leftover')).errorMessage).toMatch(/leftover/)
    expect((await solve('def deep(n):\n    return 0 if n == 0 else 1 + deep(n - 1)\ndef double(n):\n    return deep(900) - 900 + n * 2')).verdict).toBe('Accepted')
  })

  it('copes with deep recursion through cache, endless printing and exit()', async () => {
    const deep = await solve('from functools import cache\n@cache\ndef f(n):\n    return 0 if n == 0 else 1 + f(n - 1)\ndef double(n):\n    return f(5000) - 5000 + n * 2')
    expect(deep.verdict).toBe('Accepted')
    const printing = await solve('def double(n):\n    while True:\n        print("x" * 1000)')
    expect(printing).toMatchObject({ verdict: 'Runtime Error', errorMessage: 'Output limit exceeded.' })
    expect((await solve('def double(n):\n    exit()')).verdict).toBe('Runtime Error')
  })

  it('keeps every result when a lot is printed', () => {
    const marker = '@@abc'
    const noise = `${'z'.repeat(100)}\n`.repeat(5000)
    const trimmed = trimOutput(`${noise}${marker} 1 4\n${noise}${marker} 1 6\n`, marker)
    expect(trimmed.length).toBeLessThan(20_000)
    expect(trimmed).toContain(`${marker} 1 4`)
    expect(trimmed).toContain(`${marker} 1 6`)
  })
})
