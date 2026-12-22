import type {
  Difficulty,
  Editorial,
  Page,
  ProblemDetail,
  ProblemExample,
  ProblemStatus,
  ProblemSummary,
  TopicSummary,
} from '../../shared/types.ts'
import { TOPIC_GUIDES } from '../content/topics.ts'
import type { Queryable } from '../db/client.ts'
import type { Comparator } from '../execution/compare.ts'
import { displayInput, displayValue, type JudgeCase, type JudgeProblem } from '../execution/judge.ts'
import { type Signature, starterCode } from '../execution/starter.ts'
import { notFound } from '../lib/errors.ts'
import type { TopicSlug } from '../problems/define.ts'

export interface ProblemFilters {
  search?: string
  difficulty?: Difficulty
  topic?: string
  status?: ProblemStatus
  sort: 'number' | 'title' | 'difficulty' | 'acceptance'
  order: 'asc' | 'desc'
  page: number
  pageSize: number
}

interface SummaryRow {
  number: number
  slug: string
  title: string
  difficulty: Difficulty
  status: ProblemStatus
  bookmarked: boolean
  submission_count: number
  accepted_count: number
  topics: { slug: string; name: string }[]
}

/** $1 is always the current user. */
const SUMMARY = `
  select p.number, p.slug, p.title, p.difficulty, p.submission_count, p.accepted_count,
    coalesce(up.status, 'todo') as status,
    exists (select 1 from bookmarks b where b.problem_id = p.id and b.user_id = $1) as bookmarked,
    (select json_agg(json_build_object('slug', t.slug, 'name', t.name) order by pt.position)
     from problem_topics pt join topics t on t.id = pt.topic_id where pt.problem_id = p.id) as topics`
const FROM = `from problems p left join user_progress up on up.problem_id = p.id and up.user_id = $1`

const DIFFICULTY_RANK = `case p.difficulty when 'Easy' then 1 when 'Medium' then 2 else 3 end`
const SORTS: Record<ProblemFilters['sort'], string> = {
  number: 'p.number',
  title: 'lower(p.title)',
  difficulty: DIFFICULTY_RANK,
  acceptance: 'p.accepted_count::float / nullif(p.submission_count, 0)',
}

export const percentage = (part: number, whole: number) => (whole ? Math.round((part / whole) * 1000) / 10 : null)

const toSummary = (r: SummaryRow): ProblemSummary => ({
  number: r.number,
  slug: r.slug,
  title: r.title,
  difficulty: r.difficulty,
  topics: r.topics ?? [],
  status: r.status,
  bookmarked: r.bookmarked,
  acceptanceRate: percentage(r.accepted_count, r.submission_count),
})

export function createProblemService(db: Queryable) {
  return {
    async list(userId: string, f: ProblemFilters): Promise<Page<ProblemSummary>> {
      const params: unknown[] = [userId]
      const where: string[] = []
      const add = (value: unknown, clause: (placeholder: string) => string) => {
        params.push(value)
        where.push(clause(`$${params.length}`))
      }
      if (f.search) {
        const search = f.search.replace(/[\\%_]/g, '\\$&')
        add(`%${search}%`, (x) => `(p.title ilike ${x} or p.number::text = trim(both '%' from ${x}))`)
      }
      if (f.difficulty) add(f.difficulty, (x) => `p.difficulty = ${x}`)
      if (f.status) add(f.status, (x) => `coalesce(up.status, 'todo') = ${x}`)
      if (f.topic) {
        add(
          f.topic,
          (x) => `exists (select 1 from problem_topics pt join topics t on t.id = pt.topic_id where pt.problem_id = p.id and t.slug = ${x})`,
        )
      }
      const filter = where.length ? `where ${where.join(' and ')}` : ''
      const [count] = await db.query<{ total: number }>(`select count(*)::int as total ${FROM} ${filter}`, params)
      const rows = await db.query<SummaryRow>(
        `${SUMMARY} ${FROM} ${filter}
         order by ${SORTS[f.sort]} ${f.order} nulls last, p.number
         limit $${params.length + 1} offset $${params.length + 2}`,
        [...params, f.pageSize, (f.page - 1) * f.pageSize],
      )
      return { items: rows.map(toSummary), total: count!.total, page: f.page, pageSize: f.pageSize }
    },

    /** Every problem with the user's status; the basis for recommendations. */
    async all(userId: string): Promise<ProblemSummary[]> {
      return (await db.query<SummaryRow>(`${SUMMARY} ${FROM} order by p.number`, [userId])).map(toSummary)
    },

    /** Most recently saved first. */
    async bookmarked(userId: string): Promise<ProblemSummary[]> {
      const rows = await db.query<SummaryRow>(
        `${SUMMARY} ${FROM} join bookmarks saved on saved.problem_id = p.id and saved.user_id = $1
         order by saved.created_at desc, p.number`,
        [userId],
      )
      return rows.map(toSummary)
    },

    /** In the order they were added. The caller checks who owns the list. */
    async inList(userId: string, listId: string): Promise<ProblemSummary[]> {
      const rows = await db.query<SummaryRow>(
        `${SUMMARY} ${FROM} join problem_list_items i on i.problem_id = p.id and i.list_id = $2 order by i.added_at, p.number`,
        [userId, listId],
      )
      return rows.map(toSummary)
    },

    async topics(userId: string): Promise<TopicSummary[]> {
      const rows = await db.query<Omit<TopicSummary, 'summary'> & { slug: TopicSlug }>(
        `select t.slug, t.name, count(pt.problem_id)::int as total,
           (count(*) filter (where up.status = 'solved'))::int as solved
         from topics t left join problem_topics pt on pt.topic_id = t.id
         left join user_progress up on up.problem_id = pt.problem_id and up.user_id = $1
         group by t.id order by t.position`,
        [userId],
      )
      return rows.map((r) => ({ ...r, summary: TOPIC_GUIDES[r.slug]?.summary ?? '' }))
    },

    async detail(userId: string, slug: string): Promise<ProblemDetail> {
      const [row] = await db.query<
        SummaryRow & {
          description: string
          input_format: string
          output_format: string
          constraints: string[]
          examples: ProblemExample[]
          hints: string[]
          editorial: Editorial
          signature: Signature
          total_cases: number
          prev: string | null
          next: string | null
        }
      >(
        `${SUMMARY}, p.description, p.input_format, p.output_format, p.constraints, p.examples, p.hints, p.editorial, p.signature,
           (select count(*)::int from test_cases c where c.problem_id = p.id) as total_cases,
           (select slug from problems where number < p.number order by number desc limit 1) as prev,
           (select slug from problems where number > p.number order by number limit 1) as next
         ${FROM} where p.slug = $2`,
        [userId, slug],
      )
      if (!row) throw notFound('Problem')
      const samples = await db.query<JudgeCase>(
        `select c.input, c.expected from test_cases c join problems p on p.id = c.problem_id
         where p.slug = $1 and c.is_sample order by c.position`,
        [slug],
      )
      return {
        ...toSummary(row),
        description: row.description,
        inputFormat: row.input_format,
        outputFormat: row.output_format,
        constraints: row.constraints,
        examples: row.examples,
        hints: row.hints,
        editorial: row.editorial,
        starterCode: starterCode(row.signature),
        sampleCases: samples.map((c) => ({
          input: displayInput(row.signature, c.input),
          expected: displayValue(c.expected),
        })),
        totalCases: row.total_cases,
        totalSubmissions: row.submission_count,
        prev: row.prev,
        next: row.next,
      }
    },

    /** What the judge needs. Hidden cases never leave the server. */
    async forJudging(slug: string, samplesOnly: boolean): Promise<JudgeProblem & { id: number; cases: JudgeCase[] }> {
      const [p] = await db.query<{ id: number; signature: Signature; comparator: Comparator; time_limit_sec: number }>(
        'select id, signature, comparator, time_limit_sec from problems where slug = $1',
        [slug],
      )
      if (!p) throw notFound('Problem')
      const cases = await db.query<JudgeCase>(
        `select input, expected from test_cases where problem_id = $1 ${samplesOnly ? 'and is_sample' : ''} order by position`,
        [p.id],
      )
      return { id: p.id, signature: p.signature, comparator: p.comparator, timeLimitSec: p.time_limit_sec, cases }
    },
  }
}
export type ProblemService = ReturnType<typeof createProblemService>
