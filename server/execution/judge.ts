import type { CaseResult, Language, NamedValue, RunResult, Verdict } from '../../shared/types.ts'
import { newMarker } from './browser.ts'
import { type Comparator, matches } from './compare.ts'
import { buildProgram, JAVA_IMPORTS } from './drivers.ts'
import type { Signature } from './starter.ts'
import type { ExecutionResult, Executor } from './types.ts'
import { encodeCases } from './wire.ts'

export interface JudgeProblem {
  signature: Signature
  comparator: Comparator
  timeLimitSec: number
}
export interface JudgeCase {
  input: unknown[]
  expected: unknown
}

const VALUE_LIMIT = 1200
const STDOUT_LIMIT = 4000
const ERROR_LIMIT = 6000

/** Programs can print anything; Postgres can't store NUL, so it is dropped here. */
function clip(raw: string, limit: number): string {
  const text = raw.replaceAll('\0', '')
  return text.length <= limit ? text : `${text.slice(0, limit)}… (${text.length - limit} more characters)`
}

export const displayValue = (value: unknown) => clip(JSON.stringify(value) ?? 'null', VALUE_LIMIT)

export const displayInput = (signature: Signature, input: unknown[]): NamedValue[] =>
  signature.params.map((p, i) => ({ name: p.name, value: displayValue(input[i]) }))

interface ParsedCase {
  micros: number
  value: unknown
  stdout: string
}

/** Splits program output into per-case results plus whatever trailed the last one. */
export function parseOutput(stdout: string, marker: string): { cases: ParsedCase[]; trailing: string } {
  const cases: ParsedCase[] = []
  let pending: string[] = []
  for (const line of stdout.split('\n')) {
    if (!line.startsWith(marker + ' ')) {
      pending.push(line)
      continue
    }
    const rest = line.slice(marker.length + 1)
    const space = rest.indexOf(' ')
    let value: unknown
    try {
      value = JSON.parse(rest.slice(space + 1))
    } catch {
      break // cut off mid-line: this case did not finish
    }
    cases.push({ micros: Number(rest.slice(0, space)), value, stdout: pending.join('\n').trim() })
    pending = []
  }
  return { cases, trailing: pending.join('\n').trim() }
}

/** Points error messages at the user's own line numbers and hides driver internals. */
export function cleanError(text: string, language: Language, lineOffset: number, userLines: number): string {
  let out = text.replaceAll('\r', '')
  if (language === 'python') {
    out = out.replace(
      / {2}File "[^"]*", line (\d+)(, in \S+)?\n((?: {4}.*\n?)*)/g,
      (_all, line: string, where: string | undefined, body: string) => {
        const n = Number(line) - lineOffset
        return n >= 1 && n <= userLines ? `  Line ${n}${where ?? ''}\n${body}` : ''
      },
    )
  } else if (language === 'java') {
    out = out
      .replace(JAVA_IMPORTS, '')
      .split('\n')
      .filter((l) => !/^\s+at (Main\.|java\.base)/.test(l))
      .join('\n')
      .replaceAll('Main.java', 'Solution.java')
  } else if (language === 'javascript') {
    out = out
      .replace(/(?:\/[\w.-]+)*\/(?:script|solution)\.js/g, 'solution.js')
      .split('\n')
      .filter((l) => {
        if (/^\s+at .*(node:internal|Module\._)/.test(l) || /^Node\.js v/.test(l)) return false
        const at = /solution\.js:(\d+)/.exec(l)
        return !at || Number(at[1]) <= userLines
      })
      .join('\n')
  }
  return clip(out.trim(), ERROR_LIMIT)
}

export async function judge(
  executor: Executor,
  { timeLimitSec, ...rest }: JudgeProblem,
  cases: JudgeCase[],
  language: Language,
  code: string,
): Promise<RunResult> {
  const problem = { ...rest, timeLimitSec: timeLimitSec * (executor.slowdown ?? 1) }
  const marker = executor.marker ?? newMarker()
  const program = buildProgram(language, code, problem.signature, marker)
  const execution = await executor.execute({
    language,
    source: program.source,
    stdin: encodeCases(
      problem.signature.params,
      cases.map((c) => c.input),
    ),
    timeLimitSec: problem.timeLimitSec,
  })
  const error = cleanError(execution.stderr, language, program.lineOffset, code.split('\n').length)
  return evaluate(problem, cases, execution, marker, error)
}

export function evaluate(
  { signature, comparator, timeLimitSec }: JudgeProblem,
  cases: JudgeCase[],
  execution: ExecutionResult,
  marker: string,
  error: string,
): RunResult {
  // An empty list or tree is null in every language; the expected value is [].
  const nullIsEmpty = signature.returns === 'ListNode' || signature.returns === 'TreeNode'
  const compiled = execution.outcome !== 'compile_error'
  const parsed = compiled ? parseOutput(execution.stdout, marker) : { cases: [], trailing: '' }

  const results = cases.map((c, index): CaseResult => {
    const base = { index, input: displayInput(signature, c.input), expected: displayValue(c.expected) }
    const got = parsed.cases[index]
    if (got) {
      const value = nullIsEmpty && got.value === null ? [] : got.value
      return {
        ...base,
        status: matches(value, c.expected, comparator) ? 'passed' : 'failed',
        actual: displayValue(value),
        stdout: clip(got.stdout, STDOUT_LIMIT),
        runtimeMs: got.micros / 1000,
      }
    }
    const stoppedHere = compiled && index === parsed.cases.length
    return {
      ...base,
      status: stoppedHere ? 'error' : 'not_run',
      actual: null,
      stdout: stoppedHere ? clip(parsed.trailing, STDOUT_LIMIT) : '',
      runtimeMs: null,
    }
  })

  // Cases run in order, so the first one that isn't a pass decides the verdict.
  const firstBad = results.find((r) => r.status !== 'passed')
  let verdict: Verdict
  let errorMessage: string | null = null
  if (!compiled) {
    verdict = 'Compilation Error'
    errorMessage = error || 'The compiler rejected your code without a message.'
  } else if (!firstBad) {
    verdict = 'Accepted'
  } else if (firstBad.status === 'failed') {
    verdict = 'Wrong Answer'
  } else if (execution.outcome === 'time_limit') {
    verdict = 'Time Limit Exceeded'
    errorMessage = `Your code did not finish within ${timeLimitSec} seconds.`
  } else {
    verdict = 'Runtime Error'
    errorMessage =
      error || 'The program stopped before returning a result. It may have run out of memory or exited early.'
  }

  return {
    verdict,
    passed: results.filter((r) => r.status === 'passed').length,
    total: results.length,
    runtimeMs: compiled ? execution.runtimeMs : null,
    memoryKb: compiled ? execution.memoryKb : null,
    errorMessage,
    cases: results,
  }
}
