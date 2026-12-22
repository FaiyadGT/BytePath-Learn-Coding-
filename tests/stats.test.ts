import { describe, expect, it } from 'vitest'
import { addDays, dayIn, streaks, validTimeZone } from '../server/lib/dates.ts'
import { dailyProblem, recommend } from '../server/services/stats.ts'
import type { Difficulty, ProblemStatus, ProblemSummary } from '../shared/types.ts'

const make = (number: number, difficulty: Difficulty, status: ProblemStatus, topic: string): ProblemSummary => ({
  number,
  slug: `p${number}`,
  title: `P${number}`,
  difficulty,
  status,
  topics: [{ slug: topic, name: topic }],
  acceptanceRate: null,
  bookmarked: false,
})

describe('streaks', () => {
  const today = '2026-03-10'
  it('counts consecutive days ending today or yesterday', () => {
    expect(streaks([], today)).toEqual({ current: 0, longest: 0, activeToday: false })
    expect(streaks(['2026-03-08', '2026-03-09', today], today)).toEqual({ current: 3, longest: 3, activeToday: true })
    expect(streaks(['2026-03-08', '2026-03-09'], today)).toEqual({ current: 2, longest: 2, activeToday: false })
    expect(streaks(['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-08'], today)).toEqual({ current: 0, longest: 3, activeToday: false })
  })
  it('crosses month and year boundaries', () => {
    expect(streaks(['2025-12-31', '2026-01-01'], '2026-01-01').current).toBe(2)
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })
  it('uses the user’s calendar day', () => {
    const instant = new Date('2026-03-10T02:00:00Z')
    expect(dayIn('America/New_York', instant)).toBe('2026-03-09')
    expect(dayIn('Asia/Tokyo', instant)).toBe('2026-03-10')
    expect(validTimeZone("'; drop table users")).toBe('UTC')
  })
})

describe('daily challenge', () => {
  it('visits every problem before repeating', () => {
    const all = Array.from({ length: 43 }, (_, i) => make(i + 1, 'Easy', 'todo', 't'))
    const seen = new Set(all.map((_, i) => dailyProblem(all, addDays('2026-01-01', i)).slug))
    expect(seen.size).toBe(43)
  })
})

describe('recommendations', () => {
  it('starts beginners on easy problems and never suggests solved ones', () => {
    const all = [make(1, 'Hard', 'todo', 'a'), make(2, 'Easy', 'solved', 'b'), make(3, 'Easy', 'todo', 'a'), make(4, 'Easy', 'todo', 'b'), make(5, 'Medium', 'attempted', 'a')]
    expect(recommend(all, 'none').map((p) => p.slug)).toEqual(['p5', 'p4', 'p3', 'p1'])
    expect(recommend(all, 'p4').map((p) => p.slug)).toEqual(['p5', 'p3', 'p1'])
  })
})
