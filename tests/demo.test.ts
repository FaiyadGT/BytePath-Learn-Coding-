import { describe, expect, it } from 'vitest'
import { runPlayground } from '../server/execution/script.ts'
import { type DemoProgram, demoName, greetProgram, lapsProgram, weatherProgram, welcomeProgram } from '../src/lib/demo-programs.ts'
import { WARM_UPS, warmUpsFor } from '../src/lib/warm-ups.ts'
import { localExecutor, python } from './local-python.ts'

describe.skipIf(!python)('programs on public pages', () => {
  it.each<[string, DemoProgram]>([
    ['greeting', greetProgram('Ada')],
    ['empty name', greetProgram('')],
    ['awkward name', greetProgram('"\\n\n{Zoë}\'')],
    ...[-5, 14, 15, 35].map((n) => [`${n} degrees`, weatherProgram(n)] as [string, DemoProgram]),
    ...[1, 4].map((n) => [`${n} laps`, lapsProgram(n)] as [string, DemoProgram]),
    ...[0, 11, 12, 17, 18, 23].map((n) => [`hour ${n}`, welcomeProgram(n)] as [string, DemoProgram]),
  ])('%s shows what Python prints', async (_label, program) => {
    const claimed = program.steps.flatMap((s) => (s.output === undefined ? [] : [s.output])).join('\n')
    expect(await runPlayground(localExecutor, program.code.join('\n'), '')).toEqual({ status: 'ok', output: claimed, errorMessage: null })
    expect(program.steps.every((s) => s.line >= 1 && s.line <= program.code.length)).toBe(true)
  })

  it('keeps names short and on one line', () => {
    expect(demoName('a"b\\c\nd')).toBe('abcd')
    expect(demoName('x'.repeat(50))).toHaveLength(20)
  })
})

describe('warm-ups', () => {
  it.skipIf(!python).each(WARM_UPS)('$code', async ({ code, options, answer }) => {
    expect(new Set(options).size).toBe(options.length)
    expect((await runPlayground(localExecutor, code, '')).output).toBe(options[answer])
  })

  it('only asks about what has been taught, and changes daily', () => {
    const monday = new Date(2027, 0, 4, 12)
    const tuesday = new Date(2027, 0, 5, 12)
    expect(warmUpsFor(0, false, monday).every((w) => w.after === 0)).toBe(true)
    expect(warmUpsFor(0, false, monday)[0]).not.toBe(warmUpsFor(0, false, tuesday)[0])
    expect(warmUpsFor(0, true, monday)).toHaveLength(WARM_UPS.length)
  })
})
