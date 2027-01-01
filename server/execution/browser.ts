import { randomBytes } from 'node:crypto'
import type { BrowserExecution, BrowserProgram } from '../../shared/types.ts'
import type { Executor } from './types.ts'

/** Python compiled to WebAssembly is a few times slower than on a server. */
const SLOWDOWN = 2

export const newMarker = () => '@@' + randomBytes(9).toString('hex')

/** Thrown where the code would have run: the browser runs it, then asks again with the result. */
export class ProgramReady extends Error {
  readonly program: BrowserProgram
  constructor(program: BrowserProgram) {
    super('The program is ready to run in the browser')
    this.program = program
  }
}

/**
 * Lets the browser do the running while everything else, including checking answers, stays
 * here. Each attempt makes two requests through the same code path: the first stops at
 * `ProgramReady`, before anything is stored, and the second carries on with the output.
 *
 * Someone could send made-up output, but only by already knowing the right answers.
 */
export function browserExecutor(attempt: 'prepare' | BrowserExecution): Executor {
  const marker = attempt === 'prepare' ? newMarker() : attempt.marker
  return {
    name: 'browser',
    marker,
    slowdown: SLOWDOWN,
    async execute({ source, stdin, timeLimitSec }) {
      if (attempt === 'prepare') throw new ProgramReady({ source, stdin, timeLimitSec, marker })
      const { outcome, stdout, stderr, runtimeMs } = attempt
      return { outcome, stdout, stderr, runtimeMs, memoryKb: null }
    },
  }
}
