import type { CaseResult, Language, Verdict } from '../../shared/types'

/** What to do after a failed run, in words a first-time programmer can act on. */
export interface Recovery {
  title: string
  steps: string[]
  /** The line of the learner's code the error points to. */
  line: number | null
  /** What that line says, so it can be shown next to the advice. */
  source: string | null
  /** Slug of the lesson that teaches this. */
  lesson: string | null
}

export interface Failure {
  verdict: Verdict
  errorMessage: string | null
  /** The first case that didn't pass, when there is one. */
  failed: Pick<CaseResult, 'actual' | 'expected' | 'stdout'> | null
  /** Whether the code should return its answer or print it. */
  answer: 'return' | 'print' | 'any'
  /** The code that was run. */
  code?: string
}

/** The deepest line of the learner's own code mentioned in a Python error. */
export function errorLine(message: string | null): number | null {
  const lines = [...(message ?? '').matchAll(/^\s*(?:File "main\.py", line|Line) (\d+)/gm)]
  const last = lines.at(-1)
  return last ? Number(last[1]) : null
}

/** The line to mark in the editor after a failed run: where the error is, or the loop that never ends. */
export const lineToMark = (result: { verdict: Verdict; errorMessage: string | null }, code: string) =>
  errorLine(result.errorMessage) ?? (result.verdict === 'Time Limit Exceeded' ? (stuckLoop(code)?.line ?? null) : null)

type Advice = Omit<Recovery, 'line' | 'source'>

/** Words for Python's type names. */
const KINDS: Record<string, string> = { str: 'text', int: 'a whole number', float: 'a decimal number', bool: 'True or False', list: 'a list', dict: 'a dictionary', set: 'a set', tuple: 'a tuple', NoneType: 'None (nothing)', function: 'a function' }
const kindName = (type: string | undefined) => (type && KINDS[type]) ?? `a ${type ?? 'value'}`

/** A while loop whose body never changes anything its condition looks at, which is how most endless loops happen. */
export function stuckLoop(code: string): { line: number; names: string[] } | null {
  const lines = code.split('\n')
  const indent = (text: string) => text.length - text.trimStart().length
  for (const [i, text] of lines.entries()) {
    const condition = /^\s*while\s+(.+?):\s*(#.*)?$/.exec(text)?.[1]
    if (!condition || condition.includes('(')) continue
    const names = [...new Set(condition.replace(/(["']).*?\1/g, '').match(/[A-Za-z_]\w*/g) ?? [])].filter((n) => !['and', 'or', 'not', 'in', 'is', 'True', 'False', 'None', 'len'].includes(n))
    const body: string[] = []
    for (const next of lines.slice(i + 1)) {
      if (next.trim() === '') continue
      if (indent(next) <= indent(text)) break
      body.push(next.replace(/#.*$/, ''))
    }
    const changes = (name: string) => body.some((l) => new RegExp(`\\b${name}\\b[^=<>!]*(?<![=<>!])=(?!=)|\\b${name}\\.\\w+\\(|\\bfor\\s+.*\\b${name}\\b.*\\bin\\b|\\bdel\\s+${name}\\b`).test(l))
    if (!body.some((l) => /^\s*(break|return|raise)\b|:\s*(break|return|raise)\b|\bexit\(/.test(l)) && !names.some(changes)) return { line: i + 1, names }
  }
  return null
}

function explainPython(kind: string, detail: string): Advice {
  const said = (text: string) => detail.includes(text)
  switch (kind) {
    case 'IndentationError':
    case 'TabError':
      return {
        title: 'The spaces at the start of a line are off',
        steps: [
          said('expected an indented block')
            ? 'The line above ends with a colon, so the next line must start four spaces further in.'
            : 'Lines that belong together must start at exactly the same column.',
          'Compare the start of the marked line with the lines around it.',
          'Use the Tab key to indent, and Shift+Tab to move a line back.',
        ],
        lesson: 'conditional-statements',
      }
    case 'SyntaxError': {
      const fix = said('unterminated')
        ? 'A piece of text is missing its closing quotation mark. Every " needs a partner on the same line.'
        : said('was never closed')
          ? 'An opening bracket has no closing partner. Count the ( and ) on the marked line.'
          : said('unmatched') || said('does not match')
            ? 'There is a closing bracket without a matching opening one.'
            : said("expected ':'")
              ? 'Lines starting with if, else, for, while or def must end with a colon.'
              : said("'=='")
                ? 'Use == to compare two values. A single = stores a value.'
                : said('comma')
                  ? 'Two values sit next to each other. Put a comma between them, or check for a missing quotation mark.'
                  : 'Look for a missing quotation mark, bracket or colon.'
      return {
        title: 'Python couldn’t read a line',
        steps: [fix, 'If the marked line looks right, check the end of the line above it.', 'Fix one thing, then run again.'],
        lesson: 'languages-and-syntax',
      }
    }
    case 'NameError':
    case 'UnboundLocalError': {
      const name = /name '([^']+)'/.exec(detail)?.[1] ?? /variable '([^']+)'/.exec(detail)?.[1]
      const meant = /Did you mean: '([^']+)'/.exec(detail)?.[1]
      const shown = name ? `\`${name}\`` : 'this name'
      const capital = name && { true: 'True', false: 'False', none: 'None' }[name.toLowerCase()]
      return {
        title: `Python doesn’t know ${shown} yet`,
        steps: [
          capital
            ? `Write \`${capital}\` with a capital letter.`
            : meant
              ? `Check the spelling. You may have meant \`${meant}\`.`
              : 'Check the spelling. Capital letters count, so `Name` and `name` are different.',
          `If ${shown} is a variable, give it a value on an earlier line.`,
          `If ${shown} is meant to be text, put quotation marks around it.`,
        ],
        lesson: 'variables-input-output',
      }
    }
    case 'TypeError':
      if (said('NoneType')) {
        return {
          title: 'A value is None, which means “nothing”',
          steps: ['Find where that value was made.', 'If it came from a function, check that the function uses return, not print.'],
          lesson: 'functions',
        }
      }
      if (said('not callable')) {
        return {
          title: `You used ( ) on ${kindName(/'(\w+)' object/.exec(detail)?.[1])}, which can’t be called`,
          steps: ['Round brackets after a name mean “run this function”. To read an item from a list, use square brackets: `items[0]`.', 'Check that you haven’t named a variable after a function, such as `print`, `sum` or `list`.'],
          lesson: 'functions',
        }
      }
      if (said('not subscriptable') || said('does not support item assignment')) {
        const kind = kindName(/'(\w+)' object/.exec(detail)?.[1])
        return {
          title: said('assignment') ? `You can’t change part of ${kind}` : `You can’t use [ ] on ${kind}`,
          steps: [said('assignment') ? 'Text never changes in place. Build a new piece of text instead, or work on a list.' : 'Square brackets read an item from a list, text or dictionary. Check what the name before the [ really holds.', 'Print that variable on the line before to see its value.'],
          lesson: 'lists-of-values',
        }
      }
      if (said('not iterable')) {
        return {
          title: `A loop can’t go through ${kindName(/'(\w+)' object/.exec(detail)?.[1])}`,
          steps: ['`for` needs a list, text, dictionary or range.', 'To repeat something n times, write `for i in range(n):`.'],
          lesson: 'looping-through-lists',
        }
      }
      if (said('argument')) {
        return {
          title: 'The function got the wrong number of values',
          steps: ['Compare the call with the def line. Each parameter needs one value.', 'Check for a missing or extra comma.'],
          lesson: 'functions-with-parameters',
        }
      }
      const pair = /: '(\w+)' and '(\w+)'/.exec(detail) ?? /(?<=can only concatenate )(\w+) \(not "(\w+)"\)/.exec(detail)
      return {
        title: pair ? `Python can’t combine ${kindName(pair[1])} with ${kindName(pair[2])}` : 'Two kinds of value don’t fit together',
        steps: [
          'Check whether one value is text and the other a number.',
          'input() always gives text. Wrap it in int() before doing arithmetic.',
          'To join a number to text, wrap the number in str().',
        ],
        lesson: 'variables-and-types',
      }
    case 'ValueError':
      return {
        title: 'A value couldn’t be converted',
        steps: ['The quoted part of the error is the value Python received.', 'int() only accepts whole numbers. It can’t read words, empty text or 3.5.', 'Check that you read the input in the right order.'],
        lesson: 'variables-and-types',
      }
    case 'EOFError':
      return {
        title: 'The program asked for more input than there is',
        steps: ['Count the lines in the example input. You need one input() for each line.', 'In a function exercise, use the parameters instead of input().'],
        lesson: 'variables-input-output',
      }
    case 'IndexError':
      return {
        title: 'That position doesn’t exist in the list or text',
        steps: ['Positions start at 0, so the last one is the length minus 1.', 'Check what happens when the list or text is empty.'],
        lesson: 'lists-of-values',
      }
    case 'KeyError':
      return {
        title: 'That key isn’t in the dictionary',
        steps: ['The error shows the key Python looked for.', 'Check that the key is there with `in`, or use `get` with a fallback value.'],
        lesson: 'dictionaries',
      }
    case 'ZeroDivisionError':
      return {
        title: 'The program divided by zero',
        steps: ['Work out how the number after / or % became 0.', 'Handle that case with an if before dividing.'],
        lesson: 'number-operations',
      }
    case 'RecursionError':
      return {
        title: 'A function kept calling itself',
        steps: ['Check that it has a case that returns without calling itself.', 'Check that each call moves closer to that case.'],
        lesson: null,
      }
    case 'ModuleNotFoundError':
    case 'ImportError':
      return {
        title: 'That module isn’t available here',
        steps: ['Check the spelling of the name after import.', 'Only modules that come with Python work on Bytepath, such as `math`, `random` and `collections`.', 'No lesson or problem needs anything else, so you can solve this without it.'],
        lesson: null,
      }
    case 'MemoryError':
      return {
        title: 'The program used too much memory',
        steps: ['Look for a loop that keeps adding to a list or to text without ever stopping.', 'Check that you don’t store more than the task needs.'],
        lesson: null,
      }
    case 'AttributeError': {
      const [, type, name] = /'(\w+)' object has no attribute '(\w+)'/.exec(detail) ?? []
      const instead = type === 'str' && name === 'append' ? 'Text has no append. Join text with +, or use a list.' : type === 'list' && (name === 'add' || name === 'push') ? 'Lists use `append` to add an item.' : type === 'set' && name === 'append' ? 'Sets use `add` to add an item.' : type === 'dict' && (name === 'append' || name === 'add') ? 'Add to a dictionary with `data[key] = value`.' : type === 'list' && name === 'length' ? 'Use `len(items)` for the number of items.' : null
      if (instead) return { title: `${kindName(type).replace(/^a /, 'A ').replace(/^t/, 'T')} can’t do \`${name}\``, steps: [instead, 'Check what kind of value comes before the dot.'], lesson: type === 'dict' ? 'dictionaries' : 'lists-of-values' }
      return {
        title: 'That value doesn’t have what you asked for',
        steps: ['Check the spelling after the dot.', 'Check what kind of value comes before the dot. `None` usually means a function forgot to return.'],
        lesson: null,
      }
    }
    default:
      return {
        title: 'Your program stopped partway through',
        steps: ['Read the last line of the error first. It names the problem.', 'Go to the marked line and check what each variable holds at that point.'],
        lesson: 'debugging-small-cases',
      }
  }
}

const squash = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/** Finds the first difference, so nobody has to compare two blocks character by character. */
function explainOutput({ actual, expected }: { actual: string; expected: string }): Advice {
  const got = actual.split('\n')
  const want = expected.split('\n')
  const at = want.findIndex((line, i) => line !== got[i])
  const debug = 'debugging-small-cases'
  if (at === -1) {
    return {
      title: 'Your program prints more than it should',
      steps: [`The first ${want.length === 1 ? 'line is' : `${want.length} lines are`} right. Remove what is printed after that.`, 'Check for a print left inside a loop.'],
      lesson: debug,
    }
  }
  if (got[at] === undefined) {
    return {
      title: 'Some output is missing',
      steps: [`The first missing line is \`${want[at]}\`.`, 'Check that you have a print for it, and that the program reaches that print.'],
      lesson: debug,
    }
  }
  if (squash(got[at]) === squash(want[at]!)) {
    return {
      title: 'Very close: check capitals, spaces and punctuation',
      steps: [
        `On line ${at + 1}, compare capital letters, spaces and punctuation one by one.`,
        `Expected \`${want[at]}\`, but your program printed \`${got[at] || ' '}\`.`,
      ],
      lesson: null,
    }
  }
  return {
    title: `Output line ${at + 1} is the first that differs`,
    steps: [
      `Expected \`${want[at]}\`, but your program printed \`${got[at] || ' '}\`.`,
      'Find the print that wrote it, then work backwards: which value is wrong, and where was it set?',
      'Follow the example input through your code by hand.',
    ],
    lesson: debug,
  }
}

function explainReturn({ actual, expected, stdout }: { actual: string; expected: string; stdout: string }): Advice {
  if (actual === 'null' && expected !== 'null') {
    return {
      title: 'Your function returned nothing',
      steps: [
        stdout ? 'It printed something, but only the returned value is checked. Change print(...) to return ....' : 'Add a return with your answer. A function without one gives back nothing.',
        'If you already have a return, check that this input really reaches it.',
      ],
      lesson: 'functions',
    }
  }
  if (actual === JSON.stringify(expected)) {
    return { title: 'The right value, as the wrong type', steps: ['You returned text, but a number or other value was expected.', 'Remove the quotation marks or the conversion to text.'], lesson: 'variables-and-types' }
  }
  return {
    title: 'The code runs, but this answer is different',
    steps: [
      'Take the input shown and work out the expected answer by hand.',
      'Follow your code with the same input, writing down each variable as it changes.',
      'The first value that surprises you is where the mistake is.',
    ],
    lesson: 'debugging-small-cases',
  }
}

export function recover(failure: Failure, language: Language): Recovery | null {
  const advice = advise(failure, language)
  if (!advice) return null
  const source = advice.line === null ? null : (failure.code?.split('\n')[advice.line - 1]?.trim() ?? null)
  return { ...advice, source: source || null }
}

function advise(failure: Failure, language: Language): Omit<Recovery, 'source'> | null {
  const { verdict, errorMessage, failed, answer } = failure
  if (verdict === 'Accepted') return null
  const line = language === 'python' ? errorLine(errorMessage) : null

  if (verdict === 'Time Limit Exceeded') {
    const stuck = language === 'python' ? stuckLoop(failure.code ?? '') : null
    if (stuck) {
      const names = stuck.names.map((n) => `\`${n}\``).join(' or ')
      return {
        title: 'This loop never ends',
        steps: [
          names ? `The loop keeps going while its condition is true, and nothing inside it changes ${names}.` : 'Its condition is always true, and nothing inside it stops the loop.',
          names ? `Change ${stuck.names.length === 1 ? names : 'one of them'} inside the loop, indented level with the other lines in it.` : 'Add a `break` for when the work is done, or give the loop a condition that becomes false.',
          'Follow the first two rounds by hand to check that it gets closer to stopping.',
        ],
        line: stuck.line,
        lesson: 'while-loops',
      }
    }
    return {
      title: 'Your code didn’t finish in time',
      steps: [
        'Look at each while loop. Something inside it must eventually make its condition false.',
        ...(answer === 'print' ? ['Check that you don’t call input() more often than there are lines of input.'] : ['If every loop does end, look for repeated work that a set or dictionary could avoid.']),
        'Try the smallest input you can and follow the loop by hand.',
      ],
      line,
      lesson: 'while-loops',
    }
  }
  if (verdict === 'Wrong Answer') {
    if (!failed || failed.actual === null) return null
    const { actual, expected, stdout } = failed
    if (answer === 'print') {
      if (actual) return { ...explainOutput({ actual, expected }), line }
      return { title: 'Your program didn’t print anything', steps: ['The answer has to be shown with print(...).', 'If you have a print, check that the program reaches it.'], line, lesson: 'variables-input-output' }
    }
    // Returned values are compared as JSON, which every language produces the same way.
    const advice = explainReturn({ actual, expected, stdout })
    return language === 'python' ? { ...advice, line } : { ...advice, line, lesson: null }
  }
  if (language !== 'python') {
    return {
      title: verdict === 'Compilation Error' ? 'The compiler couldn’t read your code' : 'Your program stopped partway through',
      steps: ['Start with the first error. Later ones are often caused by it.', 'Go to the line it names, and check the line above as well.'],
      line,
      lesson: null,
    }
  }
  if (errorMessage?.includes('Output limit exceeded')) {
    return { title: 'Your program printed far too much', steps: ['This usually means a print inside a loop that never ends.', 'Check what should make the loop stop.'], line, lesson: 'while-loops' }
  }
  const found = [...(errorMessage ?? '').matchAll(/^(\w*(?:Error|Exception))(?:: (.*))?$/gm)].at(-1)
  if (!found) {
    return {
      title: 'Your program ended without saying why',
      steps: ['Run it once more, in case it was a passing problem.', 'If it happens again, undo your last change and add it back a piece at a time.'],
      line,
      lesson: null,
    }
  }
  return { ...explainPython(found[1]!, found[2] ?? ''), line }
}
