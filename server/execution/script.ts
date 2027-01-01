import type { CaseResult, PlaygroundResult, RunResult, Verdict } from '../../shared/types.ts'
import { newMarker } from './browser.ts'
import type { Executor } from './types.ts'

/**
 * Runs a whole Python program once per case, with that case's text as standard input,
 * and compares what it prints. One sandbox run covers every case. Expected output never
 * enters the sandbox; it is compared here.
 */
export interface ScriptCase {
  stdin: string
  stdout: string
}

const TIME_LIMIT_SEC = 5
const OUTPUT_LIMIT = 20_000

/** Trailing spaces and blank lines at the end are not the learner's mistake worth failing for. */
export const normalizeOutput = (text: string) =>
  text
    .replaceAll('\r\n', '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trimEnd()

export function scriptHarness(code: string, marker: string): string {
  const source = Buffer.from(code, 'utf8').toString('base64')
  return `import base64, io, json, sys, traceback
_marker = ${JSON.stringify(marker)}
_cases = json.loads(sys.stdin.read())
_source = base64.b64decode("${source}").decode("utf-8")
_real = sys.stdout
def _report(result):
    _real.write(_marker + " " + json.dumps(result) + "\\n")
    _real.flush()
try:
    _program = compile(_source, "main.py", "exec")
except SyntaxError as e:
    _report({"syntax": "".join(traceback.format_exception_only(type(e), e))})
    sys.exit(0)
for _stdin in _cases:
    _out = io.StringIO()
    sys.stdin, sys.stdout = io.StringIO(_stdin), _out
    _error = None
    try:
        exec(_program, {"__name__": "__main__"})
    except SystemExit:
        pass
    except BaseException as e:
        _error = "".join(traceback.format_exception(type(e), e, e.__traceback__.tb_next))
    sys.stdout = _real
    _report({"out": _out.getvalue()[:${OUTPUT_LIMIT}], "error": _error})
    if _error:
        break
`
}

type Reported = { syntax: string } | { out: string; error: string | null }

export async function runScript(executor: Executor, code: string, cases: ScriptCase[]): Promise<RunResult> {
  const marker = executor.marker ?? newMarker()
  const limit = TIME_LIMIT_SEC * (executor.slowdown ?? 1)
  const execution = await executor.execute({
    language: 'python',
    source: scriptHarness(code, marker),
    stdin: JSON.stringify(cases.map((c) => c.stdin)),
    timeLimitSec: limit,
  })

  const reports: Reported[] = []
  for (const line of execution.stdout.split('\n')) {
    if (!line.startsWith(marker + ' ')) continue
    try {
      reports.push(JSON.parse(line.slice(marker.length + 1)) as Reported)
    } catch {
      break
    }
  }

  const syntax = reports[0] && 'syntax' in reports[0] ? reports[0].syntax.trim() : null
  const runs = syntax ? [] : (reports as Extract<Reported, { out: string }>[])
  let errorMessage: string | null = null
  const results = cases.map((c, index): CaseResult => {
    const base = { index, input: c.stdin ? [{ name: 'input', value: c.stdin.trimEnd() }] : [], expected: normalizeOutput(c.stdout), runtimeMs: null }
    const run = runs[index]
    if (!run) {
      // Only the case that was running when time ran out; after a crash the rest never started.
      const stoppedHere = !syntax && index === runs.length && !runs.at(-1)?.error
      return { ...base, status: stoppedHere ? 'error' : 'not_run', actual: null, stdout: '' }
    }
    const actual = normalizeOutput(run.out)
    if (run.error) {
      errorMessage = run.error.trim()
      return { ...base, status: 'error', actual: actual || null, stdout: '' }
    }
    return { ...base, status: actual === base.expected ? 'passed' : 'failed', actual, stdout: '' }
  })

  const firstBad = results.find((r) => r.status !== 'passed')
  let verdict: Verdict
  if (syntax) {
    verdict = 'Compilation Error'
    errorMessage = syntax
  } else if (!firstBad) {
    verdict = 'Accepted'
  } else if (firstBad.status === 'failed') {
    verdict = 'Wrong Answer'
  } else if (execution.outcome === 'time_limit') {
    verdict = 'Time Limit Exceeded'
    errorMessage = `Your program did not finish within ${limit} seconds. Check for a loop that never ends, or an input() waiting for a line that isn’t there.`
  } else {
    verdict = 'Runtime Error'
    errorMessage ??= execution.stderr.trim().slice(-2000) || 'Your program stopped before it finished.'
  }
  return {
    verdict,
    passed: results.filter((r) => r.status === 'passed').length,
    total: results.length,
    cases: results,
    runtimeMs: execution.runtimeMs,
    memoryKb: execution.memoryKb,
    errorMessage,
  }
}

/** Runs a program just to see what it prints. */
export async function runPlayground(executor: Executor, code: string, stdin: string): Promise<PlaygroundResult> {
  const { verdict, cases, errorMessage } = await runScript(executor, code, [{ stdin, stdout: '' }])
  const status = verdict === 'Compilation Error' ? 'syntax' : verdict === 'Runtime Error' ? 'error' : verdict === 'Time Limit Exceeded' ? 'timeout' : 'ok'
  return { status, output: cases[0]?.actual ?? '', errorMessage }
}
