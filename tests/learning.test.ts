import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { STUDY_PLANS } from '../server/content/study-plans.ts'
import { TOPIC_GUIDES } from '../server/content/topics.ts'
import { PROBLEMS } from '../server/problems/index.ts'

const python = ['python3', 'python'].find((cmd) => spawnSync(cmd, ['-c', 'print(1)']).status === 0)

describe('study plans', () => {
  const known = new Map(PROBLEMS.map((p) => [p.slug, p]))

  it.each(STUDY_PLANS.map((p) => [p.slug, p] as const))('%s only uses existing problems, each once', (_slug, plan) => {
    const slugs = plan.stages.flatMap((s) => s.problems)
    expect(slugs.filter((s) => !known.has(s))).toEqual([])
    expect(new Set(slugs).size).toBe(slugs.length)
  })

  it('keep the promises in their descriptions', () => {
    const slugs = (name: string) => STUDY_PLANS.find((p) => p.slug === name)!.stages.flatMap((s) => s.problems)
    expect(slugs('interview-essentials')).toHaveLength(15)
    expect(slugs('first-steps').every((s) => known.get(s)!.difficulty === 'Easy')).toBe(true)
    const hard = PROBLEMS.filter((p) => p.difficulty === 'Hard').map((p) => p.slug)
    expect(hard.filter((s) => !slugs('hard-problems').includes(s))).toEqual([])
  })
})

describe('topic guides', () => {
  it.skipIf(!python)('have examples that work', () => {
    // One process for all of them; each example gets its own namespace.
    const blocks = Object.entries(TOPIC_GUIDES).map(([slug, g]) => [slug, `${g.example.code}\n${g.example.check}`])
    const script = `import json, sys\nfor slug, code in json.load(sys.stdin):\n    try: exec(code, {})\n    except BaseException as e: print(slug, repr(e))`
    const run = spawnSync(python!, ['-c', script], { input: JSON.stringify(blocks), encoding: 'utf8' })
    expect(run.stderr).toBe('')
    expect(run.stdout).toBe('')
  })
})
