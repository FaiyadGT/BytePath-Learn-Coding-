import { spawnSync } from 'node:child_process'
import type { ExecutionRequest, ExecutionResult, Executor } from '../server/execution/types.ts'

/** For tests only: runs Python on this machine. Only ever given code the tests themselves wrote. */
export const python = ['python3', 'python'].find((cmd) => spawnSync(cmd, ['-c', 'print(1)']).status === 0)

export function runLocally(r: ExecutionRequest): ExecutionResult {
  const run = spawnSync(python!, ['-c', r.source], { input: r.stdin, encoding: 'utf8', timeout: r.timeLimitSec * 1000 })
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
