import type { LessonDefinition } from './types.ts'

const variablesAndTypes: LessonDefinition = {
  slug: 'variables-and-types',
  title: 'Variables and data types',
  minutes: 18,
  objectives: [
    'Recognise integers, decimal numbers, text and true-or-false values.',
    'Convert input text into a number before doing arithmetic.',
    'Use variables to keep and update values.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'Values have different types',
      body: 'A **type** tells Python what kind of value it is working with.\n\n- **12** is an integer, a whole number.\n- **12.5** is a float, a number with a decimal point.\n- **"twelve"** is a string, a piece of text.\n- **True** and **False** are booleans, the two truth values.\n\nThe way an operator works depends on the types. Adding two numbers does arithmetic. Adding two strings joins their text. Python will not guess how to combine a number and a string.',
    },
    {
      kind: 'trace',
      caption: 'The values look similar when printed, but their types change what plus means.',
      code: 'count = 4\nlabel = "4"\nprint(count + count)\nprint(label + label)',
      steps: [
        { line: 1, note: 'count refers to the integer 4.', vars: { count: '4' } },
        { line: 2, note: 'label is text. The quotation marks are part of the code, not the value.', vars: { count: '4', label: '"4"' } },
        { line: 3, note: 'Both values are integers, so Python adds them.', vars: { count: '4', label: '"4"' }, output: '8' },
        { line: 4, note: 'Both values are strings, so Python joins their text.', vars: { count: '4', label: '"4"' }, output: '8\n44' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'string-plus',
        kind: 'predict',
        prompt: 'What does this print?',
        code: 'left = "7"\nright = "2"\nprint(left + right)',
        options: ['9', '72', '7 + 2', 'An error'],
        answer: 1,
        explanation: 'Both values are strings, so plus joins their text. Convert them with int when you want arithmetic.',
      },
    },
    {
      kind: 'text',
      title: 'Convert a value when its type needs to change',
      body: 'You learned that input gives back text. Conversion functions make a value of another type:\n\n- int("12") gives the integer 12.\n- float("2.5") gives the decimal number 2.5.\n- str(12) gives the text "12".\n\nFor example, price = float(input()) reads a line of text and converts it to a decimal number. Converting gives you a new value; it does not change the original value.',
    },
    {
      kind: 'code',
      title: 'Read numbers and calculate with them',
      code: 'items = int(input())\nprice = float(input())\ntotal = items * price\nprint(f"Total: {total:.2f}")',
      input: '3\n2.5',
      output: 'Total: 7.50',
      notes: [
        'The first line is converted to an integer, and the second to a float.',
        'Multiplication produces a number that can be stored in total.',
        'The format specifier :.2f displays two digits after the decimal point.',
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'convert-input',
        kind: 'choice',
        prompt: 'Which expression reads a whole number that can be used in arithmetic?',
        options: ['input()', 'str(input())', 'int(input())', 'print(input())'],
        answer: 2,
        explanation: 'input returns text. int converts that text to an integer, so arithmetic such as age + 1 works.',
      },
    },
  ],
  exercise: {
    kind: 'output',
    instructions: 'Read two lines: a whole number of items, then the price of one item. Print the total with exactly two digits after the decimal point, in this format:\n\nTotal: 7.50\n\nThe input values will be valid numbers.',
    starter: 'items = int(input())\nprice = float(input())\n\n# Calculate and print the total.\n',
    hints: [
      'Multiply the number of items by the price of one item.',
      'Use an f-string to place the result in the message.',
      'Write {total:.2f} inside the f-string to show two decimal places.',
    ],
    solution: 'items = int(input())\nprice = float(input())\ntotal = items * price\nprint(f"Total: {total:.2f}")\n',
    cases: [
      { stdin: '3\n2.5\n', stdout: 'Total: 7.50', sample: true },
      { stdin: '1\n0.99\n', stdout: 'Total: 0.99', sample: false },
      { stdin: '12\n1.2\n', stdout: 'Total: 14.40', sample: false },
    ],
  },
  takeaways: [
    'Integers, floats, strings and booleans are different kinds of values.',
    'The same operator can behave differently for different types.',
    'int, float and str convert values to another type.',
    'Convert input text before using it as a number.',
  ],
}

const conditionals: LessonDefinition = {
  slug: 'conditional-statements',
  title: 'Making decisions with conditionals',
  minutes: 18,
  objectives: [
    'Compare values with operators such as ==, < and >=.',
    'Choose which block runs with if, elif and else.',
    'Combine conditions with and, or and not.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'A condition is a question with a yes-or-no answer',
      body: 'A comparison such as score >= 10 produces a boolean: either True or False. Common comparison operators are:\n\n- == equal to, and != not equal to\n- < less than, and > greater than\n- <= less than or equal to, and >= greater than or equal to\n\nUse two equals signs for a comparison. One equals sign assigns a value to a variable; two ask whether two values are equal.',
    },
    {
      kind: 'code',
      title: 'Choose a block with if and else',
      code: 'temperature = int(input())\nif temperature < 0:\n    print("Freezing")\nelse:\n    print("Not freezing")',
      input: '-2',
      output: 'Freezing',
      notes: [
        'Python checks the condition after if.',
        'The indented block runs when the condition is True.',
        'The else block runs when the condition is False.',
        'The colon starts a block, and indentation shows which lines belong to it.',
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'equals',
        kind: 'choice',
        prompt: 'Which line checks whether count is exactly 3?',
        options: ['count = 3', 'count == 3', 'count <= 3', 'count != 3'],
        answer: 1,
        explanation: 'The == operator compares values. A single = assigns the value 3 to count.',
      },
    },
    {
      kind: 'text',
      title: 'Choose between several cases',
      body: 'Use elif when there is another condition to check after the first one. Python checks conditions from top to bottom and runs only the first matching block. If none match, else runs.\n\nConditions can be combined. and needs both sides to be true, or needs at least one side to be true, and not reverses a boolean.',
    },
    {
      kind: 'trace',
      caption: 'Only the first matching block runs, even if a later condition is also true.',
      code: 'score = 85\nif score >= 90:\n    grade = "A"\nelif score >= 80:\n    grade = "B"\nelse:\n    grade = "C"\nprint(grade)',
      steps: [
        { line: 1, note: 'score is 85.', vars: { score: '85' } },
        { line: 2, note: '85 >= 90 is False, so the A block is skipped.', vars: { score: '85' } },
        { line: 4, note: '85 >= 80 is True, so Python chooses the B block.', vars: { score: '85' } },
        { line: 5, note: 'The selected block stores B in grade.', vars: { score: '85', grade: '"B"' } },
        { line: 8, note: 'Because a previous branch matched, else is skipped.', vars: { score: '85', grade: '"B"' } },
        { line: 9, note: 'The chosen grade is printed.', vars: { score: '85', grade: '"B"' }, output: 'B' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'branch-order',
        kind: 'predict',
        prompt: 'What does this print?',
        code: 'n = 12\nif n > 5:\n    print("large")\nelif n > 10:\n    print("very large")\nelse:\n    print("small")',
        options: ['large', 'very large', 'large then very large', 'small'],
        answer: 0,
        explanation: 'The first condition, n > 5, is already True. Python runs that block and skips the remaining branches.',
      },
    },
  ],
  exercise: {
    kind: 'output',
    instructions: 'Read one integer and print one word:\n\n- Print negative when it is less than zero.\n- Print zero when it equals zero.\n- Print positive when it is greater than zero.\n\nThere should be no extra punctuation or spaces.',
    starter: 'number = int(input())\n\n# Choose and print the right word.\n',
    hints: [
      'Start with an if condition for numbers less than zero.',
      'Use elif for the zero case, then else for positive numbers.',
      'Compare a value with zero using < and ==.',
    ],
    solution: 'number = int(input())\nif number < 0:\n    print("negative")\nelif number == 0:\n    print("zero")\nelse:\n    print("positive")\n',
    cases: [
      { stdin: '-8\n', stdout: 'negative', sample: true },
      { stdin: '0\n', stdout: 'zero', sample: false },
      { stdin: '24\n', stdout: 'positive', sample: false },
    ],
  },
  takeaways: [
    'A comparison produces True or False.',
    'Use == to compare and = to assign.',
    'if, elif and else let a program choose which indented block to run.',
    'Python checks branches from top to bottom and runs only the first match.',
  ],
}

const loops: LessonDefinition = {
  slug: 'loops',
  title: 'Repeating work with loops',
  minutes: 20,
  objectives: [
    'Use a for loop to repeat work for each number in a range.',
    'Explain how range(start, stop) chooses its numbers.',
    'Use an accumulator to build a total as a loop runs.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'Repeat a block instead of copying it',
      body: 'A **loop** runs a block of code more than once. A for loop is useful when you want to do something for each item or number in a sequence.\n\nA loop over range(1, 4) visits 1, 2 and 3. The start is included, but the stop is not. Each time through the loop, Python gives the next value to the loop variable and runs the indented block.',
    },
    {
      kind: 'trace',
      caption: 'The loop variable changes for each pass through the indented block.',
      code: 'for number in range(1, 4):\n    print(number)\nprint("Done")',
      steps: [
        { line: 1, note: 'The first value from range is 1.', vars: { number: '1' } },
        { line: 2, note: 'The indented block runs and prints 1.', vars: { number: '1' }, output: '1' },
        { line: 1, note: 'The next value is 2, so the block runs again.', vars: { number: '2' } },
        { line: 2, note: 'This pass prints 2.', vars: { number: '2' }, output: '1\n2' },
        { line: 1, note: 'The last value is 3. The stop value 4 is not included.', vars: { number: '3' } },
        { line: 2, note: 'The final pass prints 3.', vars: { number: '3' }, output: '1\n2\n3' },
        { line: 3, note: 'The loop ends and execution continues after its block.', vars: { number: '3' }, output: '1\n2\n3\nDone' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'range-stop',
        kind: 'predict',
        prompt: 'How many times does this loop run?',
        code: 'for n in range(2, 6):\n    print(n)',
        options: ['3 times', '4 times', '5 times', '6 times'],
        answer: 1,
        explanation: 'range(2, 6) contains 2, 3, 4 and 5. The start is included and the stop is excluded, so the loop runs four times.',
      },
    },
    {
      kind: 'text',
      title: 'Keep a running total',
      body: 'An **accumulator** is a variable that collects a result across several loop passes. Start it before the loop, then update it inside.\n\nThe total for 1, 2 and 3 becomes 1, then 3, then 6. Starting at zero gives the addition a clear first value. The shorter update total += number means the same thing as total = total + number.\n\nA while loop repeats as long as its condition is true. Something inside the loop must eventually make that condition false, or the loop will never stop.',
    },
    {
      kind: 'check',
      check: {
        id: 'accumulator',
        kind: 'predict',
        prompt: 'What is printed?',
        code: 'total = 0\nfor n in range(1, 4):\n    total += n\nprint(total)',
        options: ['3', '4', '6', '7'],
        answer: 2,
        explanation: 'The loop adds 1, then 2, then 3 to total. The final value is 6.',
      },
    },
  ],
  exercise: {
    kind: 'output',
    instructions: 'Read a non-negative integer n. Print the sum of all whole numbers from 1 through n. When n is 0, the sum is 0.\n\nFor example, when n is 4, print 10 because 1 + 2 + 3 + 4 = 10.',
    starter: 'n = int(input())\ntotal = 0\n\n# Add each number from 1 through n.\n\nprint(total)\n',
    hints: [
      'Use range(1, n + 1) so that n is included.',
      'Start total at 0 before the loop.',
      'Inside the loop, add the current number to total.',
    ],
    solution: 'n = int(input())\ntotal = 0\nfor number in range(1, n + 1):\n    total += number\nprint(total)\n',
    cases: [
      { stdin: '4\n', stdout: '10', sample: true },
      { stdin: '1\n', stdout: '1', sample: false },
      { stdin: '0\n', stdout: '0', sample: false },
      { stdin: '100\n', stdout: '5050', sample: false },
    ],
  },
  takeaways: [
    'A for loop repeats its block for each value in a sequence.',
    'range(start, stop) includes start and excludes stop.',
    'An accumulator keeps a result that changes as the loop runs.',
    'A while loop must eventually reach a false condition so it can stop.',
  ],
}

const functions: LessonDefinition = {
  slug: 'functions',
  title: 'Writing and using functions',
  minutes: 20,
  objectives: [
    'Define a function with def and give it a useful name.',
    'Pass information into a function with parameters and arguments.',
    'Return a result to the code that called the function.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'Give a useful piece of work a name',
      body: 'A **function** is a named block of code that you can use whenever you need that work. Define one with def, a name, parentheses and a colon. The function body is indented.\n\nDefining a function tells Python what it should do. Calling it by writing its name and parentheses makes its body run. A function does not run just because Python has read its definition.',
    },
    {
      kind: 'code',
      title: 'Pass a value in and return a result',
      code: 'def double(number):\n    result = number * 2\n    return result\n\nanswer = double(6)\nprint(answer)',
      output: '12',
      notes: [
        'number is a parameter: a name for a value the function receives.',
        'In double(6), 6 is the argument passed to the function.',
        'return sends a value back to the caller and ends this function call.',
        'The returned value is stored in answer, then printed.',
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'return-vs-print',
        kind: 'choice',
        prompt: 'What does return 8 do inside a function?',
        options: ['It displays 8 on the screen', 'It sends 8 back to the caller', 'It repeats the function eight times', 'It stores 8 in every variable'],
        answer: 1,
        explanation: 'return sends a value to the code that called the function. print displays a value; it does not return it to the caller.',
      },
    },
    {
      kind: 'text',
      title: 'Keep each function focused',
      body: 'A function can call another function, and it can use conditionals and loops like the main part of a program. Give each function one clear job and a name that describes that job.\n\nNames created inside a function are local to that function. For example, result inside double is not available after the function returns. The returned value is available because the caller stored it in answer.\n\nPrefer returning a value when the caller may need to calculate with it, compare it, or print it in a particular format.',
    },
    {
      kind: 'trace',
      caption: 'The argument becomes the parameter, and the returned value goes back to the caller.',
      code: 'def add_tax(price):\n    return price * 1.1\n\nfinal_price = add_tax(10)\nprint(final_price)',
      steps: [
        { line: 1, note: 'Python stores the function definition. Its body has not run yet.' },
        { line: 4, note: 'The call passes 10 as the argument for price.' },
        { line: 2, note: 'Inside the function, price is 10 and the expression evaluates to 11.0.', vars: { price: '10' } },
        { line: 2, note: 'return sends 11.0 to the call site.', vars: { price: '10' } },
        { line: 4, note: 'The caller stores the returned value in final_price.', vars: { final_price: '11.0' } },
        { line: 5, note: 'The caller prints the result.', vars: { final_price: '11.0' }, output: '11.0' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'call-result',
        kind: 'predict',
        prompt: 'What does this print?',
        code: 'def add_one(n):\n    return n + 1\n\nvalue = add_one(3)\nprint(value * 2)',
        options: ['4', '6', '8', 'add_one'],
        answer: 2,
        explanation: 'add_one(3) returns 4. The caller stores 4 in value, then prints value * 2, which is 8.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'make_greeting',
    params: [['name', 'string']],
    returns: 'string',
    examples: [['Ada'], ['Sam']],
    hidden: [['Lin'], ['Mary Jane'], ['']],
    solve: (name: string) => 'Hello, ' + name + '!',
    instructions: 'Write a function named make_greeting that takes a name and returns the text Hello, NAME!.\n\nFor example, make_greeting("Ada") should return "Hello, Ada!". Return the text; do not print it.',
    starter: 'def make_greeting(name):\n    # Return a greeting that includes name.\n    pass\n',
    hints: [
      'The function receives the name in its name parameter.',
      'Build the message with an f-string.',
      'Use return to send the finished string back to the caller.',
    ],
    solution: 'def make_greeting(name):\n    return f"Hello, {name}!"\n',
  },
  takeaways: [
    'Define a function with def, then call it by writing its name and parentheses.',
    'Parameters receive values; arguments are the values passed in a call.',
    'return sends a result back to the caller and ends the function call.',
    'Names created inside a function are local to that function.',
  ],
}

const problemSolving: LessonDefinition = {
  slug: 'basic-problem-solving',
  title: 'A method for solving problems',
  minutes: 22,
  objectives: [
    'Restate a problem as inputs, output and rules.',
    'Break a task into small steps before writing code.',
    'Trace an algorithm and test ordinary and boundary cases.',
  ],
  sections: [
    {
      kind: 'text',
      title: 'Understand the task before coding',
      body: 'A problem statement describes a task, but it is easy to miss a detail when you jump straight into code. First identify:\n\n- **Input:** what information you receive.\n- **Output:** what your program must produce.\n- **Rules:** what counts, what should be ignored, and any limits.\n\nThen restate the task in your own words. If you cannot explain what the answer should be for a small example, clarify the requirement before choosing an algorithm.',
    },
    {
      kind: 'text',
      title: 'Turn the idea into small steps',
      body: 'Suppose the task is to count vowels in text, ignoring uppercase and lowercase. Before writing Python, describe the method:\n\n- Start a count at zero.\n- Look at each character in the text.\n- If it is a vowel, add one to the count.\n- Return the count after the last character.\n\nThis is **pseudocode**: a plain-language outline of the algorithm. It lets you check the logic separately from Python syntax.',
    },
    {
      kind: 'trace',
      caption: 'Trace a small example by recording the state after each character.',
      code: 'text = "Ada"\ncount = 0\nfor character in text.lower():\n    if character in "aeiou":\n        count += 1\nprint(count)',
      steps: [
        { line: 1, note: 'The example text is Ada.', vars: { text: '"Ada"' } },
        { line: 2, note: 'No vowels have been counted yet.', vars: { text: '"Ada"', count: '0' } },
        { line: 3, note: 'lower makes the characters a, d and a for this check.', vars: { text: '"Ada"', count: '0', character: '"a"' } },
        { line: 5, note: 'a is a vowel, so the count increases.', vars: { text: '"Ada"', count: '1', character: '"a"' } },
        { line: 3, note: 'The next character is d. It is not a vowel, so the count stays 1.', vars: { text: '"Ada"', count: '1', character: '"d"' } },
        { line: 3, note: 'The last character is a vowel, making the count 2.', vars: { text: '"Ada"', count: '2', character: '"a"' } },
        { line: 6, note: 'After every character has been checked, the answer is printed.', vars: { text: '"Ada"', count: '2' }, output: '2' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'boundary-case',
        kind: 'choice',
        prompt: 'Which extra test is most useful for a function that counts vowels?',
        options: ['Another ordinary word such as cat', 'An empty string', 'The same example with a different variable name', 'A longer vowel-only word only'],
        answer: 1,
        explanation: 'An empty string checks the boundary where there are no characters to visit. The result should be zero, so it can expose assumptions about the input having at least one character.',
      },
    },
    {
      kind: 'text',
      title: 'Test ordinary cases and boundaries',
      body: 'A **trace** follows an algorithm with a small input and records how its values change. It is a practical way to find a mistaken condition or update.\n\nAfter tracing an example, test cases that exercise different parts of the rules. Include a typical input and boundary cases such as an empty string, one character, or a value at the smallest allowed limit. When a test fails, compare the actual result with what the steps say should happen. Change the reasoning or code, then run the test again.',
    },
    {
      kind: 'check',
      check: {
        id: 'clarify-empty',
        kind: 'choice',
        prompt: 'A task says to return the largest number in a list. Which detail should you clarify before coding?',
        options: ['Whether the list can be empty', 'Whether variable names need capitals', 'Whether the computer has a screen', 'Whether the answer should be printed in blue'],
        answer: 0,
        explanation: 'An empty list has no largest item. You need to know whether it is allowed and, if so, what the task expects in that case.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'count_vowels',
    params: [['text', 'string']],
    returns: 'int',
    examples: [['Ada'], ['rhythm']],
    hidden: [['Hello, Bytepath!'], ['AEIOU'], [''], ['queue']],
    solve: (text: string) => [...text.toLowerCase()].filter((character) => 'aeiou'.includes(character)).length,
    instructions: 'Write a function named count_vowels that returns how many letters in the text are vowels. Count a, e, i, o and u, in either uppercase or lowercase. Ignore spaces and punctuation.\n\nExamples: count_vowels("Ada") returns 2, and count_vowels("rhythm") returns 0.',
    starter: 'def count_vowels(text):\n    count = 0\n    # Check each character and update count.\n    return count\n',
    hints: [
      'Convert the text to lowercase so one check handles uppercase and lowercase letters.',
      'Loop over each character in the text.',
      'If a character is in "aeiou", add one to count.',
    ],
    solution: 'def count_vowels(text):\n    count = 0\n    for character in text.lower():\n        if character in "aeiou":\n            count += 1\n    return count\n',
  },
  takeaways: [
    'Identify the input, output and rules before choosing an approach.',
    'Write the steps in plain language, then translate them into code.',
    'Trace small examples to see how state changes.',
    'Test a typical case and boundaries such as empty or smallest inputs.',
  ],
}

export const FOUNDATIONS_LESSONS = [variablesAndTypes, conditionals, loops, functions, problemSolving]

