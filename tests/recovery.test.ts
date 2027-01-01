import { describe, expect, it } from 'vitest'
import type { RunResult } from '../shared/types.ts'
import { LESSONS } from '../server/content/curriculum/index.ts'
import { judge } from '../server/execution/judge.ts'
import { runScript } from '../server/execution/script.ts'
import { errorLine, type Failure, recover, stuckLoop } from '../src/lib/recovery.ts'
import { localExecutor, python } from './local-python.ts'

const failure = (result: RunResult, answer: Failure['answer']): Failure => ({ ...result, failed: result.cases.find((c) => c.status === 'failed') ?? null, answer })

/** Real Python messages, so a change in their wording is noticed. */
async function script(code: string, stdout = 'x', stdin = '') {
  return recover(failure(await runScript(localExecutor, code, [{ stdin, stdout }]), 'print'), 'python')
}

describe.skipIf(!python)('recovery from Python errors', () => {
  it.each([
    ['print("Hi)', 1, 'closing quotation mark', 'languages-and-syntax'],
    ['x = 1\nprint((x)', 2, 'opening bracket', 'languages-and-syntax'],
    ['if True\n    print(1)', 1, 'colon', 'languages-and-syntax'],
    ['if True:\nprint(1)', 2, 'four spaces', 'conditional-statements'],
    ['total = 1\nprint(totl)', 2, '`total`', 'variables-input-output'],
    ['print(true)', 1, '`True`', 'variables-input-output'],
    ['age = "4"\nprint(age + 1)', 2, 'int()', 'variables-and-types'],
    ['print(int("four"))', 1, 'whole numbers', 'variables-and-types'],
    ['print(input())', 1, 'Count the lines', 'variables-input-output'],
    ['a = [1]\nprint(a[1])', 2, 'start at 0', 'lists-of-values'],
    ['a = {}\nprint(a["x"])', 2, '`get`', 'dictionaries'],
    ['def f(a):\n    return a\nprint(f())', 3, 'parameter', 'functions-with-parameters'],
  ])('%j', async (code, line, hint, lesson) => {
    const result = (await script(code))!
    expect(result.line).toBe(line)
    expect(result.steps.join('\n')).toContain(hint)
    expect(result.lesson).toBe(lesson)
    expect(LESSONS.some((p) => p.lesson.slug === lesson)).toBe(true)
  })

  it('compares printed output line by line', async () => {
    expect((await script('print("hello, ada")', 'Hello, Ada!'))!.title).toMatch(/Very close/)
    expect((await script('print("a")\nprint("c")', 'a\nb'))!.title).toMatch(/line 2/)
    expect((await script('print("a")', 'a\nb'))!.title).toMatch(/missing/)
    expect((await script('print("a")\nprint("b")', 'a'))!.title).toMatch(/more than/)
    expect((await script('x = 1', 'a'))!.title).toMatch(/didn’t print/)
    expect(await script('print("a")', 'a')).toBeNull()
  })

  it('finds the learner’s line in a function exercise, and notices a missing return', async () => {
    const run = async (code: string) =>
      recover(
        failure(await judge(localExecutor, { signature: { fn: 'double', params: [{ name: 'n', type: 'int' }], returns: 'int' }, comparator: 'exact', timeLimitSec: 5 }, [{ input: [2], expected: 4 }], 'python', code), 'return'),
        'python',
      )
    expect(await run('def double(n):\n    return m * 2')).toMatchObject({ line: 2, lesson: 'variables-input-output' })
    expect(await run('def double(n:\n    return n')).toMatchObject({ line: 1, lesson: 'languages-and-syntax' })
    const printed = (await run('def double(n):\n    print(n * 2)'))!
    expect(printed.title).toMatch(/returned nothing/)
    expect(printed.steps[0]).toMatch(/printed something/)
    expect((await run('class Solution:\n    def double(self, n):\n        return str(n * 2)'))!.title).toMatch(/wrong type/)
    expect(await run('class Solution:\n    def double(self, n):\n        return n * 2')).toBeNull()
    expect(await run('def duble(n):\n    return n * 2')).toMatchObject({ line: null, title: expect.stringContaining('double') })
  })
})

describe.skipIf(!python)('specific advice', () => {
  it.each([
    ['n = 5\nn()', 'can’t be called'],
    ['n = 5\nprint(n[0])', 'can’t use [ ] on a whole number'],
    ['w = "cat"\nw[0] = "b"', 'can’t change part of text'],
    ['for i in 5:\n    print(i)', 'can’t go through a whole number'],
    ['print("a" + 1)', 'can’t combine'],
    ['print(1 + "a")', 'a whole number with text'],
    ['import numpyy', 'isn’t available'],
    ['w = "a"\nw.append("b")', 'Text can’t do `append`'],
    ['a = [1]\na.add(2)', 'A list can’t do `add`'],
  ])('%j', async (code, title) => {
    expect((await script(code))!.title).toContain(title)
  })

  it('shows the line itself', () => {
    const message = '  Line 2, in <module>\nNameError: name \'x\' is not defined'
    expect(recover({ verdict: 'Runtime Error', errorMessage: message, failed: null, answer: 'return', code: 'a = 1\n    print(x)' }, 'python')).toMatchObject({ line: 2, source: 'print(x)' })
  })
})

describe('endless loops', () => {
  it.each([
    ['i = 0\nwhile i < 5:\n    print(i)', { line: 2, names: ['i'] }],
    ['while True:\n    pass', { line: 1, names: [] }],
    ['i = 0\nwhile i < 5:\n    # i += 1\n    x = i == 3', { line: 2, names: ['i'] }],
  ])('finds %j', (code, expected) => {
    expect(stuckLoop(code)).toEqual(expected)
  })
  it.each([
    'i = 0\nwhile i < 5:\n    i += 1',
    'i = 0\nwhile i < 5:\n    i = i + 1',
    'a, b = 1, 2\nwhile b:\n    a, b = b, a % b',
    'while True:\n    if done:\n        break',
    'while items:\n    items.pop()',
    'while left < right:\n    if x:\n        right -= 1',
    'while node:\n    node = node.next',
    'while node.next:\n    node.next = None',
    'while q and ready(q):\n    pass',
  ])('leaves %j alone', (code) => {
    expect(stuckLoop(code)).toBeNull()
  })
  it('names the loop when time runs out', () => {
    const r = recover({ verdict: 'Time Limit Exceeded', errorMessage: null, failed: null, answer: 'print', code: 'i = 0\nwhile i < 5:\n    print(i)' }, 'python')!
    expect(r).toMatchObject({ title: 'This loop never ends', line: 2, source: 'while i < 5:' })
  })
})

describe('error lines', () => {
  it('uses the deepest line of the learner’s code', () => {
    expect(errorLine('  File "main.py", line 5, in <module>\n  File "main.py", line 2, in f\nNameError: x')).toBe(2)
    expect(errorLine('  Line 3, in twoSum\nKeyError: 1')).toBe(3)
    expect(errorLine('ValueError: Line 9 is bad')).toBeNull()
    expect(errorLine(null)).toBeNull()
  })
})
