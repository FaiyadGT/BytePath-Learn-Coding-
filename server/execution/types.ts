import type { Language } from '../../shared/types.ts'

export interface ExecutionRequest {
  language: Language
  source: string
  stdin: string
  /** Seconds allowed for the whole batch of test cases. */
  timeLimitSec: number
}

export type ExecutionOutcome = 'ok' | 'compile_error' | 'runtime_error' | 'time_limit'

export interface ExecutionResult {
  outcome: ExecutionOutcome
  stdout: string
  stderr: string
  runtimeMs: number | null
  memoryKb: number | null
}

/**
 * Runs untrusted code somewhere that is not this process. Implementations must
 * enforce their own time, memory, process and network limits.
 */
export interface Executor {
  readonly name: string
  /** Result marker to use instead of a new one, when the program was already sent out to run. */
  readonly marker?: string
  /** How many times longer programs may take here. */
  readonly slowdown?: number
  execute(request: ExecutionRequest): Promise<ExecutionResult>
}

/** The sandbox itself failed; says nothing about the user's code. */
export class ExecutionUnavailableError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ExecutionUnavailableError'
  }
}
