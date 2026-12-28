import type { LessonDefinition } from './types.ts'

/** The last stop before the problem library, where code is a method that gets called rather than a script. */
export const scriptsToFunctions: LessonDefinition = {
  slug: 'scripts-to-functions',
  title: 'From lessons to the problem editor',
  minutes: 12,
  objectives: [
    'Turn a script that uses input and print into a function that takes parameters and returns a result.',
    'Read the `class Solution` code that every library problem starts with.',
    'Solve a task in the same form the problem library uses.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'Two ways to ask for the same program',
      body: 'Your first lessons used **scripts**: programs that read with input() and show an answer with print(). Later you wrote **functions** that receive values and return a result.\n\nThe problem library always asks for a function. The thinking is the same as before. Only the way values arrive and the way your answer leaves are different.',
    },
    {
      kind: 'code',
      title: 'As a script',
      code: 'price = int(input())\nquantity = int(input())\nprint(price * quantity)',
      input: '5\n3',
      output: '15',
      notes: ['The program fetches its own values with `input()`.', 'The answer leaves the program as printed text.'],
    },
    {
      kind: 'code',
      title: 'As the problem library asks for it',
      code: 'class Solution:\n    def orderCost(self, price, quantity):\n        return price * quantity\n\n# Bytepath does this part for you:\nprint(Solution().orderCost(5, 3))',
      output: '15',
      notes: [
        '`class Solution:` is a container that holds your function. Leave this line as it is.',
        '`self` is required on functions inside a class. You can ignore it; never pass a value for it yourself.',
        '`price` and `quantity` already hold their values when your code starts, so there is no `input()`.',
        '`return` hands your answer back. Bytepath calls your function and compares what it returned.',
      ],
    },
    {
      kind: 'text',
      title: 'What changes, side by side',
      body: '- `input()` becomes a **parameter**. The value is already there.\n- `print(answer)` becomes `return answer`.\n- Your code is indented one level further, because it sits inside the class.\n- You don’t call the function. Bytepath calls it once for every test case.\n\nLibrary problems also label the types, as in `def orderCost(self, price: int, quantity: int) -> int:`. Read that as “price and quantity are whole numbers, and the answer is a whole number”. The labels are notes for you. `List[int]` means a list of whole numbers.',
    },
    {
      kind: 'playground',
      title: 'See why return matters',
      body: 'The last line does what Bytepath does: it calls your function and looks at what comes back. Run it, then try the changes below.',
      code: 'class Solution:\n    def orderCost(self, price, quantity):\n        return price * quantity\n\nprint("Returned:", Solution().orderCost(5, 3))',
      output: 'Returned: 15',
      tries: [
        'Change `return price * quantity` to `print(price * quantity)`. The 15 is still displayed, but the function now returns `None`, which means “nothing”.',
        'Put `return` back, then change the 3 in the last line. The same function works for every order.',
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'printed-not-returned',
        kind: 'choice',
        prompt: 'A library problem reports “Your output: null”, but you can see the right answer under “Printed output”. What went wrong?',
        options: ['The answer was calculated incorrectly', 'The function printed the answer instead of returning it', 'The class needs a different name', 'The function needs an input() line'],
        answer: 1,
        explanation: 'null, or None in Python, means the function returned nothing. Bytepath compares the returned value, so the answer has to leave through return.',
      },
    },
    {
      kind: 'text',
      title: 'A worked example',
      body: 'Task: given a list of temperatures, return how many are below zero.\n\n- **Input:** a list called temps, passed in as a parameter.\n- **Output:** one whole number, returned.\n- **Method:** start a count at zero, look at each temperature, add one when it is below zero, return the count.\n\nThis is the counting pattern you already know. Step through it to watch the call go in and the answer come out.',
    },
    {
      kind: 'trace',
      caption: 'Bytepath calls the function, and your return value goes back to it.',
      code: 'class Solution:\n    def countFreezing(self, temps):\n        count = 0\n        for temp in temps:\n            if temp < 0:\n                count += 1\n        return count\n\nprint(Solution().countFreezing([-4, 7]))',
      steps: [
        { line: 9, note: 'Bytepath calls your function with the list `[-4, 7]`.' },
        { line: 3, note: 'temps already holds the list. The count starts at 0.', vars: { temps: '[-4, 7]', count: '0' } },
        { line: 4, note: 'The first temperature is -4.', vars: { temps: '[-4, 7]', count: '0', temp: '-4' } },
        { line: 6, note: '-4 is below zero, so the count becomes 1.', vars: { temps: '[-4, 7]', count: '1', temp: '-4' } },
        { line: 4, note: 'The next temperature is 7. It is not below zero, so the count stays 1.', vars: { temps: '[-4, 7]', count: '1', temp: '7' } },
        { line: 7, note: 'The loop is finished. return is level with for, so it runs once, after every item.', vars: { temps: '[-4, 7]', count: '1' } },
        { line: 9, note: 'The call is replaced by the returned value, 1.', output: '1' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'where-values-come-from',
        kind: 'choice',
        prompt: 'In a library problem, how does your function get the values it needs?',
        options: ['By calling input()', 'From its parameters', 'You type them in when it runs', 'By importing them'],
        answer: 1,
        explanation: 'Bytepath passes each test case’s values as arguments, so they arrive in the parameters. An input() line would find nothing to read.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'countAbove',
    params: [
      ['numbers', 'int[]'],
      ['limit', 'int'],
    ],
    returns: 'int',
    examples: [
      [[3, 8, 10], 5],
      [[1, 2], 5],
    ],
    hidden: [
      [[], 0],
      [[5, 5, 6], 5],
      [[-3, -1, 0], -2],
    ],
    solve: (numbers: number[], limit: number) => numbers.filter((n) => n > limit).length,
    instructions:
      'Complete `countAbove` so it returns how many values in `numbers` are greater than `limit`. A value equal to the limit doesn’t count, and the list may be empty.\n\nThe starter has exactly the shape you will see in the problem library. Replace `pass` with your code.',
    starter: 'class Solution:\n    def countAbove(self, numbers: List[int], limit: int) -> int:\n        # Write your solution here\n        pass\n',
    hints: [
      'numbers and limit already hold their values. You don’t need input().',
      'Use the counting pattern from the worked example, comparing each number with limit.',
      'Finish with return count, level with the for line so it runs after the whole loop.',
    ],
    solution:
      'class Solution:\n    def countAbove(self, numbers: List[int], limit: int) -> int:\n        count = 0\n        for number in numbers:\n            if number > limit:\n                count += 1\n        return count\n',
  },
  takeaways: [
    'Library problems give you values through parameters instead of input().',
    'Return the answer. Printing is only for your own checks while you debug.',
    'Leave class Solution, the function name and self as they are, and write your code inside.',
  ],
}
