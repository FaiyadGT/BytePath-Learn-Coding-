import { describe, expect, it } from 'vitest'
import { matches } from '../server/execution/compare.ts'
import { TOPICS } from '../server/problems/define.ts'
import { casesOf, PROBLEMS } from '../server/problems/index.ts'

describe('problem library', () => {
  it('has unique slugs and titles', () => {
    expect(new Set(PROBLEMS.map((p) => p.slug)).size).toBe(PROBLEMS.length)
    expect(new Set(PROBLEMS.map((p) => p.title)).size).toBe(PROBLEMS.length)
  })

  it('covers every topic', () => {
    const used = new Set(PROBLEMS.flatMap((p) => p.topics))
    expect(Object.keys(TOPICS).filter((t) => !used.has(t as keyof typeof TOPICS))).toEqual([])
  })

  describe.each(PROBLEMS.map((p) => [p.slug, p] as const))('%s', (_slug, p) => {
    it('has examples that agree with the reference solution', () => {
      for (const e of p.examples) {
        const got = p.solve(...structuredClone(e.args))
        expect(matches(got, e.output, p.comparator ?? 'exact'), JSON.stringify({ args: e.args, got })).toBe(true)
      }
    })

    it('has well-formed cases', () => {
      for (const c of casesOf(p)) {
        expect(c.input).toHaveLength(p.params.length)
        expect(c.expected).not.toBeUndefined()
        const numbers = JSON.stringify(c.expected).match(/-?\d+(\.\d+)?/g) ?? []
        if (p.returns.startsWith('int')) {
          for (const n of numbers) expect(Number.isInteger(+n) && Math.abs(+n) <= 2 ** 31).toBe(true)
        }
      }
    })
  })
})
