import { describe, expect, it } from 'vitest'
import { LESSONS } from '../server/content/curriculum/index.ts'
import { createExecutor } from '../server/execution/index.ts'
import { judge } from '../server/execution/judge.ts'
import { runPlayground, runScript } from '../server/execution/script.ts'

const executor = createExecutor()

describe('lessons in the sandbox', () => {
  it.each(LESSONS.map((p) => [p.lesson.slug, p.lesson] as const))('%s can be completed', async (_slug, lesson) => {
    const e = lesson.exercise
    const result =
      e.kind === 'output'
        ? await runScript(executor, e.solution, e.cases)
        : await judge(
            executor,
            { signature: { fn: e.fn, params: e.params.map(([name, type]) => ({ name, type })), returns: e.returns }, comparator: 'exact', timeLimitSec: 5 },
            [...e.examples, ...e.hidden].map((input) => ({ input, expected: e.solve(...structuredClone(input)) })),
            'python',
            e.solution,
          )
    expect(result).toMatchObject({ verdict: 'Accepted', errorMessage: null })
    for (const s of lesson.sections) {
      if (s.kind === 'playground') expect(await runPlayground(executor, s.code, s.input ?? '')).toEqual({ status: 'ok', output: s.output, errorMessage: null })
    }
  })
})
