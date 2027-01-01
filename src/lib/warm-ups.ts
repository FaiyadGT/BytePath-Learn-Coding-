/** Tiny programs to predict on the dashboard. The tests check every answer against real Python. */
export interface WarmUp {
  code: string
  options: string[]
  answer: number
  why: string
  /** Beginner lessons to have finished first, so nobody is quizzed on something new. */
  after: number
}

export const WARM_UPS: WarmUp[] = [
  { after: 0, code: 'print("Hi")\nprint("there")', options: ['Hi there', 'Hi\nthere', 'Hithere'], answer: 1, why: 'Each print starts a new line.' },
  { after: 0, code: 'print(2 + 3 * 4)', options: ['20', '24', '14'], answer: 2, why: 'Multiplying happens before adding, as in maths.' },
  { after: 0, code: 'print("2" + "3")', options: ['23', '5', 'An error'], answer: 0, why: 'In quotes, 2 and 3 are text, and + joins text together.' },
  { after: 3, code: 'x = 5\nx = x + 2\nprint(x)', options: ['5', '7', '52'], answer: 1, why: 'The right side is worked out first, using the old x. Then x gets the new value.' },
  { after: 3, code: 'a = 1\nb = a\na = 9\nprint(b)', options: ['1', '9', 'a'], answer: 0, why: 'b was given the value a had at that moment. Changing a later doesn’t reach it.' },
  { after: 6, code: 'print(7 // 2, 7 % 2)', options: ['3.5 0', '3 1', '4 1'], answer: 1, why: '// drops the remainder, and % gives you only the remainder.' },
  { after: 9, code: 'age = 18\nif age > 18:\n    print("yes")\nelse:\n    print("no")', options: ['yes', 'no', 'Nothing'], answer: 1, why: '18 is not greater than 18. Using >= would include it.' },
  { after: 13, code: 'total = 0\nfor n in range(4):\n    total += n\nprint(total)', options: ['10', '4', '6'], answer: 2, why: 'range(4) gives 0, 1, 2 and 3. It stops before 4.' },
  { after: 13, code: 'n = 10\nwhile n > 3:\n    n -= 4\nprint(n)', options: ['2', '6', '3'], answer: 0, why: '10 becomes 6, then 2. Now 2 > 3 is false, so the loop ends.' },
  { after: 17, code: 'def add(a, b):\n    a + b\n\nprint(add(2, 3))', options: ['5', 'None', '2 3'], answer: 1, why: 'The sum is worked out but never returned, so the function gives back None.' },
  { after: 20, code: 'items = [3, 1, 2]\nprint(items[1])', options: ['3', '1', '2'], answer: 1, why: 'Positions start at 0, so position 1 is the second item.' },
  { after: 24, code: 'a = [1, 2]\nb = a\nb.append(3)\nprint(a)', options: ['[1, 2]', '[3]', '[1, 2, 3]'], answer: 2, why: 'a and b are two names for the same list, so both see the change.' },
  { after: 24, code: 'print(len({1, 2, 2, 3, 3}))', options: ['5', '3', '2'], answer: 1, why: 'A set keeps each value once: 1, 2 and 3.' },
  { after: 24, code: 'word = "code"\nprint(word[::-1])', options: ['edoc', 'code', 'e'], answer: 0, why: 'A step of -1 walks through the text backwards.' },
]

/** The puzzles someone is ready for, starting from a different one each day. */
export function warmUpsFor(lessonsDone: number, experienced: boolean, day = new Date()): WarmUp[] {
  const ready = WARM_UPS.filter((w) => experienced || w.after <= lessonsDone)
  const start = Math.floor((day.getTime() - day.getTimezoneOffset() * 60_000) / 86_400_000) % ready.length
  return [...ready.slice(start), ...ready.slice(0, start)]
}
