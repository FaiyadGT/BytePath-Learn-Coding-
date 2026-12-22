import type { JudgeCase } from '../execution/judge.ts'
import type { Signature } from '../execution/starter.ts'
import { arraysAndHashing } from './arrays-and-hashing.ts'
import type { ProblemDefinition } from './define.ts'
import { pointersAndSearch } from './pointers-and-search.ts'
import { structures } from './structures.ts'
import { techniques } from './techniques.ts'

/** Position in this list is the public problem number, so only ever append. */
export const PROBLEMS: ProblemDefinition[] = [...arraysAndHashing, ...pointersAndSearch, ...structures, ...techniques]

export const DEFAULT_TIME_LIMIT_SEC = 5

export const signatureOf = (p: ProblemDefinition): Signature => ({
  fn: p.fn,
  params: p.params.map(([name, type]) => ({ name, type })),
  returns: p.returns,
})

/** Examples first, then hidden cases. `solve` gets a copy because it may mutate. */
export const casesOf = (p: ProblemDefinition): (JudgeCase & { isSample: boolean })[] => [
  ...p.examples.map((e) => ({ input: e.args, expected: e.output, isSample: true })),
  ...p.hidden.map((input) => ({ input, expected: p.solve(...structuredClone(input)), isSample: false })),
]
