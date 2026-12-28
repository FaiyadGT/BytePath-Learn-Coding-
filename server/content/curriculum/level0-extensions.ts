import type { LessonDefinition } from './types.ts'

const numericOperations: LessonDefinition = {
  slug: 'number-operations',
  title: 'Working with numbers',
  minutes: 16,
  objectives: [
    'Use division, remainder and powers in Python expressions.',
    'Predict which operation runs first.',
    'Choose an operator that matches a quantity or pattern.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'More ways to work with numbers',
      body: 'Python provides several arithmetic operators. / gives a decimal result, // gives the whole-number quotient, and % gives the remainder. ** raises a number to a power.\n\nFor example, 17 // 5 is 3 and 17 % 5 is 2. The quotient and remainder tell you that 17 is 3 groups of 5, with 2 left over.',
    },
    {
      kind: 'expression',
      caption: 'Powers run first, then multiplication and division, then addition and subtraction.',
      steps: [
        { expression: '2 + 3 * 4 ** 2', note: 'Work out the power first.' },
        { expression: '2 + 3 * 16', note: 'Multiply next.' },
        { expression: '2 + 48', note: 'Finish with addition.' },
        { expression: '50', note: 'The expression evaluates to 50.' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'remainder',
        kind: 'predict',
        prompt: 'What does 23 % 6 evaluate to?',
        options: ['3', '4', '5', '17'],
        answer: 2,
        explanation: 'Six fits into 23 three times, using 18. The remainder is 5.',
      },
    },
    {
      kind: 'text',
      title: 'Use the operators to split a quantity',
      body: 'Whole-number division and remainder are useful together. To split a number of seconds into minutes and leftover seconds, use seconds // 60 for the minutes and seconds % 60 for the remainder.\n\nParentheses make a calculation easier to read and let you choose a different order. When an expression is difficult to follow, split it into named intermediate values.',
    },
  ],
  exercise: {
    kind: 'output',
    instructions: 'Read a non-negative number of seconds. Print the equivalent hours, minutes and seconds as three numbers separated by spaces.\n\nFor 3665 seconds, print 1 1 5.',
    starter: 'seconds = int(input())\n# Calculate hours, minutes and leftover seconds.\n',
    hints: [
      'There are 3600 seconds in an hour.',
      'Use // to find whole hours and % to keep the remainder.',
      'After removing hours, use // 60 for minutes and % 60 for seconds.',
    ],
    solution: 'seconds = int(input())\nhours = seconds // 3600\nminutes = seconds % 3600 // 60\nremaining = seconds % 60\nprint(hours, minutes, remaining)\n',
    cases: [
      { stdin: '3665\n', stdout: '1 1 5', sample: true },
      { stdin: '59\n', stdout: '0 0 59', sample: false },
      { stdin: '3600\n', stdout: '1 0 0', sample: false },
    ],
  },
  takeaways: [
    '// returns a whole-number quotient and % returns the remainder.',
    '** raises a value to a power.',
    'Python follows operator precedence; parentheses can make the order explicit.',
  ],
}

const strings: LessonDefinition = {
  slug: 'working-with-strings',
  title: 'Working with text',
  minutes: 17,
  objectives: [
    'Find a string length and access characters by position.',
    'Use common string methods to change letter case.',
    'Build output text from values.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'A string is a sequence of characters',
      body: 'A string stores text in order. len(text) tells you how many characters it contains. The first character is at index 0, the next is at index 1, and so on. A negative index counts back from the end, so text[-1] is the last character.\n\nA slice selects part of a string. text[1:4] starts at index 1 and stops before index 4. Strings cannot be changed in place; methods such as upper() return a new string.',
    },
    {
      kind: 'code',
      title: 'Inspect and format a name',
      code: 'name = "Ada"\nprint(len(name))\nprint(name[0])\nprint(name.upper())',
      output: '3\nA\nADA',
      notes: [
        'len counts all characters in the string.',
        'The first character is at index 0.',
        'upper returns a new string with uppercase letters.',
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'indices',
        kind: 'predict',
        prompt: 'What is printed by word[-1] when word is "path"?',
        options: ['p', 'a', 't', 'h'],
        answer: 3,
        explanation: 'Index -1 means the last character, which is h.',
      },
    },
    {
      kind: 'text',
      title: 'Put text together carefully',
      body: 'Use + to join strings, or use an f-string when values need to be inserted into a sentence. Spaces and punctuation in an f-string appear exactly where you type them.\n\nA string method does not silently update the original variable. To keep the changed text, assign the result: name = name.strip(). The strip method removes whitespace from the beginning and end.',
    },
    {
      kind: 'check',
      check: {
        id: 'method-result',
        kind: 'choice',
        prompt: 'What should you write if you want to keep the uppercase version of text?',
        options: ['text.upper()', 'text = text.upper()', 'upper(text) = text', 'text = upper'],
        answer: 1,
        explanation: 'upper returns a new string. Assign that result to text if you want the variable to refer to the uppercase version.',
      },
    },
  ],
  exercise: {
    kind: 'output',
    instructions: 'Read one line of text. Print its number of characters on the first line and its uppercase version on the second line.',
    starter: 'text = input()\n# Print the length and uppercase text.\n',
    hints: [
      'Use len(text) to count characters.',
      'Use text.upper() to create an uppercase version.',
      'Print each result on its own line.',
    ],
    solution: 'text = input()\nprint(len(text))\nprint(text.upper())\n',
    cases: [
      { stdin: 'Ada Lovelace\n', stdout: '12\nADA LOVELACE', sample: true },
      { stdin: 'Hi!\n', stdout: '3\nHI!', sample: false },
      { stdin: '\n', stdout: '0\n', sample: false },
    ],
  },
  takeaways: [
    'String positions start at zero, and -1 refers to the last character.',
    'len counts characters and slices select a range of positions.',
    'String methods return new strings; assign the result to keep it.',
  ],
}

const booleanConditions: LessonDefinition = {
  slug: 'combining-conditions',
  title: 'Combining conditions',
  minutes: 16,
  objectives: [
    'Combine comparisons with and and or.',
    'Reverse a condition with not.',
    'Use parentheses to show how a compound condition is grouped.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'Ask more than one question',
      body: 'A condition can contain more than one comparison. Use and when both comparisons must be true. Use or when either comparison can be true. Use not to reverse a True or False value.\n\nFor example, age >= 18 and has_id means both requirements must be met. score < 0 or score > 100 checks whether a score is outside a range.',
    },
    {
      kind: 'trace',
      caption: 'Both sides of and must be true for the whole condition to be true.',
      code: 'age = 20\nhas_id = True\nallowed = age >= 18 and has_id\nprint(allowed)',
      steps: [
        { line: 1, note: 'age stores the integer 20.', vars: { age: '20' } },
        { line: 2, note: 'has_id is True.', vars: { age: '20', has_id: 'True' } },
        { line: 3, note: 'Both comparisons are True, so allowed becomes True.', vars: { age: '20', has_id: 'True', allowed: 'True' } },
        { line: 4, note: 'The boolean value is printed.', vars: { age: '20', has_id: 'True', allowed: 'True' }, output: 'True' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'and-result',
        kind: 'predict',
        prompt: 'What is the value of (8 > 5) and (8 < 10)?',
        options: ['True', 'False', '8', 'An error'],
        answer: 0,
        explanation: 'Both comparisons are true, so and produces True.',
      },
    },
    {
      kind: 'text',
      title: 'Make the grouping clear',
      body: 'When a condition mixes and with or, parentheses show which test should be grouped together. Compare (is_weekend or is_holiday) and is_open: one of the first two facts must be true, and the place must also be open.\n\nClear conditions are easier to debug. If a rule is hard to say in one sentence, give each part a descriptive variable name.',
    },
    {
      kind: 'check',
      check: {
        id: 'or-result',
        kind: 'predict',
        prompt: 'What does False or True and True evaluate to?',
        options: ['False', 'True', 'Neither', 'An error'],
        answer: 1,
        explanation: 'and is evaluated before or, so this is False or (True and True), which becomes True.',
      },
    },
  ],
  exercise: {
    kind: 'output',
    instructions: 'Read an age and then a line that is either yes or no to say whether the person has an ID. Print allowed only when the age is at least 18 and the person has an ID. Otherwise print not allowed.',
    starter: 'age = int(input())\nhas_id = input()\n# Check both requirements.\n',
    hints: [
      'The age check is age >= 18.',
      'Compare the text from input with "yes".',
      'Use and so both requirements must be true.',
    ],
    solution: 'age = int(input())\nhas_id = input()\nif age >= 18 and has_id == "yes":\n    print("allowed")\nelse:\n    print("not allowed")\n',
    cases: [
      { stdin: '20\nyes\n', stdout: 'allowed', sample: true },
      { stdin: '17\nyes\n', stdout: 'not allowed', sample: false },
      { stdin: '30\nno\n', stdout: 'not allowed', sample: false },
    ],
  },
  takeaways: [
    'and requires both sides to be true; or requires at least one.',
    'not reverses a boolean condition.',
    'Parentheses make mixed conditions easier to understand.',
  ],
}

const nestedConditions: LessonDefinition = {
  slug: 'nested-decisions',
  title: 'Decisions inside decisions',
  minutes: 17,
  objectives: [
    'Nest one conditional block inside another.',
    'Choose when a nested condition makes a rule clearer.',
    'Keep each indented block at the right level.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'Sometimes one decision depends on another',
      body: 'A nested conditional is an if block inside another if or else block. It is useful when the second question only matters after the first answer is known.\n\nFor example, first check whether a person is old enough. Only then check whether they have permission. The second check is indented one extra level because it belongs inside the first block.',
    },
    {
      kind: 'code',
      title: 'Check permission after checking age',
      code: 'age = int(input())\nif age >= 18:\n    permission = input()\n    if permission == "yes":\n        print("Allowed")\n    else:\n        print("Ask first")\nelse:\n    print("Not allowed")',
      input: '20\nyes',
      output: 'Allowed',
      notes: [
        'The permission question is read only for someone at least 18.',
        'The inner if runs only after the outer condition is true.',
        'Each else belongs to the closest unmatched if at the same indentation.',
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'outer-false',
        kind: 'predict',
        prompt: 'If age is 16, which output does the example choose?',
        options: ['Allowed', 'Ask first', 'Not allowed', 'It asks for permission'],
        answer: 2,
        explanation: 'The outer age condition is false, so its else block runs. Python never reaches the inner permission check.',
      },
    },
    {
      kind: 'text',
      title: 'Choose a shape that explains the rule',
      body: 'Nested decisions can express a sequence of dependent choices. If several choices are independent, elif or a combined condition is often easier to read. Keep the indentation consistent so the structure is visible.',
    },
    {
      kind: 'check',
      check: {
        id: 'indent',
        kind: 'choice',
        prompt: 'What does indentation tell Python in a conditional?',
        options: ['Which lines belong to each block', 'Which variable is newest', 'How often the block repeats', 'Whether a value is a string'],
        answer: 0,
        explanation: 'Indentation marks the body of each if, elif, else, loop or function block.',
      },
    },
  ],
  exercise: {
    kind: 'output',
    instructions: 'Read an age, then read yes or no for whether the person has permission. Print:\n\n- not allowed if the age is under 18\n- allowed if the age is at least 18 and permission is yes\n- ask first if the age is at least 18 and permission is no',
    starter: 'age = int(input())\npermission = input()\n# Apply the rules in order.\n',
    hints: [
      'Use a nested if to check age first, then compare the permission value inside that branch.',
      'Use an inner if and else for the permission answer.',
      'The under-18 case belongs to the outer else.',
    ],
    solution: 'age = int(input())\npermission = input()\nif age >= 18:\n    if permission == "yes":\n        print("allowed")\n    else:\n        print("ask first")\nelse:\n    print("not allowed")\n',
    cases: [
      { stdin: '20\nyes\n', stdout: 'allowed', sample: true },
      { stdin: '20\nno\n', stdout: 'ask first', sample: false },
      { stdin: '16\nyes\n', stdout: 'not allowed', sample: false },
    ],
  },
  takeaways: [
    'A nested block runs only after its outer condition selects it.',
    'Indentation shows which if a branch belongs to.',
    'Use nesting for dependent choices and simpler conditions for independent ones.',
  ],
}

const whileLoops: LessonDefinition = {
  slug: 'while-loops',
  title: 'Repeating until a condition changes',
  minutes: 17,
  objectives: [
    'Write a while loop with a condition.',
    'Update a variable so the loop can finish.',
    'Trace the first and last passes of a loop.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'Repeat while something remains true',
      body: 'A while loop checks a condition before each pass. If the condition is true, its indented block runs. After the block, Python checks again. The loop stops when the condition becomes false.\n\nA loop needs progress: some value or input must change so the condition can eventually become false. If the condition never changes, the program repeats forever.',
    },
    {
      kind: 'trace',
      caption: 'The number moves toward zero, so the condition eventually becomes false.',
      code: 'number = 3\nwhile number > 0:\n    print(number)\n    number -= 1\nprint("Done")',
      steps: [
        { line: 1, note: 'The loop starts with number equal to 3.', vars: { number: '3' } },
        { line: 2, note: '3 > 0 is true, so the block runs.', vars: { number: '3' } },
        { line: 3, note: 'The current value is printed.', vars: { number: '3' }, output: '3' },
        { line: 4, note: 'number decreases to 2. The next check is still true.', vars: { number: '2' } },
        { line: 3, note: 'The next pass prints 2.', vars: { number: '2' }, output: '2' },
        { line: 4, note: 'number decreases to 1, which is still greater than 0.', vars: { number: '1' } },
        { line: 3, note: 'The last pass prints 1.', vars: { number: '1' }, output: '1' },
        { line: 4, note: 'number becomes 0.', vars: { number: '0' } },
        { line: 2, note: '0 > 0 is false, so the loop stops.', vars: { number: '0' } },
        { line: 5, note: 'Execution continues after the loop.', vars: { number: '0' }, output: 'Done' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'loop-count',
        kind: 'predict',
        prompt: 'How many times does while n < 4 run if n starts at 1 and increases by 1 each pass?',
        options: ['2 times', '3 times', '4 times', 'It never stops'],
        answer: 1,
        explanation: 'The body runs with n equal to 1, 2 and 3. After n becomes 4, the condition is false.',
      },
    },
    {
      kind: 'text',
      title: 'Use while when the stopping point depends on progress',
      body: 'A for loop is a good fit when you know the sequence of values to visit. A while loop is useful when you repeat until a condition changes, such as waiting for a valid answer or reducing a value until it reaches a limit.',
    },
    {
      kind: 'check',
      check: {
        id: 'progress',
        kind: 'choice',
        prompt: 'What is the most likely problem if a while loop never changes any value in its condition?',
        options: ['It may never stop', 'It always runs exactly once', 'It becomes a function', 'It changes the value type'],
        answer: 0,
        explanation: 'If the condition stays true and nothing else stops the loop, the body can run forever.',
      },
    },
  ],
  exercise: {
    kind: 'output',
    instructions: 'Read a non-negative integer n. Print every number from n down to 0, one number per line.',
    starter: 'n = int(input())\n# Count down to zero.\n',
    hints: [
      'The loop should continue while n is at least zero.',
      'Print n inside the loop.',
      'Decrease n by one on each pass.',
    ],
    solution: 'n = int(input())\nwhile n >= 0:\n    print(n)\n    n -= 1\n',
    cases: [
      { stdin: '3\n', stdout: '3\n2\n1\n0', sample: true },
      { stdin: '0\n', stdout: '0', sample: false },
      { stdin: '1\n', stdout: '1\n0', sample: false },
    ],
  },
  takeaways: [
    'A while loop checks its condition before every pass.',
    'Update a value so the loop can eventually stop.',
    'Use while when the stopping point depends on a condition.',
  ],
}

const nestedLoops: LessonDefinition = {
  slug: 'nested-loops',
  title: 'Loops inside loops',
  minutes: 18,
  objectives: [
    'Use a nested loop to repeat work across two dimensions.',
    'Tell which loop controls each variable.',
    'Estimate how many times the inner block runs.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'Repeat a row of work for each row',
      body: 'A nested loop puts one loop inside another. The outer loop chooses a row or group. For each outer value, the inner loop visits every column or item in that group.\n\nIf the outer loop runs 2 times and the inner loop runs 3 times per outer pass, the inner body runs 2 * 3 = 6 times. The inner loop starts over for each new outer pass.',
    },
    {
      kind: 'trace',
      caption: 'The inner loop finishes its full range before the outer value changes.',
      code: 'for row in range(2):\n    for column in range(3):\n        print(row, column)',
      steps: [
        { line: 1, note: 'The first outer value is row 0.', vars: { row: '0' } },
        { line: 2, note: 'For row 0, the inner loop starts with column 0.', vars: { row: '0', column: '0' } },
        { line: 3, note: 'The first pair is printed.', vars: { row: '0', column: '0' }, output: '0 0' },
        { line: 3, note: 'The inner loop next prints columns 1 and 2.', vars: { row: '0', column: '2' }, output: '0 1\n0 2' },
        { line: 1, note: 'The inner loop is done. The next outer value is row 1.', vars: { row: '1' } },
        { line: 3, note: 'The inner loop runs again for row 1.', vars: { row: '1', column: '2' }, output: '1 0\n1 1\n1 2' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'nested-count',
        kind: 'predict',
        prompt: 'How many times does the innermost line run?',
        code: 'for row in range(4):\n    for col in range(2):\n        print(row, col)',
        options: ['2 times', '4 times', '6 times', '8 times'],
        answer: 3,
        explanation: 'The inner loop runs twice for each of four outer values, for 4 * 2 = 8 total passes.',
      },
    },
    {
      kind: 'text',
      title: 'Build a row one character at a time',
      body: 'When an inner loop creates pieces of one line, collect those pieces before printing the row. Reset the row text at the start of each outer pass so characters from the previous row do not carry over.',
    },
    {
      kind: 'check',
      check: {
        id: 'reset-row',
        kind: 'choice',
        prompt: 'When should a row string be reset while printing a rectangle?',
        options: ['Before each outer-loop row', 'Only after the program ends', 'Before every character', 'It should never be reset'],
        answer: 0,
        explanation: 'Start a fresh row for each outer pass, then let the inner loop build that row.',
      },
    },
  ],
  exercise: {
    kind: 'output',
    instructions: 'Read two positive integers: rows, then columns. Print a rectangle of hash characters with the requested size. Do not put spaces between characters.',
    starter: 'rows = int(input())\ncolumns = int(input())\n# Build each row with a nested loop.\n',
    hints: [
      'Use an outer loop that runs once per row.',
      'Inside it, start an empty string for the new row.',
      'Use an inner loop to add one # per column, then print the row.',
    ],
    solution: 'rows = int(input())\ncolumns = int(input())\nfor _ in range(rows):\n    row = ""\n    for _ in range(columns):\n        row += "#"\n    print(row)\n',
    cases: [
      { stdin: '2\n3\n', stdout: '###\n###', sample: true },
      { stdin: '1\n1\n', stdout: '#', sample: false },
      { stdin: '3\n2\n', stdout: '##\n##\n##', sample: false },
    ],
  },
  takeaways: [
    'The inner loop completes for each value of the outer loop.',
    'Multiply loop counts to estimate nested-loop work.',
    'Reset per-row state at the start of each outer pass.',
  ],
}

const multipleParameters: LessonDefinition = {
  slug: 'functions-with-parameters',
  title: 'Functions with several parameters',
  minutes: 16,
  objectives: [
    'Give a function more than one parameter.',
    'Pass arguments in the matching order.',
    'Use comparisons and return values inside a function.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'A function can receive several values',
      body: 'Separate parameters with commas in the definition. A call must pass an argument for each required parameter, in the same order unless you use keyword arguments.\n\nA function can return a value selected by a condition. For example, a clamp function returns the lower limit when a value is too small, the upper limit when it is too large, and the original value otherwise.',
    },
    {
      kind: 'code',
      title: 'Pass each argument to the matching parameter',
      code: 'def add_tax(price, rate):\n    return price + price * rate\n\nfinal_price = add_tax(20, 0.1)\nprint(final_price)',
      output: '22.0',
      notes: [
        'price receives 20 and rate receives 0.1.',
        'The function calculates and returns a new value.',
        'The caller stores the result in final_price.',
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'argument-order',
        kind: 'predict',
        prompt: 'In def subtract(left, right), what values do left and right receive in subtract(9, 4)?',
        options: ['left gets 4 and right gets 9', 'left gets 9 and right gets 4', 'both get 9', 'both get 4'],
        answer: 1,
        explanation: 'Arguments are matched to parameters by position in the call: 9 goes to left and 4 goes to right.',
      },
    },
    {
      kind: 'text',
      title: 'Return the answer, not a display of the answer',
      body: 'A function can have multiple return statements in different branches. As soon as one return runs, the function ends and sends that value back.\n\nTry to make each branch return the same kind of value. A function that sometimes returns a number and sometimes prints a message is harder for its caller to use.',
    },
    {
      kind: 'check',
      check: {
        id: 'early-return',
        kind: 'predict',
        prompt: 'What happens after a function executes return 5?',
        options: ['It continues to the next line in the function', 'It ends that call and gives 5 to the caller', 'It restarts from def', 'It prints 5 automatically'],
        answer: 1,
        explanation: 'return ends the current function call immediately and sends its value to the caller.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'clamp',
    params: [['value', 'int'], ['low', 'int'], ['high', 'int']],
    returns: 'int',
    examples: [[5, 0, 10], [-3, 0, 10]],
    hidden: [[13, 0, 10], [4, 4, 9], [8, -2, 6]],
    solve: (value: number, low: number, high: number) => Math.max(low, Math.min(value, high)),
    instructions: 'Write clamp(value, low, high). Return low when value is below low, high when value is above high, and value otherwise. Assume low is not greater than high.',
    starter: 'def clamp(value, low, high):\n    # Return value limited to the inclusive range low through high.\n    pass\n',
    hints: [
      'Check whether value is below low first.',
      'Then check whether value is above high.',
      'If neither condition is true, return value.',
    ],
    solution: 'def clamp(value, low, high):\n    if value < low:\n        return low\n    if value > high:\n        return high\n    return value\n',
  },
  takeaways: [
    'A function can accept multiple parameters separated by commas.',
    'Arguments match parameters by position in a call.',
    'Each return statement ends the current function call.',
  ],
}

const composingFunctions: LessonDefinition = {
  slug: 'composing-functions',
  title: 'Breaking work into functions',
  minutes: 17,
  objectives: [
    'Split a calculation into smaller named functions.',
    'Call a helper function from another function.',
    'Keep each function responsible for one clear result.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'Let one function use another',
      body: 'A larger task often has smaller parts that can be named. Write a helper function for one part, then call it from the function that combines the results.\n\nFor an order total, one helper can calculate the cost of the items. Another function can add shipping. This keeps the calculation steps visible and makes the helper reusable.',
    },
    {
      kind: 'trace',
      caption: 'The helper result returns before the outer function finishes its calculation.',
      code: 'def item_cost(price, quantity):\n    return price * quantity\n\ndef order_total(price, quantity, shipping):\n    return item_cost(price, quantity) + shipping\n\nprint(order_total(5, 3, 2))',
      steps: [
        { line: 7, note: 'The call passes 5, 3 and 2 to order_total.' },
        { line: 5, note: 'order_total calls item_cost with price 5 and quantity 3.', vars: { price: '5', quantity: '3', shipping: '2' } },
        { line: 2, note: 'item_cost multiplies the values and returns 15.', vars: { price: '5', quantity: '3' } },
        { line: 5, note: 'order_total adds shipping, making 17.', vars: { price: '5', quantity: '3', shipping: '2' } },
        { line: 7, note: 'The outer call returns 17 and print displays it.', output: '17' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'helper-result',
        kind: 'predict',
        prompt: 'If item_cost(4, 2) returns 8, what does order_total(4, 2, 3) return?',
        options: ['5', '8', '11', '24'],
        answer: 2,
        explanation: 'order_total uses the helper result 8, then adds shipping 3, for a total of 11.',
      },
    },
    {
      kind: 'text',
      title: 'Keep the data flow easy to follow',
      body: 'A useful function takes the information it needs as arguments and returns a result. Avoid making many functions depend on hidden variables outside their parameters. Explicit inputs and outputs make each part easier to test.',
    },
    {
      kind: 'check',
      check: {
        id: 'helper-purpose',
        kind: 'choice',
        prompt: 'What is a good reason to create a helper function?',
        options: ['To give a repeated or distinct task a clear name', 'To make every line longer', 'To hide all input values', 'To avoid returning results'],
        answer: 0,
        explanation: 'A helper function names a distinct piece of work so it can be understood, reused and tested on its own.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'order_total',
    params: [['price', 'int'], ['quantity', 'int'], ['shipping', 'int']],
    returns: 'int',
    examples: [[5, 3, 2], [10, 1, 0]],
    hidden: [[2, 7, 4], [0, 5, 3], [11, 0, 6]],
    solve: (price: number, quantity: number, shipping: number) => price * quantity + shipping,
    instructions: 'Write a helper named item_cost(price, quantity) that returns price times quantity. Then write order_total(price, quantity, shipping) that calls item_cost and adds shipping.',
    starter: 'def item_cost(price, quantity):\n    # Return the cost of the items.\n    pass\n\ndef order_total(price, quantity, shipping):\n    # Use item_cost, then add shipping.\n    pass\n',
    hints: [
      'The helper should return price * quantity.',
      'Call item_cost(price, quantity) from order_total.',
      'Add shipping to the helper result and return the sum.',
    ],
    solution: 'def item_cost(price, quantity):\n    return price * quantity\n\ndef order_total(price, quantity, shipping):\n    return item_cost(price, quantity) + shipping\n',
  },
  takeaways: [
    'Use a helper function for one distinct piece of a larger task.',
    'Call the helper and use its returned value.',
    'Explicit parameters make data flow clear and functions easier to test.',
  ],
}

const debugging: LessonDefinition = {
  slug: 'debugging-small-cases',
  title: 'Debugging with small cases',
  minutes: 17,
  objectives: [
    'Tell syntax errors, runtime errors and wrong answers apart.',
    'Reduce a failing case to the smallest useful example.',
    'Use a trace to locate the first incorrect state change.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'Different failures point to different problems',
      body: 'A syntax error means Python could not understand the code, often because of a missing colon, bracket or quotation mark. A runtime error means the code started but stopped while running, such as trying to divide by zero. A wrong answer means the program ran but its result did not match the requirement.\n\nRead the error message and find the first line that belongs to your code. For a wrong answer, compare the expected and actual values on the failing input.',
    },
    {
      kind: 'text',
      title: 'Make the failure easier to reason about',
      body: 'When a large input fails, make a smaller input that still shows the same mistake. A short case is easier to trace by hand. Record the value of important variables after each step, then find the first point where the program state differs from the plan.\n\nChange one idea at a time. If several unrelated edits happen together, it becomes harder to tell which change fixed the problem.',
    },
    {
      kind: 'check',
      check: {
        id: 'wrong-answer',
        kind: 'choice',
        prompt: 'Your program finishes without an error but returns 12 when the expected result is 10. What kind of failure is this?',
        options: ['Syntax error', 'Runtime error', 'Wrong answer', 'Infinite loop'],
        answer: 2,
        explanation: 'The program ran and produced a result, but the result did not match the expected answer.',
      },
    },
    {
      kind: 'trace',
      caption: 'A trace can reveal that the total is updated with the wrong value.',
      code: 'numbers = [2, 4]\ntotal = 0\nfor number in numbers:\n    total = number\nprint(total)',
      steps: [
        { line: 1, note: 'The list has two values: 2 and 4.', vars: { numbers: '[2, 4]' } },
        { line: 2, note: 'The total starts at zero.', vars: { numbers: '[2, 4]', total: '0' } },
        { line: 3, note: 'The first pass sets number to 2.', vars: { numbers: '[2, 4]', total: '0', number: '2' } },
        { line: 4, note: 'The assignment replaces total with 2.', vars: { numbers: '[2, 4]', total: '2', number: '2' } },
        { line: 4, note: 'The next pass replaces total with 4 instead of adding to it.', vars: { numbers: '[2, 4]', total: '4', number: '4' } },
        { line: 5, note: 'The trace shows the first mistaken update: the old total was not included.', vars: { total: '4' }, output: '4' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'trace-fix',
        kind: 'choice',
        prompt: 'Which update would add each number to the running total?',
        options: ['total = number', 'total = total + number', 'number = total', 'total == number'],
        answer: 1,
        explanation: 'The new total needs both the old total and the current number.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'count_positive',
    params: [['numbers', 'int[]']],
    returns: 'int',
    examples: [[[1, -2, 3]], [[-1, 0]]],
    hidden: [[[]], [[5]], [[-4, 2, 0, 9]]],
    solve: (numbers: number[]) => numbers.filter((number) => number > 0).length,
    instructions: 'Write count_positive(numbers) to return how many values are greater than zero. Zero is not positive. The list may be empty.',
    starter: 'def count_positive(numbers):\n    count = 0\n    # Check each value.\n    return count\n',
    hints: [
      'Start the count at zero.',
      'Loop through the numbers and check whether each one is greater than zero.',
      'Increase the count only for positive values.',
    ],
    solution: 'def count_positive(numbers):\n    count = 0\n    for number in numbers:\n        if number > 0:\n            count += 1\n    return count\n',
  },
  takeaways: [
    'Syntax errors, runtime errors and wrong answers need different fixes.',
    'A small failing input is easier to trace than a large one.',
    'Find the first state change that differs from your plan.',
  ],
}

const edgeCaseTesting: LessonDefinition = {
  slug: 'edge-case-testing',
  title: 'Testing boundaries and assumptions',
  minutes: 18,
  objectives: [
    'Turn each rule into a test case.',
    'Check boundary values and repeated values.',
    'Choose a safe initial value for a loop-based maximum.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'Test the boundaries of the rules',
      body: 'Examples show typical inputs, but they rarely cover every important case. Test the smallest and largest allowed inputs, a single item, repeated values, and values just below or above a boundary.\n\nFor a rule that accepts ages from 18 upward, test 17, 18 and 19. The boundary itself is often where a comparison uses < instead of <= by mistake.',
    },
    {
      kind: 'check',
      check: {
        id: 'boundary-values',
        kind: 'choice',
        prompt: 'A rule accepts numbers from 10 through 20 inclusive. Which pair checks the boundaries?',
        options: ['9 and 21', '10 and 20', '11 and 19', '0 and 100'],
        answer: 1,
        explanation: 'The accepted boundary values are 10 and 20. Testing them checks that both ends are included.',
      },
    },
    {
      kind: 'text',
      title: 'Do not assume the values are positive',
      body: 'A maximum-finding algorithm needs a starting value that is guaranteed to be part of the input. Starting at zero fails when every number is negative. Starting with the first value works when the task guarantees a non-empty list.\n\nAfter choosing the first value as the current maximum, compare each remaining value with it and update the maximum when a larger value appears.',
    },
    {
      kind: 'trace',
      caption: 'Starting from the first input value handles a list of negative numbers.',
      code: 'numbers = [-8, -3, -10]\nlargest = numbers[0]\nfor number in numbers:\n    if number > largest:\n        largest = number\nprint(largest)',
      steps: [
        { line: 1, note: 'All values are negative.', vars: { numbers: '[-8, -3, -10]' } },
        { line: 2, note: 'The first value is a safe starting maximum.', vars: { largest: '-8' } },
        { line: 4, note: '-8 is not greater than the current maximum.', vars: { number: '-8', largest: '-8' } },
        { line: 4, note: '-3 is greater than -8, so the maximum changes.', vars: { number: '-3', largest: '-3' } },
        { line: 4, note: '-10 is not greater than -3.', vars: { number: '-10', largest: '-3' } },
        { line: 6, note: 'The largest input value is printed.', vars: { largest: '-3' }, output: '-3' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'empty-input',
        kind: 'choice',
        prompt: 'If an algorithm starts with numbers[0], what assumption must be true?',
        options: ['The list is not empty', 'Every number is positive', 'The list is sorted', 'The list has no duplicates'],
        answer: 0,
        explanation: 'Index 0 only exists when the list has at least one item. The problem statement must guarantee that or define a separate empty-list result.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'largest',
    params: [['numbers', 'int[]']],
    returns: 'int',
    examples: [[[3, 1, 5]], [[-8, -3, -10]]],
    hidden: [[[7]], [[2, 2, 2]], [[-100, -1, -50]]],
    solve: (numbers: number[]) => Math.max(...numbers),
    instructions: 'Write largest(numbers) to return the largest value in a non-empty list of integers. The list may contain negative numbers and duplicates.',
    starter: 'def largest(numbers):\n    largest_so_far = numbers[0]\n    # Check the remaining values.\n    return largest_so_far\n',
    hints: [
      'Keep the first value as the initial largest value.',
      'Loop through the list and compare each value with largest_so_far.',
      'Update largest_so_far only when you find a larger value.',
    ],
    solution: 'def largest(numbers):\n    largest_so_far = numbers[0]\n    for number in numbers:\n        if number > largest_so_far:\n            largest_so_far = number\n    return largest_so_far\n',
  },
  takeaways: [
    'Test the exact boundary values as well as typical values.',
    'Check single-item, repeated and negative inputs when the rules allow them.',
    'Initialize a maximum from an input value when values may all be negative.',
  ],
}

export const FOUNDATION_EXTENSIONS = {
  variablesAndTypes: [numericOperations, strings],
  conditionals: [booleanConditions, nestedConditions],
  loops: [whileLoops, nestedLoops],
  functions: [multipleParameters, composingFunctions],
  problemSolving: [debugging, edgeCaseTesting],
}
