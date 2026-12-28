import { spawnSync } from 'node:child_process'
import type { ExecutionRequest, ExecutionResult, Executor } from '../server/execution/types.ts'

/** For tests only: runs Python on this machine. Only ever given code the tests themselves wrote. */
export const python = ['python3', 'python'].find((cmd) => spawnSync(cmd, ['-c', 'print(1)']).status === 0)

/**
 * The program arrives on standard input. Passed as an argument, every new program can be held
 * up by a virus scan on Windows, long enough to look like a time limit.
 */
const RUNNER = `import io, json, sys
source, stdin = json.load(sys.stdin)
sys.stdin = io.StringIO(stdin)
exec(compile(source, "<string>", "exec"), {"__name__": "__main__"})`

export function runLocally(r: ExecutionRequest): ExecutionResult {
  const run = spawnSync(python!, ['-c', RUNNER], { input: JSON.stringify([r.source, r.stdin]), encoding: 'utf8', timeout: r.timeLimitSec * 1000 })
  const timedOut = run.error !== undefined || run.signal !== null
  return {
    outcome: timedOut ? 'time_limit' : run.status === 0 ? 'ok' : 'runtime_error',
    stdout: run.stdout ?? '',
    stderr: run.stderr ?? '',
    runtimeMs: 1,
    memoryKb: 1,
  }
}

export const localExecutor: Executor = { name: 'local-test', execute: async (r) => runLocally(r) }
