import type { LessonDefinition } from './types.ts'

const arrayCosts: LessonDefinition = {
  slug: 'how-arrays-work',
  title: 'How a list is stored',
  minutes: 15,
  objectives: ['Explain why reading any position is fast.', 'Explain why inserting at the front is slow.', 'Choose the cheap end of a list to add and remove.'],
  sections: [
    {
      kind: 'text',
      title: 'A row of numbered boxes',
      body: 'An **array** keeps its items side by side in memory, like a row of boxes with numbers on them. Python’s list is built on an array.\n\nTo read `items[500]`, the computer works out where box 500 is and goes straight there. It doesn’t pass the other boxes, so reading or changing any position is **O(1)**.',
    },
    {
      kind: 'text',
      title: 'No gaps allowed',
      body: 'The boxes must stay side by side. To insert at the front, every item has to move one box to the right first. To remove from the front, they all move back.\n\n- Add or remove at the **end**: nothing moves. O(1).\n- Add or remove at the **front**: everything moves. O(n).',
    },
    {
      kind: 'trace',
      caption: 'Inserting 9 at the front by hand. Each item moves one place to the right, starting from the end.',
      code: 'items = [4, 6]\nitems.append(0)\nitems[2] = items[1]\nitems[1] = items[0]\nitems[0] = 9\nprint(items)',
      steps: [
        { line: 1, note: 'Two items sit side by side.', vars: { items: '[4, 6]' } },
        { line: 2, note: 'One more box is added at the end to make room.', vars: { items: '[4, 6, 0]' } },
        { line: 3, note: '6 moves right.', vars: { items: '[4, 6, 6]' } },
        { line: 4, note: '4 moves right.', vars: { items: '[4, 4, 6]' } },
        { line: 5, note: 'The first box is free for 9.', vars: { items: '[9, 4, 6]' } },
        { line: 6, note: 'Two items had to move. With a million, a million would.', vars: { items: '[9, 4, 6]' }, output: '[9, 4, 6]' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'cheap-end',
        kind: 'choice',
        prompt: 'Which of these is O(1) for a list with n items?',
        options: ['`items.insert(0, x)`', '`items.pop(0)`', '`x in items`', '`items.append(x)`'],
        answer: 3,
        explanation: 'append adds at the end, where nothing has to move. insert(0, x) and pop(0) shift every item, and `in` may look at every item.',
      },
    },
    {
      kind: 'playground',
      title: 'Try it',
      body: '`insert(position, value)` does the shifting for you. It is one line to write, but not one step to run.',
      code: 'items = ["b", "c", "d"]\nitems.insert(0, "a")\nprint(items)\nitems.insert(2, "!")\nprint(items)\nprint(items.pop())\nprint(items)',
      output: "['a', 'b', 'c', 'd']\n['a', 'b', '!', 'c', 'd']\nd\n['a', 'b', '!', 'c']",
      tries: ['Change `items.pop()` to `items.pop(0)`. Which item comes out, and how many have to move?', 'Insert at position 100. Is it an error?'],
    },
    {
      kind: 'text',
      title: 'Lists that grow',
      body: 'In some languages an array has a fixed size. Python’s list is a **dynamic array**: when it runs out of boxes, it moves everything to a bigger row with spare room.\n\nThat move is slow, but it happens rarely. Spread over many appends, each one still costs about one step.',
    },
    {
      kind: 'check',
      check: {
        id: 'moves-at-front',
        kind: 'choice',
        prompt: 'A list has 8 items. How many have to move when you insert a new one at index 5?',
        options: ['0', '3', '5', '8'],
        answer: 1,
        explanation: 'The items at index 5, 6 and 7 each move one place right. The five before them stay where they are.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'rotate_right',
    params: [['numbers', 'int[]']],
    returns: 'int[]',
    examples: [[[1, 2, 3, 4]], [[7]]],
    hidden: [[[]], [[1, 2]], [[5, 5, 6]], [[-1, 0, 1, 2, 3]]],
    solve: (numbers: number[]) => (numbers.length ? [numbers.at(-1)!, ...numbers.slice(0, -1)] : []),
    instructions: 'Write `rotate_right(numbers)` to move every item one place to the right. The last item goes to the front. Return the list.\n\n`[1, 2, 3, 4]` becomes `[4, 1, 2, 3]`. An empty list stays empty.',
    starter: 'def rotate_right(numbers):\n    if not numbers:\n        return numbers\n    last = numbers[-1]\n    # Move the others right, then put last at the front.\n    return numbers\n',
    hints: ['Work from the end towards the front, so you don’t overwrite an item before you’ve moved it.', '`for i in range(len(numbers) - 1, 0, -1):` counts down from the last index to 1.', 'Inside the loop, `numbers[i] = numbers[i - 1]`. After it, `numbers[0] = last`.'],
    solution: 'def rotate_right(numbers):\n    if not numbers:\n        return numbers\n    last = numbers[-1]\n    for i in range(len(numbers) - 1, 0, -1):\n        numbers[i] = numbers[i - 1]\n    numbers[0] = last\n    return numbers\n',
  },
  takeaways: ['An array keeps items side by side, so any position is O(1) to read.', 'Adding or removing at the end is O(1). At the front it is O(n), because everything shifts.', 'A Python list grows by itself, and append is still O(1) on average.'],
}

const inPlace: LessonDefinition = {
  slug: 'changing-a-list-in-place',
  title: 'Rearranging a list in place',
  minutes: 16,
  objectives: ['Swap two items.', 'Use a second index to mark where the next item goes.', 'Explain when working in place is worth it.'],
  sections: [
    {
      kind: 'text',
      title: 'No second list',
      body: 'Building a new list is often the clearest way. But it needs O(n) extra space. Working **in place** means rearranging the items inside the list you already have, with only a few extra variables: O(1) space.',
    },
    {
      kind: 'code',
      title: 'Swapping two items',
      code: 'items = ["a", "b", "c"]\nitems[0], items[2] = items[2], items[0]\nprint(items)',
      output: "['c', 'b', 'a']",
      notes: ['Python works out both values on the right first, then stores them.', 'Writing `items[0] = items[2]` and then `items[2] = items[0]` would not work. The first line overwrites "a", so it is lost.'],
    },
    {
      kind: 'check',
      check: {
        id: 'lost-value',
        kind: 'predict',
        prompt: 'What does this print?',
        code: 'x = [1, 2]\nx[0] = x[1]\nx[1] = x[0]\nprint(x)',
        options: ['[2, 2]', '[2, 1]', '[1, 2]', '[1, 1]'],
        answer: 0,
        explanation: 'The first line replaces the 1 with 2, so the 1 is gone. Both places end up holding 2.',
      },
    },
    {
      kind: 'text',
      title: 'One index reads, one writes',
      body: 'Say you want to keep only the even numbers, in place. Use two indices.\n\n- **read** visits every item.\n- **write** marks where the next kept item goes. It only moves forward when you keep something.\n\n`write` is never ahead of `read`, so you never overwrite an item you haven’t looked at.',
    },
    {
      kind: 'trace',
      caption: 'Keeping the even numbers. write only moves when something is kept.',
      code: 'items = [3, 4, 8]\nwrite = 0\nfor read in range(len(items)):\n    if items[read] % 2 == 0:\n        items[write] = items[read]\n        write += 1\nprint(items[:write])',
      steps: [
        { line: 2, note: 'The first kept item will go to position 0.', vars: { items: '[3, 4, 8]', write: '0' } },
        { line: 4, note: '3 is odd, so it isn’t kept and write stays.', vars: { items: '[3, 4, 8]', read: '0', write: '0' } },
        { line: 5, note: '4 is even. It is copied to position 0.', vars: { items: '[4, 4, 8]', read: '1', write: '0' } },
        { line: 6, note: 'The next kept item goes to position 1.', vars: { items: '[4, 4, 8]', read: '1', write: '1' } },
        { line: 5, note: '8 is even. It is copied to position 1.', vars: { items: '[4, 8, 8]', read: '2', write: '1' } },
        { line: 6, note: 'Two items have been kept.', vars: { items: '[4, 8, 8]', read: '2', write: '2' } },
        { line: 7, note: 'Only the first two places count. What is left after them is old.', vars: { items: '[4, 8, 8]', read: '2', write: '2' }, output: '[4, 8]' },
      ],
    },
    {
      kind: 'playground',
      title: 'Reverse in place',
      body: 'Two indices can also start at both ends and walk towards each other, swapping as they go.',
      code: 'items = [1, 2, 3, 4, 5]\nleft = 0\nright = len(items) - 1\nwhile left < right:\n    items[left], items[right] = items[right], items[left]\n    left += 1\n    right -= 1\nprint(items)',
      output: '[5, 4, 3, 2, 1]',
      tries: ['Add `print(left, right, items)` as the last line inside the loop, to watch each swap.', 'Remove the 5. Does it still work with an even number of items?'],
    },
    {
      kind: 'check',
      check: {
        id: 'write-meaning',
        kind: 'choice',
        prompt: 'When the read and write loop is finished, what does `write` tell you?',
        options: ['How many items were kept', 'How many items were removed', 'The length of the original list', 'The last item that was kept'],
        answer: 0,
        explanation: 'It starts at 0 and goes up by one for each item kept, so it ends as their count.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'zeros_to_end',
    params: [['numbers', 'int[]']],
    returns: 'int[]',
    examples: [[[0, 5, 0, 3, 8]], [[1, 2]]],
    hidden: [[[]], [[0]], [[0, 0, 1]], [[4, 0]], [[0, -1, 0, 0, -2]]],
    solve: (numbers: number[]) => [...numbers.filter((n) => n !== 0), ...numbers.filter((n) => n === 0)],
    instructions: 'Write `zeros_to_end(numbers)` to move every 0 to the end and keep the other numbers in their order. Return the list.\n\nTry to do it in place, with a read index and a write index.',
    starter: 'def zeros_to_end(numbers):\n    write = 0\n    for read in range(len(numbers)):\n        # When this item isn’t 0, where should it go?\n        pass\n    return numbers\n',
    hints: ['Only act when `numbers[read] != 0`.', 'Swap `numbers[write]` and `numbers[read]`, then add 1 to write.', 'Because you swap instead of copying, the zeros move to the back by themselves.'],
    solution: 'def zeros_to_end(numbers):\n    write = 0\n    for read in range(len(numbers)):\n        if numbers[read] != 0:\n            numbers[write], numbers[read] = numbers[read], numbers[write]\n            write += 1\n    return numbers\n',
  },
  takeaways: ['`a, b = b, a` swaps two values safely.', 'In place means O(1) extra space.', 'A read index visits every item, and a write index marks where the next kept one goes.'],
}

const walkingText: LessonDefinition = {
  slug: 'comparing-text-from-both-ends',
  title: 'Checking text from both ends',
  minutes: 14,
  objectives: ['Treat text as a row of characters.', 'Compare characters from both ends with two indices.', 'Ignore capitals and spaces when they don’t matter.'],
  sections: [
    {
      kind: 'text',
      title: 'Text is a row of characters',
      body: 'A string works like a list of characters that can’t be changed. `word[0]` is the first, `word[-1]` the last, and `len(word)` is how many there are. What you learned about arrays applies here too: reading a position is O(1), and going through all of it is O(n).\n\nA **palindrome** reads the same in both directions, like “level” or “noon”. Checking for one is a good exercise in moving two indices.',
    },
    {
      kind: 'text',
      title: 'Compare the ends, then move in',
      body: 'Put one finger on the first letter and one on the last. If they differ, it isn’t a palindrome, and you are finished. If they match, move both fingers inwards and compare again.\n\nWhen the fingers meet, every pair has matched.',
    },
    {
      kind: 'trace',
      caption: 'The outer letters match, but the inner ones don’t.',
      code: 'word = "abca"\nleft = 0\nright = len(word) - 1\nsame = True\nwhile left < right:\n    if word[left] != word[right]:\n        same = False\n        break\n    left += 1\n    right -= 1\nprint(same)',
      steps: [
        { line: 3, note: 'One index at each end.', vars: { left: '0', right: '3' } },
        { line: 6, note: 'word[0] and word[3] are both "a". They match.', vars: { left: '0', right: '3', same: 'True' } },
        { line: 10, note: 'Both indices have moved inwards.', vars: { left: '1', right: '2', same: 'True' } },
        { line: 6, note: 'word[1] is "b" and word[2] is "c". They differ.', vars: { left: '1', right: '2', same: 'True' } },
        { line: 7, note: 'One difference settles it.', vars: { left: '1', right: '2', same: 'False' } },
        { line: 11, note: 'The loop has stopped early.', vars: { left: '1', right: '2', same: 'False' }, output: 'False' },
      ],
    },
    {
      kind: 'check',
      check: {
        id: 'pairs-checked',
        kind: 'choice',
        prompt: 'How many pairs of letters are compared for the palindrome “racecar”?',
        options: ['3', '4', '6', '7'],
        answer: 0,
        explanation: 'r and r, a and a, c and c. The e in the middle has no partner, so it needs no check.',
      },
    },
    {
      kind: 'playground',
      title: 'Clean the text first',
      body: '“Never odd or even” is a palindrome if you ignore spaces and capitals. This program keeps only letters and digits, in lower case.',
      code: 'phrase = "Never odd or even"\nclean = ""\nfor ch in phrase:\n    if ch.isalnum():\n        clean += ch.lower()\nprint(clean)\nprint(clean == clean[::-1])',
      output: 'neveroddoreven\nTrue',
      tries: ['`clean[::-1]` is the text reversed. Print it to see.', 'Change the phrase to `"Was it a car or a cat I saw?"`. What happens to the question mark?'],
    },
    {
      kind: 'check',
      check: {
        id: 'reverse-cost',
        kind: 'choice',
        prompt: '`word == word[::-1]` is a shorter way to check. What does the two-index version do better?',
        options: ['It handles capitals', 'It works on longer words', 'Nothing. It only looks more complicated', 'It can stop early and makes no copy of the text'],
        answer: 3,
        explanation: 'Reversing makes a full copy, which is O(n) space. Two indices need O(1) space and stop at the first difference.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'is_palindrome',
    params: [['text', 'string']],
    returns: 'bool',
    examples: [['Level'], ['hello']],
    hidden: [[''], ['a'], ['ab'], ['Noon'], ['abca'], ['Madam']],
    solve: (text: string) => text.toLowerCase() === [...text.toLowerCase()].reverse().join(''),
    instructions: 'Write `is_palindrome(text)` to return True if the word reads the same in both directions, ignoring capitals. The text has only letters. Empty text counts as a palindrome.',
    starter: 'def is_palindrome(text):\n    text = text.lower()\n    left = 0\n    right = len(text) - 1\n    # Compare the two ends and move inwards.\n    pass\n',
    hints: ['Loop with `while left < right:`.', 'If `text[left] != text[right]`, return False.', 'Otherwise add 1 to left and take 1 from right. Return True after the loop.'],
    solution: 'def is_palindrome(text):\n    text = text.lower()\n    left = 0\n    right = len(text) - 1\n    while left < right:\n        if text[left] != text[right]:\n            return False\n        left += 1\n        right -= 1\n    return True\n',
  },
  takeaways: ['Text can be read by position, just like a list.', 'Two indices moving inwards compare both ends in one pass.', 'Decide early whether capitals, spaces and punctuation count, and clean the text first.'],
}

const buildingText: LessonDefinition = {
  slug: 'building-text',
  title: 'Building text piece by piece',
  minutes: 15,
  objectives: ['Explain why text can’t be changed in place.', 'Collect pieces in a list and join them.', 'Group repeated characters as you go through text.'],
  sections: [
    {
      kind: 'text',
      title: 'Text never changes',
      body: 'Strings are **immutable**: once made, they stay as they are. `word[0] = "J"` is an error. Methods like `word.upper()` don’t change `word`. They return new text, which you need to store.',
    },
    {
      kind: 'check',
      check: {
        id: 'upper-ignored',
        kind: 'predict',
        prompt: 'What does this print?',
        code: 'name = "ada"\nname.upper()\nprint(name)',
        options: ['ADA', 'ada', 'Ada', 'None'],
        answer: 1,
        explanation: '`name.upper()` makes new text, but nothing stores it. `name = name.upper()` would.',
      },
    },
    {
      kind: 'text',
      title: 'Collect, then join',
      body: 'Each `result += piece` may copy all the text so far into a new string. In a long loop that copying can add up to O(n²).\n\nThe usual way is to append the pieces to a list, which is cheap, and turn them into one string at the end with `join`.',
    },
    {
      kind: 'code',
      title: 'How join works',
      code: 'parts = ["red", "green", "blue"]\nprint("".join(parts))\nprint(", ".join(parts))\nprint("-".join("abc"))',
      output: 'redgreenblue\nred, green, blue\na-b-c',
      notes: ['The text before the dot goes **between** the pieces. Empty text means nothing goes between them.', 'Every piece must be text. Convert numbers first, with `str(n)`.'],
    },
    {
      kind: 'playground',
      title: 'Groups of equal letters',
      body: 'This program walks through the text and counts how long each run of equal letters is. When the letter changes, the run is finished.',
      code: 'text = "aaabcc"\ncount = 1\nfor i in range(1, len(text)):\n    if text[i] == text[i - 1]:\n        count += 1\n    else:\n        print(text[i - 1], count)\n        count = 1\nprint(text[-1], count)',
      output: 'a 3\nb 1\nc 2',
      tries: ['Remove the last line. Which group is missing, and why?', 'Change the text to `"aabaa"`. Are the two groups of a counted together?'],
    },
    {
      kind: 'check',
      check: {
        id: 'last-group',
        kind: 'choice',
        prompt: 'Why does the program need a print after the loop?',
        options: ['To print an empty line', 'Because the last group never meets a different letter', 'Because the loop skips the first letter', 'It doesn’t need one'],
        answer: 1,
        explanation: 'A group is only reported when a different letter follows it. Nothing follows the last group, so it has to be handled after the loop.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'compress',
    params: [['text', 'string']],
    returns: 'string',
    examples: [['aaabcc'], ['z']],
    hidden: [[''], ['abc'], ['aabaa'], ['xxxxxxxxxxxx']],
    solve: (text: string) => text.replace(/(.)\1*/g, (run) => run[0] + String(run.length)),
    instructions: 'Write `compress(text)` to shorten runs of equal letters. Write each letter once, followed by how many times it appears in a row.\n\n`"aaabcc"` becomes `"a3b1c2"`. Empty text stays empty.',
    starter: 'def compress(text):\n    if text == "":\n        return ""\n    parts = []\n    count = 1\n    # Use the pattern from the example, but collect the pieces in parts.\n    return "".join(parts)\n',
    hints: ['Where the example prints a group, append `text[i - 1] + str(count)` to parts.', 'Set count back to 1 when a new group starts.', 'Don’t forget to append the last group after the loop.'],
    solution: 'def compress(text):\n    if text == "":\n        return ""\n    parts = []\n    count = 1\n    for i in range(1, len(text)):\n        if text[i] == text[i - 1]:\n            count += 1\n        else:\n            parts.append(text[i - 1] + str(count))\n            count = 1\n    parts.append(text[-1] + str(count))\n    return "".join(parts)\n',
  },
  takeaways: ['Text can’t be changed in place. Methods return new text that you need to store.', 'Collect pieces in a list and finish with `"".join(parts)`.', 'When you group items in a loop, remember the last group.'],
}

const hashing: LessonDefinition = {
  slug: 'how-hash-tables-work',
  title: 'Why dictionaries are so fast',
  minutes: 16,
  objectives: ['Describe how a hash function picks a place for a key.', 'Explain what a collision is and how it is handled.', 'Say what can be used as a key.'],
  sections: [
    {
      kind: 'text',
      title: 'A cloakroom with a rule',
      body: 'Imagine a cloakroom with 10 hooks and one rule: hang your coat on the hook that matches the last digit of your phone number. Nobody has to search for a coat. The number itself says where to look.\n\nDictionaries and sets work like this. A **hash function** turns a key into a number, and that number picks a **bucket**. To find the key again, Python does the same sum and looks in the same bucket. That is why lookups are O(1) on average, however much is stored.',
    },
    {
      kind: 'code',
      title: 'A very simple hash function',
      code: 'buckets = 5\nfor key in [12, 30, 7]:\n    print(key, "goes in bucket", key % buckets)',
      output: '12 goes in bucket 2\n30 goes in bucket 0\n7 goes in bucket 2',
      notes: ['`key % buckets` is always from 0 to 4, so it is always a real bucket.', '12 and 7 both land in bucket 2. That is a **collision**.'],
    },
    {
      kind: 'text',
      title: 'When two keys share a bucket',
      body: 'Collisions are normal. One way to handle them is to let each bucket hold a short list. To find a key, go to its bucket and check the few items there.\n\nThis stays fast as long as buckets stay short. A good hash function spreads the keys out, and the table grows when it gets full. In the worst case, everything lands in one bucket and a lookup is O(n), but that is very rare.',
    },
    {
      kind: 'check',
      check: {
        id: 'which-bucket',
        kind: 'choice',
        prompt: 'With 10 buckets and `key % 10`, which two keys collide?',
        options: ['23 and 53', '14 and 41', '10 and 11', '5 and 50'],
        answer: 0,
        explanation: '23 % 10 and 53 % 10 are both 3.',
      },
    },
    {
      kind: 'playground',
      title: 'Build a tiny hash table',
      body: 'Each bucket is a list. The program puts four keys away, then looks one up by checking a single bucket.',
      code: 'table = [[], [], [], []]\nfor key in [5, 8, 13, 2]:\n    table[key % 4].append(key)\nprint(table)\n\nwanted = 13\nprint(wanted in table[wanted % 4])',
      output: '[[8], [5, 13], [2], []]\nTrue',
      tries: ['Look up 6 instead. Which bucket is checked, and how many items are in it?', 'Change the keys to 4, 8, 12 and 16. Why is this table no better than a list?'],
    },
    {
      kind: 'text',
      title: 'What can be a key?',
      body: 'A key must never change, or its bucket would change and Python couldn’t find it again. Numbers, text and tuples are fine. Lists and dictionaries are not: using one as a key gives the error `unhashable type`.\n\nIf you need a list as a key, turn it into a tuple first: `tuple(items)`.',
    },
    {
      kind: 'check',
      check: {
        id: 'valid-key',
        kind: 'choice',
        prompt: 'Which of these can’t be a dictionary key?',
        options: ['"Ada"', '42', '(3, 4)', '[3, 4]'],
        answer: 3,
        explanation: 'A list can change after it is stored, so Python doesn’t allow it. The tuple (3, 4) can’t change, so it works.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'bucket_sizes',
    params: [
      ['keys', 'int[]'],
      ['buckets', 'int'],
    ],
    returns: 'int[]',
    examples: [
      [[5, 8, 13, 2], 4],
      [[], 3],
    ],
    hidden: [
      [[1, 2, 3], 1],
      [[10, 20, 30], 10],
      [[0, 1, 2, 3, 4, 5, 6], 3],
    ],
    solve: (keys: number[], buckets: number) => {
      const sizes = Array.from({ length: buckets }, () => 0)
      for (const k of keys) sizes[k % buckets]!++
      return sizes
    },
    instructions: 'Each key goes in bucket `key % buckets`. Write `bucket_sizes(keys, buckets)` to return a list with the number of keys in each bucket, from bucket 0 up.\n\nWith 4 buckets, the keys 5, 8, 13 and 2 give `[1, 2, 1, 0]`.',
    starter: 'def bucket_sizes(keys, buckets):\n    sizes = [0] * buckets\n    # Add 1 to the right place for each key.\n    pass\n',
    hints: ['`[0] * buckets` makes a list with that many zeros.', 'For each key, the place is `key % buckets`.', 'Use `sizes[key % buckets] += 1`, and return sizes after the loop.'],
    solution: 'def bucket_sizes(keys, buckets):\n    sizes = [0] * buckets\n    for key in keys:\n        sizes[key % buckets] += 1\n    return sizes\n',
  },
  takeaways: ['A hash function turns a key into the place where it is stored.', 'Collisions happen, and are handled inside the bucket.', 'Dictionary and set lookups are O(1) on average. Keys must be values that can’t change.'],
}

const mapPatterns: LessonDefinition = {
  slug: 'hash-map-patterns',
  title: 'Three patterns to remember',
  minutes: 17,
  objectives: ['Use a dictionary to count, to remember positions, and to group.', 'Solve a problem in two passes.', 'Recognise these patterns in new problems.'],
  sections: [
    {
      kind: 'text',
      title: 'The same few ideas, again and again',
      body: 'A large share of interview problems come down to one of three uses of a dictionary:\n\n- **Count:** how many times does each thing appear?\n- **Remember where:** at which position did I see this?\n- **Group:** which things belong together?\n\nYou have counted before. Here are the other two.',
    },
    {
      kind: 'trace',
      caption: 'Remembering where. The dictionary links each letter to the last position it was seen at.',
      code: 'last = {}\nfor i, ch in enumerate("aba"):\n    if ch in last:\n        print(ch, "came back after", i - last[ch])\n    last[ch] = i',
      steps: [
        { line: 1, note: 'No letters have been seen.', vars: { last: '{}' } },
        { line: 5, note: '"a" was seen at position 0.', vars: { last: '{"a": 0}', i: '0', ch: '"a"' } },
        { line: 5, note: '"b" was seen at position 1.', vars: { last: '{"a": 0, "b": 1}', i: '1', ch: '"b"' } },
        { line: 3, note: '"a" is already a key.', vars: { last: '{"a": 0, "b": 1}', i: '2', ch: '"a"' } },
        { line: 4, note: 'Now at 2, last seen at 0. The gap is 2.', vars: { last: '{"a": 0, "b": 1}', i: '2', ch: '"a"' }, output: 'a came back after 2' },
        { line: 5, note: 'The newer position replaces the old one.', vars: { last: '{"a": 2, "b": 1}', i: '2', ch: '"a"' } },
      ],
    },
    {
      kind: 'playground',
      title: 'Grouping',
      body: 'Each key holds a list. The first time a key appears, its list is created.',
      code: 'words = ["ant", "bee", "ape", "cat", "bat"]\ngroups = {}\nfor word in words:\n    first = word[0]\n    if first not in groups:\n        groups[first] = []\n    groups[first].append(word)\nprint(groups)',
      output: "{'a': ['ant', 'ape'], 'b': ['bee', 'bat'], 'c': ['cat']}",
      tries: ['Group by length instead, with `len(word)` as the key. Use some words of different lengths.', 'Remove the `if` and the line under it. Which error do you get, and what does it name?'],
    },
    {
      kind: 'check',
      check: {
        id: 'pick-pattern',
        kind: 'choice',
        prompt: '“Given a list of words, put the words that use the same letters together.” Which pattern is this?',
        options: ['Count', 'Remember where', 'Group', 'None of them'],
        answer: 2,
        explanation: '“Put together” means grouping. The key could be the word’s letters in sorted order, which is the same for “tea” and “eat”.',
      },
    },
    {
      kind: 'text',
      title: 'Two passes are fine',
      body: 'Which letter in “abac” is the first that appears only once? You can’t tell while reading the first letter, because you don’t know what comes later.\n\nSo go through it twice. The first pass counts every letter. The second looks for the first letter with a count of 1. Two passes one after the other are n + n steps, which is still O(n).',
    },
    {
      kind: 'check',
      check: {
        id: 'two-pass-cost',
        kind: 'true-false',
        prompt: 'Going through a list twice, one pass after the other, makes a program O(n²).',
        options: ['True', 'False'],
        answer: 1,
        explanation: 'One after the other means add: n + n = 2n, which is O(n). Only a pass inside a pass multiplies.',
      },
    },
  ],
  exercise: {
    kind: 'function',
    fn: 'first_unique',
    params: [['text', 'string']],
    returns: 'int',
    examples: [['abac'], ['aabb']],
    hidden: [[''], ['z'], ['aab'], ['level'], ['swiss']],
    solve: (text: string) => [...text].findIndex((ch) => text.split(ch).length === 2),
    instructions: 'Write `first_unique(text)` to return the position of the first character that appears exactly once. If there isn’t one, return -1.\n\nIn `"abac"`, a appears twice and b once, so the answer is 1.',
    starter: 'def first_unique(text):\n    counts = {}\n    # First pass: count every character.\n    # Second pass: find the first one with a count of 1.\n    pass\n',
    hints: ['Count with `counts[ch] = counts.get(ch, 0) + 1`.', 'For the second pass you need positions, so use `enumerate(text)`.', 'Return i when `counts[ch] == 1`, and -1 after the loop.'],
    solution: 'def first_unique(text):\n    counts = {}\n    for ch in text:\n        counts[ch] = counts.get(ch, 0) + 1\n    for i, ch in enumerate(text):\n        if counts[ch] == 1:\n            return i\n    return -1\n',
  },
  takeaways: ['Use a dictionary to count, to remember positions, or to group.', 'Two passes, one after the other, are still O(n).', 'You are ready for Two Sum, Valid Anagram and Group Anagrams in the problem library.'],
}

export const ARRAY_LESSONS = [arrayCosts, inPlace]
export const STRING_LESSONS = [walkingText, buildingText]
export const HASH_TABLE_LESSONS = [hashing, mapPatterns]
