/** Small programs shown on public pages. Their output is worked out here, and the tests check it against real Python. */
export interface DemoProgram {
  code: string[]
  /** The lines that run, in order. `line` is 1-based. */
  steps: { line: number; output?: string }[]
}

/** Keeps typed text on one line and inside its quotation marks. */
export const demoName = (raw: string) => raw.replace(/["\\\p{Cc}]/gu, '').slice(0, 20)

export function greetProgram(name: string, closing = 'You just gave a computer instructions.'): DemoProgram {
  const safe = demoName(name)
  return {
    code: [`name = "${safe}"`, 'print("Hello, " + name + "!")', `print("${closing}")`],
    steps: [{ line: 1 }, { line: 2, output: `Hello, ${safe}!` }, { line: 3, output: closing }],
  }
}

export function weatherProgram(degrees: number): DemoProgram {
  const cold = degrees < 15
  return {
    code: [`degrees = ${degrees}`, 'if degrees < 15:', '    print("Take a coat.")', 'else:', '    print("No coat today.")'],
    steps: [{ line: 1 }, { line: 2 }, cold ? { line: 3, output: 'Take a coat.' } : { line: 5, output: 'No coat today.' }],
  }
}

export function lapsProgram(laps: number): DemoProgram {
  return {
    code: [`laps = ${laps}`, 'for lap in range(1, laps + 1):', '    print("Lap", lap)', 'print("Finished!")'],
    steps: [
      { line: 1 },
      ...Array.from({ length: laps }, (_, i) => [{ line: 2 }, { line: 3, output: `Lap ${i + 1}` }]).flat(),
      { line: 4, output: 'Finished!' },
    ],
  }
}

export function welcomeProgram(hour: number): DemoProgram {
  const branch =
    hour < 12
      ? [{ line: 3, output: 'Good morning!' }]
      : [{ line: 4 }, hour < 18 ? { line: 5, output: 'Good afternoon!' } : { line: 7, output: 'Good evening!' }]
  return {
    code: [
      `hour = ${hour}`,
      'if hour < 12:',
      '    print("Good morning!")',
      'elif hour < 18:',
      '    print("Good afternoon!")',
      'else:',
      '    print("Good evening!")',
      'print("Welcome back.")',
    ],
    steps: [{ line: 1 }, { line: 2 }, ...branch, { line: 8, output: 'Welcome back.' }],
  }
}
