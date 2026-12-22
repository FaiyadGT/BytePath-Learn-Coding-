import { describe, expect, it } from 'vitest'
import { INTERVIEW_FORMATS } from '../server/content/interviews.ts'
import { PROBLEMS } from '../server/problems/index.ts'
import { achievementsFor, type History } from '../server/services/achievements.ts'

const at = (day: number) => new Date(Date.UTC(2026, 0, day, 12)).toISOString()
const day = (n: number) => ({ day: at(n).slice(0, 10), at: at(n) })
const solve = (slug: string, n: number, extra: Partial<History['solves'][number]> = {}) => ({
  slug,
  difficulty: 'Easy' as const,
  topics: ['a'],
  failedBefore: 1,
  at: at(n),
  ...extra,
})
const empty: History = {
  library: [
    { slug: 'x', topics: ['a'] },
    { slug: 'y', topics: ['a', 'b'] },
    { slug: 'z', topics: ['c'] },
  ],
  solves: [],
  days: [],
  languages: [],
  interviews: [],
  lessons: [],
}
const get = (h: Partial<History>, id: string) => achievementsFor({ ...empty, ...h }).find((a) => a.id === id)!

describe('achievements', () => {
  it('starts with nothing earned', () => {
    const all = achievementsFor(empty)
    expect(all.every((a) => a.earnedAt === null && a.progress === 0 && a.target > 0)).toBe(true)
    expect(new Set(all.map((a) => a.id)).size).toBe(all.length)
  })

  it('dates each one to the moment its target was reached', () => {
    const solves = [solve('x', 1), solve('y', 3), solve('z', 5, { difficulty: 'Hard' })]
    expect(get({ solves }, 'first-solve').earnedAt).toBe(at(1))
    expect(get({ solves }, 'first-hard').earnedAt).toBe(at(5))
    expect(get({ solves }, 'library-complete').earnedAt).toBe(at(5))
    expect(get({ solves }, 'ten-solved')).toMatchObject({ progress: 3, target: 10, earnedAt: null })
  })

  it('counts a streak only while days are consecutive, and keeps the best one', () => {
    expect(get({ days: [1, 2, 4, 5].map(day) }, 'streak-3')).toMatchObject({ progress: 2, earnedAt: null })
    // Reached on the 6th; the later break doesn't take it away.
    expect(get({ days: [1, 2, 4, 5, 6, 9].map(day) }, 'streak-3')).toMatchObject({ progress: 3, earnedAt: at(6) })
  })

  it('completes a topic once every problem in it is solved', () => {
    expect(get({ solves: [solve('x', 1)] }, 'topic-complete').earnedAt).toBeNull()
    expect(get({ solves: [solve('x', 1), solve('y', 2)] }, 'topic-complete').earnedAt).toBe(at(2))
  })

  it('tells first tries from hard-won solves', () => {
    const solves = [solve('x', 1, { failedBefore: 0 }), solve('y', 2, { failedBefore: 5 })]
    expect(get({ solves }, 'first-try').progress).toBe(1)
    expect(get({ solves }, 'persistence').earnedAt).toBe(at(2))
    expect(get({ solves: [solve('x', 1, { failedBefore: 4 })] }, 'persistence').earnedAt).toBeNull()
  })
})

describe('interview formats', () => {
  it('ask for problems the library has', () => {
    for (const f of INTERVIEW_FORMATS) {
      for (const d of f.difficulties) {
        const needed = f.difficulties.filter((x) => x === d).length
        expect(PROBLEMS.filter((p) => p.difficulty === d).length).toBeGreaterThanOrEqual(needed)
      }
    }
  })
})
