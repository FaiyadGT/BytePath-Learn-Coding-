import { createHash } from 'node:crypto'
import type { ProblemExample } from '../../shared/types.ts'
import { type ProblemDefinition, TOPICS } from '../problems/define.ts'
import { casesOf, DEFAULT_TIME_LIMIT_SEC, PROBLEMS, signatureOf } from '../problems/index.ts'
import type { Db, Queryable } from './client.ts'

const formatExample = (p: ProblemDefinition, e: ProblemDefinition['examples'][number]): ProblemExample => ({
  input: p.params.map(([name], i) => `${name} = ${JSON.stringify(e.args[i])}`).join(', '),
  output: JSON.stringify(e.output),
  explanation: e.note,
})

/** Brings the content tables in line with server/problems. Unchanged problems are skipped. */
export async function syncProblems(db: Db, problems: ProblemDefinition[] = PROBLEMS): Promise<number> {
  return db.transaction(async (tx) => {
    // Two servers starting at once must not interleave.
    await tx.query('select pg_advisory_xact_lock(727001)')

    let position = 0
    for (const [slug, name] of Object.entries(TOPICS)) {
      await tx.query(
        `insert into topics (slug, name, position) values ($1, $2, $3)
         on conflict (slug) do update set name = excluded.name, position = excluded.position`,
        [slug, name, position++],
      )
    }

    const rows = await tx.query<{ slug: string; content_hash: string }>('select slug, content_hash from problems')
    const known = new Map(rows.map((r) => [r.slug, r.content_hash]))
    let changed = 0
    for (const [index, problem] of problems.entries()) {
      const number = index + 1
      const cases = casesOf(problem)
      const hash = createHash('sha256').update(JSON.stringify([number, problem, cases])).digest('hex')
      if (known.get(problem.slug) === hash) continue
      await writeProblem(tx, problem, number, cases, hash)
      changed++
    }
    return changed
  })
}

async function writeProblem(
  tx: Queryable,
  p: ProblemDefinition,
  number: number,
  cases: ReturnType<typeof casesOf>,
  hash: string,
) {
  const [row] = await tx.query<{ id: number }>(
    `insert into problems (number, slug, title, difficulty, description, input_format, output_format, constraints,
       examples, hints, editorial, signature, comparator, time_limit_sec, content_hash)
     values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10::jsonb, $11::jsonb, $12::jsonb, $13, $14, $15)
     on conflict (slug) do update set
       number = excluded.number, title = excluded.title, difficulty = excluded.difficulty,
       description = excluded.description, input_format = excluded.input_format, output_format = excluded.output_format,
       constraints = excluded.constraints, examples = excluded.examples, hints = excluded.hints,
       editorial = excluded.editorial, signature = excluded.signature, comparator = excluded.comparator,
       time_limit_sec = excluded.time_limit_sec, content_hash = excluded.content_hash
     returning id`,
    [
      number, p.slug, p.title, p.difficulty, p.description, p.inputFormat, p.outputFormat,
      JSON.stringify(p.constraints),
      JSON.stringify(p.examples.map((e) => formatExample(p, e))),
      JSON.stringify(p.hints),
      JSON.stringify(p.editorial),
      JSON.stringify(signatureOf(p)),
      p.comparator ?? 'exact',
      p.timeLimitSec ?? DEFAULT_TIME_LIMIT_SEC,
      hash,
    ],
  )
  const id = row!.id
  await tx.query('delete from problem_topics where problem_id = $1', [id])
  await tx.query(
    `insert into problem_topics (problem_id, topic_id, position)
     select $1, t.id, x.position from unnest($2::text[]) with ordinality as x (slug, position) join topics t using (slug)`,
    [id, p.topics],
  )
  await tx.query('delete from test_cases where problem_id = $1', [id])
  for (const [position, c] of cases.entries()) {
    await tx.query(
      'insert into test_cases (problem_id, position, is_sample, input, expected) values ($1, $2, $3, $4::jsonb, $5::jsonb)',
      [id, position, c.isSample, JSON.stringify(c.input), JSON.stringify(c.expected)],
    )
  }
}
