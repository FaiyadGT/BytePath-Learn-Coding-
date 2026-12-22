import { describe, expect, it } from 'vitest'
import { matches } from '../server/execution/compare.ts'
import { cleanError, evaluate, type JudgeProblem, parseOutput } from '../server/execution/judge.ts'
import type { ExecutionOutcome } from '../server/execution/types.ts'
import { encodeCases } from '../server/execution/wire.ts'

const M = '@@marker'
const problem: JudgeProblem = {
  signature: { fn: 'f', params: [{ name: 'n', type: 'int' }], returns: 'int' },
  comparator: 'exact',
  timeLimitSec: 5,
}
const cases = [1, 2, 3].map((n) => ({ input: [n], expected: n * 10 }))
const verdict = (stdout: string, outcome: ExecutionOutcome = 'ok') =>
  evaluate(problem, cases, { outcome, stdout, stderr: '', runtimeMs: 1, memoryKb: 1 }, M, '')

describe('evaluate', () => {
  it('accepts only when every case passes', () => {
    expect(verdict(`${M} 5 10\n${M} 5 20\n${M} 5 30\n`)).toMatchObject({ verdict: 'Accepted', passed: 3 })
  })
  it('lets the first failing case decide, even if the program crashed later', () => {
    expect(verdict(`${M} 5 10\n${M} 5 99\n`, 'time_limit').verdict).toBe('Wrong Answer')
    expect(verdict(`${M} 5 10\n${M} 5 20\n`, 'time_limit').verdict).toBe('Time Limit Exceeded')
    expect(verdict(`${M} 5 10\n`, 'runtime_error').cases.map((c) => c.status)).toEqual(['passed', 'error', 'not_run'])
  })
  it('never accepts a clean exit with missing results', () => {
    expect(verdict('').verdict).toBe('Runtime Error')
    expect(verdict(`${M} 5 10\n${M} 5 20\n${M} 5 3`, 'time_limit').verdict).not.toBe('Accepted')
  })
  it('ignores output that merely looks like a result', () => {
    expect(verdict('@@other 1 10\n@@other 1 20\n@@other 1 30\n').verdict).toBe('Runtime Error')
  })
})

describe('parseOutput', () => {
  it('attributes printed text to the case that printed it', () => {
    const { cases: parsed, trailing } = parseOutput(`a\n\n${M} 1 1\nb\nc\n${M} 1 2\nlast`, M)
    expect(parsed.map((c) => c.stdout)).toEqual(['a', 'b\nc'])
    expect(trailing).toBe('last')
  })
})

describe('matches', () => {
  it('respects each comparator', () => {
    expect(matches([1, 2], [2, 1], 'exact')).toBe(false)
    expect(matches([1, 2], [2, 1], 'unordered')).toBe(true)
    expect(matches([[2, 1], [3]], [[3], [1, 2]], 'unordered')).toBe(false)
    expect(matches([[2, 1], [3]], [[3], [1, 2]], 'unordered-nested')).toBe(true)
    expect(matches([1, 1, 2], [1, 2, 2], 'unordered')).toBe(false)
    expect(matches(null, false, 'exact')).toBe(false)
  })
})

describe('encodeCases', () => {
  it('encodes every kind of value', () => {
    expect(encodeCases([{ name: 's', type: 'string' }, { name: 'r', type: 'TreeNode' }], [['a b', [1, null, 2]]])).toBe('1 x612062 3 1 n 2\n')
    expect(encodeCases([{ name: 'g', type: 'int[][]' }], [[[[1, 2], []]]])).toBe('1 2 2 1 2 0\n')
  })
})

describe('cleanError', () => {
  it('maps Python lines to the user’s code and drops driver frames', () => {
    const raw = 'Traceback (most recent call last):\n  File "/box/script.py", line 90, in <module>\n    _bp_main()\n  File "/box/script.py", line 16, in f\n    return 1/0\nZeroDivisionError: division by zero\n'
    expect(cleanError(raw, 'python', 13, 4)).toBe('Traceback (most recent call last):\n  Line 3, in f\n    return 1/0\nZeroDivisionError: division by zero')
  })
})
