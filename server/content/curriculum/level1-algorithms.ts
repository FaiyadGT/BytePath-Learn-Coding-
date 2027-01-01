import type { LessonDefinition } from './types.ts'

const choosing: LessonDefinition = {
  slug: 'choosing-a-structure',
  title: 'Choosing how to store your data',
  minutes: 14,
  objectives: ['Explain what a data structure is.', 'Choose between a list, a set and a dictionary for a task.', 'Spot when a program searches the same data again and again.'],
  sections: [
    {
      kind: 'text',
      title: 'The same data, arranged differently',
      body: 'Think of a phone book sorted by name. Finding Ada’s number is quick. Finding who owns a number means reading every line. The data is the same both times. Only the arrangement decides which question is easy.\n\nA **data structure** is a way of arranging data so that certain questions are quick to answer. You already know three: lists, dictionaries and sets. This level is about why you would choose one over another.',
    },
    {
      kind: 'text',
      title: 'Ask what you need to do most',
      body: '- **List:** keeps order and allows repeats. Good for “what is at position 3?” and “go through everything”.\n- **Set:** no order, no repeats. Good for “have I seen this before?”.\n- **Dictionary:** links a key to a value. Good for “what belongs to this name?”.\n\nStart from the question your program asks most often, then pick the structure that answers it directly.',
    },
    {
      kind: 'code',
      title: 'One question, two structures',
      code: 'guests = ["Ada", "Lin", "Sam"]\nprint("Sam" in guests)\n\nguest_set = {"Ada", "Lin", "Sam"}\nprint("Sam" in guest_set)',
      output: 'True\nTrue',
      notes: [
        'Both lines give the same answer, but they work very differently.',
        'For the list, Python compares "Sam" with each name in turn until it finds a match.',
        'For the set, Python goes almost straight to the place where "Sam" would be. With a million guests, that still takes about one step.',
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'seen-usernames',
        kind: 'choice',
        prompt: 'A sign-up form must check whether a username is already taken. There are a million users. What should hold the names?',
        options: ['A set of usernames', 'A list, in the order people joined', 'One long piece of text', 'A separate variable for each user'],
        answer: 0,
        explanation: 'The question is “is this name already here?”, which is exactly what a set answers quickly. Order doesn’t matter for it.',
      },
    },
    {
      kind: 'playground',
      title: 'Try it',
      body: 'This program remembers the numbers it has seen, and reports each one that comes back.',
      code: 'seen = set()\nfor n in [4, 7, 4, 9, 7]:\n    if n in seen:\n        print(n, "again")\n    seen.add(n)',
      output: '4 again\n7 again',
      tries: ['Add a third 4 to the list. How many times is it reported?', 'Move `seen.add(n)` above the `if`, level with it. Why is every number reported now?'],
    },
    {
      kind: 'check',
      check: {
        id: 'prices',
        kind: 'choice',
        prompt: 'A shop program is given a product name and needs its price. Which fits best?',
        options: ['A list of prices', 'A set of names', 'Two lists that you search side by side', 'A dictionary from name to price'],
        answer: 3,
        explanation: 'A dictionary links each name to its price, so the lookup is a single step: `prices[name]`.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'first_repeat',
    params: [['numbers', 'int[]']],
    returns: 'int',
    examples: [[[4, 7, 9, 7, 4]], [[1, 2, 3]]],
    hidden: [[[]], [[5, 5]], [[0, -2, 8, -2, 0]], [[3, 1, 2, 1, 3, 3]]],
    solve: (numbers: number[]) => {
      const seen = new Set<number>()
      for (const n of numbers) {
        if (seen.has(n)) return n
        seen.add(n)
      }
      return -1
    },
    instructions: 'Write `first_repeat(numbers)` to go through the list from the start and return the first number you have already seen. If no number repeats, return -1.\n\nIn `[4, 7, 9, 7, 4]` the answer is 7: the second 7 comes before the second 4.',
    starter: 'def first_repeat(numbers):\n    seen = set()\n    # Go through the numbers, remembering each one.\n    pass\n',
    hints: ['For each number, first check whether it is in `seen`.', 'If it is, return it straight away. If it isn’t, add it with `seen.add(number)`.', '`return -1` goes after the loop, because you only know there is no repeat once you’ve checked them all.'],
    solution: 'def first_repeat(numbers):\n    seen = set()\n    for number in numbers:\n        if number in seen:\n            return number\n        seen.add(number)\n    return -1\n',
  },
  takeaways: ['A data structure arranges data so some questions are quick to answer.', 'Use a set for “have I seen this?”, a dictionary for “what goes with this?”, and a list for order and positions.', 'Choose by the question your program asks most.'],
}

const promises: LessonDefinition = {
  slug: 'what-a-structure-promises',
  title: 'What a structure promises',
  minutes: 14,
  objectives: ['Tell what a structure does apart from how it does it.', 'Use a list as a stack, where the last item in is the first out.', 'Choose between a stack and a queue.'],
  sections: [
    {
      kind: 'text',
      title: 'You can drive without knowing the engine',
      body: 'A car promises that the pedals start and stop it. You don’t need to know how the engine is built to use it.\n\nData structures make promises too. An **abstract data type** is a list of promises: which actions you can take and what each one does. How it is built inside is a separate matter, and can change without breaking your program.',
    },
    {
      kind: 'text',
      title: 'Two sets of promises',
      body: 'A **stack** is like a pile of plates. You add to the top and take from the top. The last one in is the first one out. An Undo button works this way.\n\nA **queue** is like a line at a shop. You join at the back and leave from the front. The first one in is the first one out. A printer handles its jobs this way.',
    },
    {
      kind: 'trace',
      caption: 'A list makes a good stack: append adds to the top, and pop takes from the top.',
      code: 'stack = []\nstack.append("type A")\nstack.append("type B")\nlast = stack.pop()\nprint(last)\nprint(stack)',
      steps: [
        { line: 1, note: 'The stack starts empty.', vars: { stack: '[]' } },
        { line: 2, note: 'The first action goes on.', vars: { stack: '["type A"]' } },
        { line: 3, note: 'The second goes on top of it.', vars: { stack: '["type A", "type B"]' } },
        { line: 4, note: 'pop removes the top item and hands it back.', vars: { stack: '["type A"]', last: '"type B"' } },
        { line: 5, note: 'The most recent action came off first.', vars: { stack: '["type A"]', last: '"type B"' }, output: 'type B' },
        { line: 6, note: 'The older action is still there.', vars: { stack: '["type A"]', last: '"type B"' }, output: "['type A']" },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'stack-order',
        kind: 'predict',
        prompt: 'What does this print?',
        code: 'stack = [1, 2, 3]\nstack.pop()\nstack.append(9)\nprint(stack.pop())',
        options: ['1', '3', '9', '2'],
        answer: 2,
        explanation: 'The first pop removes 3. Then 9 goes on top, so the next pop returns 9.',
      },
    },
    {
      kind: 'playground',
      title: 'A queue',
      body: 'Python has a ready-made structure called `deque` that can add and remove at both ends. `popleft()` takes from the front.',
      code: 'from collections import deque\n\nline = deque(["Ada", "Lin"])\nline.append("Sam")\nprint(line.popleft())\nprint(line.popleft())',
      output: 'Ada\nLin',
      tries: ['Add one more `print(line.popleft())`. Who is served?', 'Change `popleft()` to `pop()`. Now who is served first, and would the customers be happy?'],
    },
    {
      kind: 'check',
      check: {
        id: 'browser-back',
        kind: 'choice',
        prompt: 'The Back button in a browser returns to the page you visited most recently. Which structure fits?',
        options: ['A queue', 'A set', 'A dictionary', 'A stack'],
        answer: 3,
        explanation: 'The most recent page comes back first. Last in, first out is what a stack promises.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'after_undo',
    params: [['actions', 'string[]']],
    returns: 'string[]',
    examples: [[['bold', 'italic', 'undo', 'title']], [['undo', 'bold']]],
    hidden: [[[]], [['a', 'b', 'undo', 'undo', 'undo']], [['a', 'undo', 'b', 'c', 'undo', 'd']], [['x', 'y', 'z']]],
    solve: (actions: string[]) => {
      const done: string[] = []
      for (const a of actions) {
        if (a === 'undo') done.pop()
        else done.push(a)
      }
      return done
    },
    instructions: 'Write `after_undo(actions)` to return the actions that are still in effect. Each `"undo"` cancels the most recent action that hasn’t been cancelled yet. If there is nothing to undo, ignore it.',
    starter: 'def after_undo(actions):\n    done = []\n    for action in actions:\n        # Either undo the last action or add this one.\n        pass\n    return done\n',
    hints: ['If the action isn’t "undo", append it to `done`.', 'If it is "undo", remove the last item with `done.pop()`.', 'pop on an empty list is an error, so check `if done:` first.'],
    solution: 'def after_undo(actions):\n    done = []\n    for action in actions:\n        if action == "undo":\n            if done:\n                done.pop()\n        else:\n            done.append(action)\n    return done\n',
  },
  takeaways: ['An abstract data type says what a structure does, not how it is built.', 'Stack: last in, first out. Use `append` and `pop` on a list.', 'Queue: first in, first out. Use `deque` with `append` and `popleft`.'],
}

const countingWork: LessonDefinition = {
  slug: 'counting-the-work',
  title: 'Counting the work a program does',
  minutes: 14,
  objectives: ['Explain why algorithms are compared by steps instead of seconds.', 'Count how many times a loop body runs.', 'See how the work grows when the input grows.'],
  sections: [
    {
      kind: 'text',
      title: 'Why not just use a stopwatch?',
      body: 'The same program takes different times on a phone, a laptop and a busy server. Time it twice on one machine and you get two answers.\n\nSo programmers count **steps** instead. The number of steps depends only on the algorithm and its input. The useful question is not “how long does it take?” but “how does the work grow when there is more data?”.',
    },
    {
      kind: 'code',
      title: 'Counting with a counter',
      code: 'def total(numbers):\n    steps = 0\n    result = 0\n    for n in numbers:\n        result += n\n        steps += 1\n    print(len(numbers), "items,", steps, "steps")\n    return result\n\ntotal([5, 1, 4])\ntotal([5, 1, 4, 2, 2, 8])',
      output: '3 items, 3 steps\n6 items, 6 steps',
      notes: ['`steps` counts how often the loop body runs.', 'Twice as many items means twice as many steps. The work grows in line with the input.'],
    },
    {
      kind: 'check',
      check: {
        id: 'double-input',
        kind: 'choice',
        prompt: 'A program looks at each item once. It takes 1,000 steps for 1,000 items. About how many steps does it need for 10,000 items?',
        options: ['1,000', '2,000', '10,000', '1,000,000'],
        answer: 2,
        explanation: 'One step per item means ten times the items needs ten times the steps.',
      },
    },
    {
      kind: 'text',
      title: 'A loop inside a loop',
      body: 'Now compare every item with every item. For each of the 3 items, the inner loop runs 3 times: 3 × 3 = 9 steps. With 6 items it is 6 × 6 = 36.\n\nThe input doubled, but the work became **four** times as big. This is the difference between a program that copes with real data and one that doesn’t.',
    },
    {
      kind: 'playground',
      title: 'Watch it grow',
      body: 'This counts the steps of a loop inside a loop for four input sizes. Each size is double the one before.',
      code: 'for size in [10, 20, 40, 80]:\n    steps = 0\n    for a in range(size):\n        for b in range(size):\n            steps += 1\n    print(size, "items:", steps, "steps")',
      output: '10 items: 100 steps\n20 items: 400 steps\n40 items: 1600 steps\n80 items: 6400 steps',
      tries: ['Remove the line with `for b` and move `steps += 1` one level back. How do the numbers grow now?', 'Predict the steps for 160 items in the original program, then add 160 to the list and check.'],
    },
    {
      kind: 'check',
      check: {
        id: 'nested-steps',
        kind: 'predict',
        prompt: 'What does this print?',
        code: 'steps = 0\nfor a in range(4):\n    for b in range(5):\n        steps += 1\nprint(steps)',
        options: ['20', '9', '5', '4'],
        answer: 0,
        explanation: 'The inner loop runs 5 times for each of the 4 outer rounds, so 4 × 5 = 20.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'steps_to_find',
    params: [
      ['numbers', 'int[]'],
      ['target', 'int'],
    ],
    returns: 'int',
    examples: [
      [[8, 3, 6, 1], 6],
      [[8, 3, 6, 1], 5],
    ],
    hidden: [
      [[], 1],
      [[7], 7],
      [[2, 2, 2], 2],
      [[9, 8, 7, 6, 5], 5],
    ],
    solve: (numbers: number[], target: number) => (numbers.includes(target) ? numbers.indexOf(target) + 1 : numbers.length),
    instructions: 'A search looks at items from the start and stops when it finds `target`. Write `steps_to_find(numbers, target)` to return how many items it looks at.\n\nIf the target isn’t there, the search looks at every item. In the first example it looks at 8, 3 and 6, so the answer is 3.',
    starter: 'def steps_to_find(numbers, target):\n    steps = 0\n    for number in numbers:\n        # Count this item, then decide whether to stop.\n        pass\n    return steps\n',
    hints: ['Add 1 to steps for every item you look at, including the one that matches.', 'After counting, check whether number equals target.', 'Return steps at once when it does.'],
    solution: 'def steps_to_find(numbers, target):\n    steps = 0\n    for number in numbers:\n        steps += 1\n        if number == target:\n            return steps\n    return steps\n',
  },
  takeaways: ['Count steps, not seconds, to compare algorithms fairly.', 'What matters most is how the work grows with the input.', 'One loop grows in line with the input. A loop inside a loop over the same data grows with its square.'],
}

const cases: LessonDefinition = {
  slug: 'best-and-worst-cases',
  title: 'Best case, worst case',
  minutes: 13,
  objectives: ['Describe the best and worst case of an algorithm.', 'Explain why the worst case usually matters most.', 'Stop early when the answer is already known.'],
  sections: [
    {
      kind: 'text',
      title: 'The same program, lucky or unlucky',
      body: 'You look for a friend’s coat on a rack of 50. It might be the first one you touch, or the last. The method is the same, but the work isn’t.\n\n- The **best case** is the input that needs the least work.\n- The **worst case** is the input that needs the most.\n- The **average case** is what you expect over many typical inputs.',
    },
    {
      kind: 'code',
      title: 'A search, measured three times',
      code: 'def looks(numbers, target):\n    count = 0\n    for n in numbers:\n        count += 1\n        if n == target:\n            break\n    return count\n\nshelf = [4, 8, 15, 16, 23, 42]\nprint(looks(shelf, 4))\nprint(looks(shelf, 42))\nprint(looks(shelf, 99))',
      output: '1\n6\n6',
      notes: ['4 is first, so this is the best case: one look.', '42 is last, so every item is checked.', '99 isn’t there. Proving that also takes a look at every item. A missing value is a worst case too.'],
    },
    {
      kind: 'check',
      check: {
        id: 'worst-search',
        kind: 'choice',
        prompt: 'You search a list of 1,000 items from the start. What is the worst case?',
        options: ['1 look', '500 looks', '1,000 looks', 'It can’t be known'],
        answer: 2,
        explanation: 'If the item is last, or missing, you look at all 1,000.',
      },
    },
    {
      kind: 'text',
      title: 'Why plan for the worst?',
      body: 'The worst case is a promise: it will never be slower than this. A page that usually loads quickly but sometimes freezes is not a good page.\n\nIt also tends to happen more than you would think. Searching for something that isn’t there, for instance, is completely ordinary.',
    },
    {
      kind: 'playground',
      title: 'Stop as soon as you know',
      body: 'To show that a list is **not** all positive, one bad number is enough. This program stops there.',
      code: 'def all_positive(numbers):\n    for n in numbers:\n        print("checking", n)\n        if n <= 0:\n            return False\n    return True\n\nprint(all_positive([3, -1, 5, 8]))',
      output: 'checking 3\nchecking -1\nFalse',
      tries: ['Move -1 to the end of the list. How many checks happen now?', 'Make every number positive. Why can’t the function stop early this time?'],
    },
    {
      kind: 'check',
      check: {
        id: 'all-true-case',
        kind: 'choice',
        prompt: 'For `all_positive`, which list of 100 numbers takes the most work?',
        options: ['One whose first number is negative', 'One whose tenth number is zero', 'They all take the same work', 'One where every number is positive'],
        answer: 3,
        explanation: 'With no bad number to stop at, the function has to check all 100 before it can return True.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'is_sorted',
    params: [['numbers', 'int[]']],
    returns: 'bool',
    examples: [[[1, 3, 3, 8]], [[5, 2, 9]]],
    hidden: [[[]], [[4]], [[1, 2, 3, 2]], [[-5, -1, 0]], [[2, 1]]],
    solve: (numbers: number[]) => numbers.every((n, i) => i === 0 || numbers[i - 1]! <= n),
    instructions: 'Write `is_sorted(numbers)` to return True if the numbers never go down from one to the next, and False otherwise. Equal neighbours are fine. An empty list and a list with one number both count as sorted.\n\nStop as soon as you find a pair in the wrong order.',
    starter: 'def is_sorted(numbers):\n    for i in range(1, len(numbers)):\n        # Compare this number with the one before it.\n        pass\n',
    hints: ['The number before `numbers[i]` is `numbers[i - 1]`.', 'If `numbers[i] < numbers[i - 1]`, the order is broken, so return False.', '`return True` goes after the loop, level with `for`.'],
    solution: 'def is_sorted(numbers):\n    for i in range(1, len(numbers)):\n        if numbers[i] < numbers[i - 1]:\n            return False\n    return True\n',
  },
  takeaways: ['Best, worst and average cases describe the same algorithm on different inputs.', 'The worst case is the one you can rely on.', 'Return early when the answer is known. It can’t improve the worst case, but it often saves work.'],
}

const bigO: LessonDefinition = {
  slug: 'big-o-basics',
  title: 'Big O: a short name for growth',
  minutes: 16,
  objectives: ['Read O(1), O(n) and O(n²) aloud and say what they mean.', 'Simplify a step count to its Big O.', 'Replace a loop with a formula when you can.'],
  sections: [
    {
      kind: 'text',
      title: 'Naming the way work grows',
      body: 'You have seen work that grows in line with the input, and work that grows with its square. **Big O** is the short way to write that down. The letter `n` stands for the size of the input.\n\n- **O(1)**, “constant”: the same work however big the input is. Example: `items[0]`.\n- **O(n)**, “linear”: one step per item. Example: adding up a list.\n- **O(n²)**, “quadratic”: every item with every item. Example: a loop inside a loop.',
    },
    {
      kind: 'text',
      title: 'Keep only what matters',
      body: 'Suppose a program takes 3n + 5 steps. With a million items, the 5 makes no difference, and the 3 doesn’t change the **shape** of the growth. So we drop both and say O(n).\n\nIn the same way, n² + n becomes O(n²). When n is 1,000, n² is a million and n is only a thousand. The biggest part decides.',
    },
    {
      kind: 'playground',
      title: 'Compare them side by side',
      body: 'This prints the number of steps for each kind of growth.',
      code: 'print("n", "O(1)", "O(n)", "O(n^2)")\nfor n in [10, 100, 1000]:\n    print(n, 1, n, n * n)',
      output: 'n O(1) O(n) O(n^2)\n10 1 10 100\n100 1 100 10000\n1000 1 1000 1000000',
      tries: ['Add 1000000 to the list. A computer does very roughly ten million simple Python steps a second. Which column would you wait for?', 'Add a column for `3 * n + 5`. Does it behave more like O(n) or O(n²)?'],
    },
    {
      kind: 'check',
      check: {
        id: 'simplify',
        kind: 'choice',
        prompt: 'A program takes n² + 10n + 200 steps. What is its Big O?',
        options: ['O(n²)', 'O(200)', 'O(10n)', 'O(n² + 10n)'],
        answer: 0,
        explanation: 'For large n, the n² part is far bigger than the rest, so the smaller parts are dropped.',
      },
    },
    {
      kind: 'check',
      check: {
        id: 'name-it',
        kind: 'choice',
        prompt: 'What is the Big O of this function?',
        code: 'def last(items):\n    return items[-1]',
        options: ['O(1)', 'O(n)', 'O(n²)', 'It depends on the values'],
        answer: 0,
        explanation: 'Reading one position takes the same single step for 10 items or 10 million.',
      },
    },
    {
      kind: 'text',
      title: 'Sometimes the loop can go',
      body: 'Five people all shake hands once. How many handshakes? You could count pairs with two loops, which is O(n²). Or think: each of the 5 people shakes 4 hands, so 5 × 4 = 20, but that counts every handshake twice. The answer is 20 ÷ 2 = 10.\n\nThat is one calculation for any number of people: O(1).',
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'handshakes',
    params: [['people', 'int']],
    returns: 'int',
    examples: [[5], [2]],
    hidden: [[0], [1], [3], [1000], [100_000_000]],
    solve: (people: number) => (people * (people - 1)) / 2,
    instructions: 'Write `handshakes(people)` to return how many handshakes there are when everyone shakes hands with everyone else exactly once.\n\nOne of the tests has 100 million people. Counting with loops would take far too long, so use a calculation.',
    starter: 'def handshakes(people):\n    # No loop needed.\n    pass\n',
    hints: ['Each person shakes hands with people - 1 others.', 'people * (people - 1) counts every handshake twice.', 'Divide with // so the result stays a whole number.'],
    solution: 'def handshakes(people):\n    return people * (people - 1) // 2\n',
  },
  takeaways: ['Big O describes how work grows as the input grows.', 'Drop constants and smaller parts: 3n + 5 is O(n), and n² + n is O(n²).', 'O(1) beats O(n), and O(n) beats O(n²), once the input is large.'],
}

const readingLoops: LessonDefinition = {
  slug: 'big-o-of-loops',
  title: 'Reading Big O from code',
  minutes: 15,
  objectives: ['Work out the Big O of loops that follow or contain each other.', 'Notice hidden loops in built-in operations.', 'Recognise O(log n) when the input is halved each time.'],
  sections: [
    {
      kind: 'text',
      title: 'Two rules cover most code',
      body: '- **One after the other: add.** Two separate loops over the data take n + n = 2n steps. Drop the 2: O(n).\n- **One inside the other: multiply.** A loop over the data inside another takes n × n steps: O(n²).\n\nIndentation shows you which one you have.',
    },
    {
      kind: 'code',
      title: 'Spot the difference',
      code: 'n = 50\n\nsteps = 0\nfor a in range(n):\n    steps += 1\nfor b in range(n):\n    steps += 1\nprint("one after the other:", steps)\n\nsteps = 0\nfor a in range(n):\n    for b in range(n):\n        steps += 1\nprint("one inside the other:", steps)',
      output: 'one after the other: 100\none inside the other: 2500',
      notes: ['Both versions have two loops. Where the second one sits decides everything.'],
    },
    {
      kind: 'check',
      check: {
        id: 'hidden-loop',
        kind: 'choice',
        prompt: '`names` is a list of n names. What is the Big O of this code?',
        code: 'for name in names:\n    if names.count(name) > 1:\n        print(name)',
        options: ['O(1)', 'O(n)', 'O(n²)', 'O(2n)'],
        answer: 2,
        explanation: '`count` goes through the whole list itself. It is a hidden loop inside the loop you can see, so the work is n × n. `in`, `max`, `sum` and `index` on a list hide loops too.',
      },
    },
    {
      kind: 'text',
      title: 'Halving is very fast',
      body: 'Guess a number from 1 to 100. Ask “is it above 50?” and half the numbers are gone. Each question halves what is left: 100, 50, 25, 12, 6, 3, 1. Six halvings are enough to get down to one.\n\nWork that halves the input each time is **O(log n)**. For a million items that is about 20 steps.',
    },
    {
      kind: 'playground',
      title: 'How many halvings?',
      body: 'This prints each size on the way from 100 down to 1.',
      code: 'n = 100\nsteps = 0\nwhile n > 1:\n    n = n // 2\n    steps += 1\n    print(n)\nprint("steps:", steps)',
      output: '50\n25\n12\n6\n3\n1\nsteps: 6',
      tries: ['Start with 200. Twice the input needs how many extra steps?', 'Start with 1000000 and remove `print(n)`. Were you close?'],
    },
    {
      kind: 'check',
      check: {
        id: 'order-growth',
        kind: 'choice',
        prompt: 'Which list goes from fastest to slowest for large inputs?',
        options: ['O(n), O(log n), O(1), O(n²)', 'O(1), O(log n), O(n), O(n²)', 'O(1), O(n), O(log n), O(n²)', 'O(n²), O(n), O(log n), O(1)'],
        answer: 1,
        explanation: 'For a million items: 1 step, about 20 steps, a million steps, and a million million steps.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'rounds_left',
    params: [['players', 'int']],
    returns: 'int',
    examples: [[8], [5]],
    hidden: [[1], [2], [3], [64], [1000], [1_000_000_000]],
    solve: (players: number) => {
      let rounds = 0
      for (let p = players; p > 1; p = Math.ceil(p / 2)) rounds++
      return rounds
    },
    instructions: 'In a knockout tournament, players meet in pairs and each loser goes home. If the number is odd, one player goes through without playing. Write `rounds_left(players)` to return how many rounds it takes to find the winner.\n\nWith 5 players: 5 becomes 3, then 2, then 1. That is 3 rounds.',
    starter: 'def rounds_left(players):\n    rounds = 0\n    # Keep going while more than one player is left.\n    return rounds\n',
    hints: ['Use `while players > 1:` and add 1 to rounds each time.', 'Half the players go through, rounded up for an odd number.', '`(players + 1) // 2` halves and rounds up.'],
    solution: 'def rounds_left(players):\n    rounds = 0\n    while players > 1:\n        players = (players + 1) // 2\n        rounds += 1\n    return rounds\n',
  },
  takeaways: ['Loops one after the other add. Loops inside each other multiply.', 'Operations such as `in`, `count` and `max` on a list are loops too.', 'Halving the input each time is O(log n), which stays tiny even for huge inputs.'],
}

const tradeOffs: LessonDefinition = {
  slug: 'space-and-trade-offs',
  title: 'Trading memory for speed',
  minutes: 16,
  objectives: ['Describe how much extra memory a program uses.', 'Replace an inner loop with a set.', 'Weigh time against memory.'],
  sections: [
    {
      kind: 'text',
      title: 'Memory has a Big O too',
      body: '**Space complexity** says how much extra memory a program needs as the input grows. Adding up a list needs one total, whatever its size: O(1) space. Making a doubled copy of a list needs a new item for each old one: O(n) space.\n\nThe input itself usually isn’t counted, only what your program adds.',
    },
    {
      kind: 'check',
      check: {
        id: 'space-of-copy',
        kind: 'choice',
        prompt: 'How much extra space does this use for a list of n numbers?',
        code: 'def squares(numbers):\n    result = []\n    for n in numbers:\n        result.append(n * n)\n    return result',
        options: ['O(1)', 'O(n)', 'O(n²)', 'None'],
        answer: 1,
        explanation: '`result` ends up with one item for each number, so the extra memory grows in line with the input.',
      },
    },
    {
      kind: 'text',
      title: 'A slow search for a pair',
      body: 'Do any two numbers in a list add up to 10? The direct way compares every number with every later one. That is a loop inside a loop: O(n²).\n\nNow look at it from one number’s side. If you hold a 3, only a 7 will do. So the real question is “have I seen a 7?”, and a set answers that in about one step.',
    },
    {
      kind: 'trace',
      caption: 'The program looks for two numbers that make 10. The set remembers everything seen so far.',
      code: 'seen = set()\nfor n in [3, 9, 7]:\n    if 10 - n in seen:\n        print("found", 10 - n, n)\n    seen.add(n)',
      steps: [
        { line: 1, note: 'Nothing has been seen yet.', vars: { seen: '{}' } },
        { line: 3, note: '3 needs a 7. It isn’t in the set.', vars: { seen: '{}', n: '3' } },
        { line: 5, note: '3 is remembered.', vars: { seen: '{3}', n: '3' } },
        { line: 3, note: '9 needs a 1. It isn’t there.', vars: { seen: '{3}', n: '9' } },
        { line: 5, note: '9 is remembered.', vars: { seen: '{3, 9}', n: '9' } },
        { line: 3, note: '7 needs a 3, and 3 is in the set.', vars: { seen: '{3, 9}', n: '7' } },
        { line: 4, note: 'The pair is found after one trip through the list.', vars: { seen: '{3, 9}', n: '7' }, output: 'found 3 7' },
      ],
    },
    {
      kind: 'text',
      title: 'Was it worth it?',
      body: 'The time went from O(n²) to O(n). The price is a set that can grow to n items: O(n) space instead of O(1).\n\nThat is a **trade-off**. Here it is a very good one, since memory is cheap and waiting isn’t. You will make this same trade again and again in the problem library.',
    },
    {
      kind: 'check',
      check: {
        id: 'set-not-list',
        kind: 'choice',
        prompt: 'In the program above, what happens if `seen` is a list instead of a set?',
        options: ['It gives the same answers, but is O(n²) again', 'It gives wrong answers', 'It becomes faster', 'Nothing changes'],
        answer: 0,
        explanation: '`in` on a list checks the items one by one. That hides a loop inside your loop, so the speed-up is lost.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'has_pair',
    params: [
      ['numbers', 'int[]'],
      ['target', 'int'],
    ],
    returns: 'bool',
    examples: [
      [[3, 9, 7], 10],
      [[5, 1, 2], 10],
    ],
    hidden: [
      [[], 0],
      [[5], 10],
      [[5, 5], 10],
      [[-4, 6, 1], 2],
      // No pair of even numbers makes 1, and checking every pair would take far too long.
      [Array.from({ length: 40_000 }, (_, i) => i * 2), 1],
    ],
    solve: (numbers: number[], target: number) => {
      const seen = new Set<number>()
      return numbers.some((n) => seen.has(target - n) || !seen.add(n))
    },
    instructions: 'Write `has_pair(numbers, target)` to return True if two different items in the list add up to `target`, and False otherwise. The same item can’t be used twice, but two equal items can be a pair.\n\nOne of the tests has 40,000 numbers. Comparing every pair is too slow for it.',
    starter: 'def has_pair(numbers, target):\n    seen = set()\n    # For each number, which partner does it need?\n    pass\n',
    hints: ['The partner of `n` is `target - n`.', 'Check for the partner first, and add n to `seen` afterwards. That way an item never pairs with itself.', 'Return False after the loop, once every number has been checked.'],
    solution: 'def has_pair(numbers, target):\n    seen = set()\n    for n in numbers:\n        if target - n in seen:\n            return True\n        seen.add(n)\n    return False\n',
  },
  takeaways: ['Space complexity measures the extra memory a program needs.', 'A set or dictionary can often replace an inner loop, turning O(n²) into O(n).', 'Faster programs often use more memory. Decide whether the trade is worth it.'],
}

export const DATA_STRUCTURE_LESSONS = [choosing, promises]
export const ALGORITHM_LESSONS = [countingWork, cases]
export const BIG_O_LESSONS = [bigO, readingLoops, tradeOffs]
