/**
 * Runs the problem library through the configured execution backend:
 *   editorial              - the Python editorial must be Accepted on every case
 *   python|java|cpp|javascript - the starter code must compile and run in that language
 *
 *   npm run verify:problems -- editorial java --concurrency=4
 */
import { LANGUAGES, type Language } from '../shared/types.ts'
import { createExecutor } from '../server/execution/index.ts'
import { judge } from '../server/execution/judge.ts'
import { starterCode } from '../server/execution/starter.ts'
import { casesOf, DEFAULT_TIME_LIMIT_SEC, PROBLEMS, signatureOf } from '../server/problems/index.ts'

const args = process.argv.slice(2)
const concurrency = Number(args.find((a) => a.startsWith('--concurrency='))?.split('=')[1] ?? 4)
const wanted = args.filter((a) => !a.startsWith('--'))
const modes = (wanted.length ? wanted : ['editorial', ...LANGUAGES]) as ('editorial' | Language)[]

const executor = createExecutor()
const jobs = modes.flatMap((mode) => PROBLEMS.map((problem) => ({ mode, problem })))
let failures = 0
let slowest = { ms: 0, name: '' }

async function check({ mode, problem }: (typeof jobs)[number]) {
  const signature = signatureOf(problem)
  const spec = {
    signature,
    comparator: problem.comparator ?? ('exact' as const),
    timeLimitSec: problem.timeLimitSec ?? DEFAULT_TIME_LIMIT_SEC,
  }
  const language = mode === 'editorial' ? 'python' : mode
  const code = mode === 'editorial' ? problem.editorial.code : starterCode(signature)[language]
  const cases = mode === 'editorial' ? casesOf(problem) : casesOf(problem).filter((c) => c.isSample)
  const name = `${mode.padEnd(10)} ${problem.slug}`
  try {
    const r = await judge(executor, spec, cases, language, code)
    if (mode === 'editorial' && (r.runtimeMs ?? 0) > slowest.ms) slowest = { ms: r.runtimeMs!, name }
    const ok = mode === 'editorial' ? r.verdict === 'Accepted' : r.cases.every((c) => c.status === 'passed' || c.status === 'failed')
    if (ok) return
    failures++
    const bad = r.cases.find((c) => c.status !== 'passed')
    console.log(`FAIL ${name}: ${r.verdict} ${r.passed}/${r.total}\n${r.errorMessage ?? ''}\n${JSON.stringify(bad).slice(0, 600)}`)
  } catch (error) {
    failures++
    console.log(`FAIL ${name}: ${error}`)
  }
}

await Promise.all(
  Array.from({ length: concurrency }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await check(job)
  }),
)
if (slowest.name) console.log(`slowest editorial: ${slowest.name} at ${slowest.ms} ms`)
console.log(failures ? `${failures} failed` : `all ${modes.join(', ')} checks passed on ${executor.name}`)
process.exit(failures ? 1 : 0)
