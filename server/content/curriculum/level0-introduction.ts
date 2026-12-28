import type { LessonDefinition } from './types.ts'

const whatIsProgramming: LessonDefinition = {
  slug: 'what-is-programming',
  title: 'What is programming?',
  minutes: 15,
  objectives: [
    'Explain what a program is.',
    'Describe how a computer carries out instructions one at a time, from top to bottom.',
    'Explain what an algorithm is, and how it differs from a program.',
    'Write and run your first Python program.',
  ],
  sections: [
    {
      kind: 'playground',
      title: 'Run your first program',
      body: `The box below holds a small program, three lines long. Press **Run** and the computer carries out each line in turn. Whatever the program prints appears under **Output**.

You don’t need to understand every symbol yet. Run it once, then change something and run it again.`,
      code: 'print("Hello!")\nprint("Coffee and cake cost")\nprint(3 + 4)',
      output: 'Hello!\nCoffee and cake cost\n7',
      tries: [
        'Replace `Hello!` with your own name. Keep the quotation marks.',
        'Change `3` to `10`. The computer works out the new total for you.',
        'Delete one quotation mark and run it. You will see an error message, which is normal and does no harm. Press Reset to put the program back.',
      ],
    },
    {
      kind: 'text',
      title: 'Instructions a computer can follow',
      body: `A **program** is a list of instructions that a computer can carry out. Everything a computer does, from showing this page to playing a video, is the result of a program someone wrote.

Think of a recipe. It lists steps in order, and if you follow them exactly you get the dish. A program works the same way, with one big difference: a computer has no common sense. A person reading "add salt" knows roughly how much. A computer can only do exactly what it is told, so every step has to be precise.

That is what makes programming a skill. The computer is extremely fast and never gets tired, but it won't guess what you meant. Your job is to describe a task so clearly that there is nothing left to guess.`,
    },
    {
      kind: 'text',
      title: 'One step at a time',
      body: `A computer runs a program **one instruction at a time, in order, from the top down**. It finishes one line before it starts the next, and it never skips ahead on its own. This is called **sequential execution**.

Later you will learn instructions that change this order, such as repeating a step or skipping one when a condition isn't met. For now, every program you write runs straight from the first line to the last.

Step through the program below to watch this happen. The highlighted line is the one the computer is running, and the panel shows what has been printed so far.`,
    },
    {
      kind: 'trace',
      caption: 'Each print instruction writes one line of output, in the order the lines appear.',
      code: 'print("Fill the kettle")\nprint("Switch it on")\nprint("Wait for it to boil")\nprint("Pour the water")',
      steps: [
        { line: 1, note: 'The computer starts at the first line and runs it.', output: 'Fill the kettle' },
        { line: 2, note: 'Only once line 1 is finished does it move to line 2.', output: 'Switch it on' },
        { line: 3, note: 'Line 3 runs next.', output: 'Wait for it to boil' },
        { line: 4, note: 'After the last line there is nothing left to do, so the program ends.', output: 'Pour the water' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'order',
        kind: 'predict',
        prompt: 'What does this program print?',
        code: 'print("B")\nprint("A")\nprint("C")',
        options: ['A, B, C on separate lines', 'B, A, C on separate lines', 'C, A, B on separate lines', 'BAC on one line'],
        answer: 1,
        explanation:
          'Lines run in the order they are written, so "B" is printed first. The computer doesn’t sort anything unless you tell it to. Each print starts a new line, so the letters appear on three separate lines.',
      },
    },
    {
      kind: 'text',
      title: 'Algorithms',
      body: `An **algorithm** is a precise, step-by-step method for solving a problem. It has to finish after a limited number of steps, and each step has to be clear enough that anyone, or anything, could follow it.

Here is an algorithm for finding the tallest person in a line:

- Remember the first person as the tallest so far.
- Walk along the line. For each next person, if they are taller than the tallest so far, remember them instead.
- When you reach the end, the person you remember is the tallest.

Notice that this algorithm isn't written in any programming language. It is an idea, and you could carry it out yourself with a real line of people. A **program** is an algorithm written in a language a computer can run. Much of this course is about designing good algorithms; the programming language is how you express them.`,
    },
    {
      kind: 'check',
      check: {
        id: 'algorithm-language',
        kind: 'true-false',
        prompt: 'An algorithm must be written in a programming language.',
        options: ['True', 'False'],
        answer: 1,
        explanation:
          'An algorithm is a method, and it can be written in plain English, drawn as a diagram, or carried out by hand. It becomes a program when you write it in a programming language.',
      },
    },
    {
      kind: 'code',
      title: 'Your first Python program',
      code: 'print("Hello, world!")',
      output: 'Hello, world!',
      notes: [
        '`print` is a built-in instruction that writes something to the output, followed by a new line.',
        'The parentheses hold what you want printed.',
        'Text goes inside quotation marks. Without them, Python would try to read `Hello` as an instruction, and fail.',
        'Python prints the text exactly as written, without the quotation marks.',
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'quotes',
        kind: 'choice',
        prompt: 'Why is "Hello, world!" written inside quotation marks?',
        options: [
          'To make the output bold',
          'To tell Python it is text to use as it is, not an instruction',
          'Because print only works with one word',
          'Quotation marks are optional decoration',
        ],
        answer: 1,
        explanation:
          'Quotation marks mark the start and end of a piece of text, which programmers call a string. Python uses the text as it is instead of trying to run it as an instruction.',
      },
    },
  ],
  exercise: {
    kind: 'output',
    instructions: `Write a program that prints these two lines, in this order:

\`Hello, Bytepath!\`

\`I am learning to code.\`

The first line is already done for you. The text must match exactly, including capital letters and punctuation.`,
    starter: '# Print the two lines, in order.\nprint("Hello, Bytepath!")\n',
    hints: [
      'Each print writes one line, so you need a second print below the first one.',
      'Check the punctuation: the second line ends with a full stop.',
    ],
    solution: 'print("Hello, Bytepath!")\nprint("I am learning to code.")\n',
    cases: [{ stdin: '', stdout: 'Hello, Bytepath!\nI am learning to code.', sample: true }],
  },
  takeaways: [
    'A program is a list of precise instructions for a computer.',
    'A computer runs instructions one at a time, from top to bottom, unless told otherwise.',
    'An algorithm is a step-by-step method for solving a problem; a program is an algorithm written in a programming language.',
    '`print(...)` writes a line of output, and text goes inside quotation marks.',
  ],
}

const languagesAndSyntax: LessonDefinition = {
  slug: 'languages-and-syntax',
  title: 'Programming languages and syntax',
  minutes: 18,
  objectives: [
    'Explain why programming languages exist and how Python runs your code.',
    'Recognise a syntax error and read the message Python gives you.',
    'Tell the difference between an expression and a statement.',
    'Use Python’s arithmetic operators, and predict the order they are applied in.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'Why we need programming languages',
      body: `A computer’s processor only understands **machine code**: long sequences of numbers, each standing for a tiny operation such as "add these two values". Writing programs that way is possible, but slow and very easy to get wrong.

A **programming language** lets you write instructions in a form people can read, which is then translated into something the computer can run. Python, Java, C++ and JavaScript are all programming languages. They differ in style and in what they are best at, but the ideas you learn in this course apply to all of them.

Python is run by a program called an **interpreter**. It reads your code and carries it out, line by line. Languages such as Java and C++ are usually **compiled** instead: the whole program is translated into machine code first, and that translation is what runs.`,
    },
    {
      kind: 'text',
      title: 'Syntax: the grammar of code',
      body: `Every language has **syntax**: rules about how instructions must be written. In English, "the kettle switch on" is understandable even though the grammar is wrong. Python is far stricter. If a quotation mark or bracket is missing, it can’t work out what you meant, so it stops and reports a **syntax error** without running anything.

Syntax errors are normal, even for experienced programmers. The trick is to read the message: it tells you the line number and usually what is missing.`,
    },
    {
      kind: 'code',
      title: 'A syntax error',
      code: 'print("Hello)',
      output: 'File "main.py", line 1\n    print("Hello)\n          ^\nSyntaxError: unterminated string literal (detected at line 1)',
      notes: [
        'The closing quotation mark is missing, so Python can’t tell where the text ends.',
        'The message names the line and points at the problem with `^`.',
        '"String literal" is Python’s name for text written in quotation marks. "Unterminated" means it never ends.',
        'Adding the missing `"` before the closing bracket fixes it.',
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'which-error',
        kind: 'choice',
        prompt: 'Which of these lines contains a syntax error?',
        options: ['print("Ready")', 'print(2 + 2)', 'print("Done"', 'print("3 + 4")'],
        answer: 2,
        explanation:
          '`print("Done"` opens a bracket but never closes it. `print("3 + 4")` is fine: it prints the text "3 + 4" rather than doing the sum, because it is in quotation marks.',
      },
    },
    {
      kind: 'text',
      title: 'Expressions and statements',
      body: `An **expression** is a piece of code that produces a value. \`2 + 3\` is an expression whose value is \`5\`. \`"Hi"\` is an expression too: its value is the text Hi.

A **statement** is a complete instruction that does something. \`print(2 + 3)\` is a statement: it tells Python to work out the value of the expression \`2 + 3\` and then print it. A program is a sequence of statements, and expressions are the parts inside them that compute values.

Python’s arithmetic operators are:

- \`+\` add and \`-\` subtract
- \`*\` multiply and \`/\` divide, which always gives a decimal number: \`10 / 4\` is \`2.5\`
- \`//\` whole-number division, which drops the remainder: \`7 // 2\` is \`3\`
- \`%\` remainder: \`7 % 2\` is \`1\`
- \`**\` power: \`2 ** 3\` is \`8\`

As in mathematics, \`**\` is applied first, then \`*\`, \`/\`, \`//\` and \`%\`, then \`+\` and \`-\`. Brackets change the order.`,
    },
    {
      kind: 'expression',
      caption: 'Python works out an expression one operation at a time, following the order above.',
      steps: [
        { expression: '2 + 3 * 4 ** 2', note: 'The power is applied first.' },
        { expression: '2 + 3 * 16', note: '4 ** 2 became 16. Multiplication comes before addition.' },
        { expression: '2 + 48', note: '3 * 16 became 48. Only the addition is left.' },
        { expression: '50', note: 'A single value remains: the value of the whole expression.' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'floor-division',
        kind: 'predict',
        prompt: 'What does this print?',
        code: 'print(17 // 5)\nprint(17 % 5)',
        options: ['3.4 and 2', '3 and 2', '3 and 3.4', '4 and 2'],
        answer: 1,
        explanation: '5 fits into 17 three whole times (15), so `17 // 5` is 3. The 2 left over is the remainder, `17 % 5`.',
      },
    },
    {
      kind: 'check',
      check: {
        id: 'precedence',
        kind: 'predict',
        prompt: 'What does this print?',
        code: 'print((2 + 3) * 4)',
        options: ['14', '20', '24', '(2 + 3) * 4'],
        answer: 1,
        explanation: 'Brackets are worked out first, so 2 + 3 becomes 5, and 5 * 4 is 20. Without the brackets the answer would be 14.',
      },
    },
  ],
  exercise: {
    kind: 'output',
    instructions: `Let Python do the arithmetic. Print two lines:

- How many minutes there are in one week (60 minutes an hour, 24 hours a day, 7 days).
- What is left over when 100 sweets are shared equally between 7 children.

Write each one as an expression inside \`print(...)\` instead of working it out yourself.`,
    starter: '# Minutes in one week\nprint()\n\n# Sweets left over\nprint()\n',
    hints: [
      'Multiply the three numbers together: `60 * 24 * 7`.',
      'The amount left over after sharing is the remainder, which the `%` operator gives you.',
    ],
    solution: 'print(60 * 24 * 7)\nprint(100 % 7)\n',
    cases: [{ stdin: '', stdout: '10080\n2', sample: true }],
  },
  takeaways: [
    'Programming languages let people write instructions that are then translated for the computer; Python is run by an interpreter.',
    'Syntax is the set of rules code must follow. A syntax error stops the program before it runs, and its message points to the line.',
    'An expression produces a value; a statement is a complete instruction.',
    '`/` gives a decimal, `//` drops the remainder, `%` gives the remainder, and `**` raises to a power.',
  ],
}

const variablesAndIo: LessonDefinition = {
  slug: 'variables-input-output',
  title: 'Variables, input and output',
  minutes: 20,
  objectives: [
    'Store values in variables, and update them.',
    'Read what the user types with `input()`.',
    'Convert text to a number with `int()`, and explain why it is needed.',
    'Print text and values together.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'Variables',
      body: `A **variable** is a name that refers to a value, so you can use the value later. You create one with \`=\`:

- \`score = 10\` makes the name \`score\` refer to the value 10.

In Python, \`=\` means **assign**, not "is equal to". It is an instruction: work out the value on the right, then make the name on the left refer to it. That is why \`score = score + 5\` makes sense in code even though it would be nonsense in a maths lesson: it takes the current value of \`score\`, adds 5, and stores the result back in \`score\`.

Variable names can contain letters, digits and underscores, but can’t start with a digit. Choose names that describe the value, such as \`total_price\` rather than \`x\`.`,
    },
    {
      kind: 'trace',
      caption: 'Watch the variables on the right change as each line runs.',
      code: 'score = 10\nscore = score + 5\nname = "Ada"\nprint(name, score)',
      steps: [
        { line: 1, note: 'The name score now refers to 10.', vars: { score: '10' } },
        { line: 2, note: 'The right side is worked out first: 10 + 5 is 15. Then score is updated.', vars: { score: '15' } },
        { line: 3, note: 'A second variable holds some text.', vars: { score: '15', name: '"Ada"' } },
        {
          line: 4,
          note: 'print can take several values separated by commas. It prints them with a space between.',
          vars: { score: '15', name: '"Ada"' },
          output: 'Ada 15',
        },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'reassign',
        kind: 'predict',
        prompt: 'What does this print?',
        code: 'x = 4\nx = x * 2\nx = x + 1\nprint(x)',
        options: ['4', '8', '9', 'x'],
        answer: 2,
        explanation: 'x starts as 4, becomes 4 * 2 = 8, then 8 + 1 = 9. `print(x)` prints the value x refers to, not the letter x.',
      },
    },
    {
      kind: 'text',
      title: 'Reading input',
      body: `Programs become useful when they can work with information they didn’t know in advance. \`input()\` pauses the program, waits for the user to type a line, and gives back what they typed:

- \`name = input()\` stores the typed line in \`name\`.

\`input()\` **always gives back text**, even when the user types digits. The text \`"17"\` and the number \`17\` are different kinds of value: you can’t do arithmetic with text. To turn text into a whole number, wrap it in \`int()\`, as in \`age = int(input())\`.

You may see \`input("What is your name? ")\` in other tutorials: the text in the brackets is printed as a prompt before waiting. In these exercises, leave the brackets empty, because a prompt would become part of your output and the checker would see extra text.`,
    },
    {
      kind: 'code',
      title: 'Reading a number',
      code: 'age = int(input())\nprint("Next year you will be", age + 1)',
      input: '17',
      output: 'Next year you will be 18',
      notes: [
        '`input()` waits for a line and gives back the text "17".',
        '`int(...)` turns that text into the number 17, so arithmetic works.',
        '`age + 1` is an expression with the value 18.',
        'print puts a space between the text and the number.',
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'input-type',
        kind: 'predict',
        prompt: 'The user types 5 and presses Enter. What does this print?',
        code: 'n = input()\nprint(n + n)',
        options: ['10', '55', 'n + n', 'An error'],
        answer: 1,
        explanation:
          '`input()` returns the text "5", not the number 5. Using + on two pieces of text joins them, so the result is "55". `int(input())` would make it 10.',
      },
    },
    {
      kind: 'text',
      title: 'Printing text and values together',
      body: `You have seen that \`print\` accepts several values separated by commas. An **f-string** gives you more control. Put \`f\` before the opening quotation mark, then write variable names in curly brackets wherever their values should appear:

- \`print(f"Hello, {name}!")\` prints Hello, Ada! when \`name\` is \`"Ada"\`.

Unlike commas, an f-string doesn’t add spaces, so you decide exactly where they go. You can put whole expressions in the brackets too: \`f"{age + 1}"\`.`,
    },
    {
      kind: 'check',
      check: {
        id: 'fstring',
        kind: 'predict',
        prompt: 'What does this print?',
        code: 'item = "tea"\ncups = 3\nprint(f"{cups} cups of {item}")',
        options: ['{cups} cups of {item}', '3 cups of tea', '3cups oftea', 'cups cups of item'],
        answer: 1,
        explanation: 'The f before the quotation mark makes Python replace each `{...}` with the value inside. Spaces are kept exactly as written.',
      },
    },
  ],
  exercise: {
    kind: 'output',
    instructions: `Write a program that reads two lines: a person’s name, then their age as a whole number. Print exactly two lines:

\`Hello, NAME!\`

\`Next year you will be AGE.\`

where NAME is the name and AGE is one more than the age. For the input \`Ada\` and \`36\` the output is \`Hello, Ada!\` and \`Next year you will be 37.\` Your program is tested with several different people.`,
    starter: 'name = input()\nage = int(input())\n\n# Print the two lines here.\n',
    hints: [
      'An f-string such as `f"Hello, {name}!"` gives you exact control over spaces and punctuation.',
      'Put the arithmetic inside the curly brackets: `{age + 1}`.',
      'Call `input()` with nothing in the brackets, or the prompt text will be part of your output.',
    ],
    solution: 'name = input()\nage = int(input())\nprint(f"Hello, {name}!")\nprint(f"Next year you will be {age + 1}.")\n',
    cases: [
      { stdin: 'Ada\n36\n', stdout: 'Hello, Ada!\nNext year you will be 37.', sample: true },
      { stdin: 'Sam\n9\n', stdout: 'Hello, Sam!\nNext year you will be 10.', sample: false },
      { stdin: 'Lin\n0\n', stdout: 'Hello, Lin!\nNext year you will be 1.', sample: false },
      { stdin: 'Mary Jane\n104\n', stdout: 'Hello, Mary Jane!\nNext year you will be 105.', sample: false },
    ],
  },
  takeaways: [
    'A variable is a name for a value. `=` assigns: the right side is worked out first, then stored under the name on the left.',
    '`input()` waits for a line of text and always returns text.',
    '`int(...)` converts text such as "17" into a number you can do arithmetic with.',
    'f-strings, such as `f"Hello, {name}!"`, place values exactly where you want them in a line.',
  ],
}

export const INTRODUCTION_LESSONS = [whatIsProgramming, languagesAndSyntax, variablesAndIo]
