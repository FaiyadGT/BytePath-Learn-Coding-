import { ascending, ints, type ProblemDefinition, range, text } from './define.ts'

export const techniques: ProblemDefinition[] = [
  {
    slug: 'fizz-buzz',
    title: 'Fizz Buzz',
    difficulty: 'Easy',
    topics: ['math', 'strings'],
    fn: 'fizzBuzz',
    params: [['n', 'int']],
    returns: 'string[]',
    description:
      'Return an array of `n` strings describing the numbers from 1 to `n`:\n\n`"FizzBuzz"` for multiples of both 3 and 5, `"Fizz"` for other multiples of 3, `"Buzz"` for other multiples of 5, and the number itself, as text, for everything else.',
    inputFormat: 'An integer `n`.',
    outputFormat: 'An array of `n` strings, starting with the entry for 1.',
    constraints: ['1 ≤ n ≤ 10,000'],
    examples: [
      { args: [3], output: ['1', '2', 'Fizz'] },
      { args: [5], output: ['1', '2', 'Fizz', '4', 'Buzz'] },
      { args: [15], output: ['1', '2', 'Fizz', '4', 'Buzz', 'Fizz', '7', '8', 'Fizz', 'Buzz', '11', 'Fizz', '13', '14', 'FizzBuzz'] },
    ],
    hints: ['The remainder operator % tells you whether one number divides another.', 'Check the most specific case first.'],
    editorial: {
      approach: 'Loop from 1 to `n` and test the conditions from most to least specific. Checking for 15 first matters, because a multiple of 15 also passes the tests for 3 and 5.',
      time: 'O(n)',
      space: 'O(1) besides the output',
      code: `class Solution:
    def fizzBuzz(self, n: int) -> List[str]:
        result = []
        for i in range(1, n + 1):
            if i % 15 == 0:
                result.append("FizzBuzz")
            elif i % 3 == 0:
                result.append("Fizz")
            elif i % 5 == 0:
                result.append("Buzz")
            else:
                result.append(str(i))
        return result`,
    },
    hidden: [[1], [2], [30], [10000]],
    solve: (n: number) => range(n, (i) => i + 1).map((i) => (i % 3 ? '' : 'Fizz') + (i % 5 ? '' : 'Buzz') || String(i)),
  },
  {
    slug: 'happy-number',
    title: 'Happy Number',
    difficulty: 'Easy',
    topics: ['math', 'hash-tables', 'two-pointers'],
    fn: 'isHappy',
    params: [['n', 'int']],
    returns: 'bool',
    description:
      'Take a positive integer and replace it with the sum of the squares of its digits. Repeat. If the process reaches 1, the number is **happy**. Otherwise it loops forever without reaching 1.\n\nReturn whether `n` is happy.',
    inputFormat: 'A positive integer `n`.',
    outputFormat: 'A boolean.',
    constraints: ['1 ≤ n ≤ 2³¹ − 1'],
    examples: [
      { args: [19], output: true, note: '19 → 1 + 81 = 82 → 64 + 4 = 68 → 36 + 64 = 100 → 1.' },
      { args: [2], output: false },
    ],
    hints: ['How can you tell that you are going in circles?', 'You could remember every number seen, or use a slow and a fast pointer.'],
    editorial: {
      approach:
        'The values quickly become small, so the sequence must eventually repeat. Keep the numbers seen so far in a set. Stop at 1, which means happy, or at a repeat, which means a loop.\n\nFloyd’s cycle detection does the same with constant memory.',
      time: 'O(log n)',
      space: 'O(log n)',
      code: `class Solution:
    def isHappy(self, n: int) -> bool:
        seen = set()
        while n != 1 and n not in seen:
            seen.add(n)
            total = 0
            while n:
                n, digit = divmod(n, 10)
                total += digit * digit
            n = total
        return n == 1`,
    },
    hidden: [[1], [7], [4], [100], [116], [2147483647], [1111111]],
    solve: (n: number) => {
      // Every unhappy number eventually passes through 4.
      while (n !== 1 && n !== 4) n = [...String(n)].reduce((t, d) => t + Number(d) ** 2, 0)
      return n === 1
    },
  },
  {
    slug: 'climbing-stairs',
    title: 'Climbing Stairs',
    difficulty: 'Easy',
    topics: ['dynamic-programming', 'math', 'recursion'],
    fn: 'climbStairs',
    params: [['n', 'int']],
    returns: 'int',
    description: 'A staircase has `n` steps. With each move you climb either one or two steps.\n\nIn how many different ways can you reach the top?',
    inputFormat: 'An integer `n`.',
    outputFormat: 'The number of distinct ways.',
    constraints: ['1 ≤ n ≤ 45'],
    examples: [
      { args: [2], output: 2, note: '1 + 1, or 2.' },
      { args: [3], output: 3, note: '1 + 1 + 1, 1 + 2, or 2 + 1.' },
    ],
    hints: ['What was your last move before reaching step n?', 'You came from step n − 1 or n − 2. Add up the ways to reach those.'],
    editorial: {
      approach:
        'The last move started from step `n - 1` or `n - 2`, so `ways(n) = ways(n-1) + ways(n-2)`, the Fibonacci recurrence. Plain recursion solves the same subproblems exponentially often. Building upward and keeping only the last two values takes linear time.',
      time: 'O(n)',
      space: 'O(1)',
      code: `class Solution:
    def climbStairs(self, n: int) -> int:
        previous, current = 1, 1
        for _ in range(n - 1):
            previous, current = current, previous + current
        return current`,
    },
    hidden: [[1], [4], [5], [10], [30], [45]],
    solve: (n: number) => {
      const ways = [1, 1]
      for (let i = 2; i <= n; i++) ways[i] = ways[i - 1]! + ways[i - 2]!
      return ways[n]
    },
  },
  {
    slug: 'coin-change',
    title: 'Coin Change',
    difficulty: 'Medium',
    topics: ['dynamic-programming', 'arrays'],
    fn: 'coinChange',
    params: [['coins', 'int[]'], ['amount', 'int']],
    returns: 'int',
    description: 'You have an unlimited supply of coins in the denominations listed in `coins`. Return the fewest coins that add up to exactly `amount`, or `-1` if it can’t be done.',
    inputFormat: 'An integer array `coins` and an integer `amount`.',
    outputFormat: 'The minimum number of coins, or `-1`.',
    constraints: ['1 ≤ coins.length ≤ 12', '1 ≤ coins[i] ≤ 2³¹ − 1', '0 ≤ amount ≤ 10⁴'],
    examples: [
      { args: [[1, 2, 5], 11], output: 3, note: '11 = 5 + 5 + 1.' },
      { args: [[2], 3], output: -1 },
      { args: [[1], 0], output: 0 },
    ],
    hints: [
      'Always taking the largest coin fails for coins [1, 3, 4] and amount 6. Why?',
      'Suppose you knew the answer for every smaller amount. How would you get the answer for this one?',
    ],
    editorial: {
      approach:
        'Let `fewest[a]` be the minimum number of coins for amount `a`. The last coin used is some `c`, which leaves `a - c`. So `fewest[a]` is one more than the best `fewest[a - c]` over all coins that fit.\n\nFill the table from 0 up to `amount`. Amounts that can’t be reached stay at infinity.',
      time: 'O(amount · coins)',
      space: 'O(amount)',
      code: `class Solution:
    def coinChange(self, coins: List[int], amount: int) -> int:
        fewest = [0] + [inf] * amount
        for total in range(1, amount + 1):
            for coin in coins:
                if coin <= total:
                    fewest[total] = min(fewest[total], fewest[total - coin] + 1)
        return fewest[amount] if fewest[amount] != inf else -1`,
    },
    hidden: [[[1, 3, 4], 6], [[2147483647], 2], [[2, 5, 10, 1], 27], [[186, 419, 83, 408], 6249], [[3, 7], 5], [[411, 412, 413, 414, 415, 416, 417, 418, 419, 420, 421, 422], 9864], [[1, 7, 13, 29], 10000]],
    solve: (coins: number[], amount: number) => {
      // Breadth-first search over amounts: the first time we hit 0 uses the fewest coins.
      let frontier = new Set([amount])
      const seen = new Set(frontier)
      for (let used = 0; frontier.size; used++) {
        if (frontier.has(0)) return used
        const next = new Set<number>()
        for (const a of frontier)
          for (const c of coins)
            if (a >= c && !seen.has(a - c)) {
              seen.add(a - c)
              next.add(a - c)
            }
        frontier = next
      }
      return -1
    },
  },
  {
    slug: 'longest-increasing-subsequence',
    title: 'Longest Increasing Subsequence',
    difficulty: 'Medium',
    topics: ['dynamic-programming', 'binary-search', 'arrays'],
    fn: 'lengthOfLIS',
    params: [['nums', 'int[]']],
    returns: 'int',
    description:
      'A subsequence is what remains after deleting any number of elements without changing the order of the rest. Return the length of the longest **strictly increasing** subsequence of `nums`.',
    inputFormat: 'An integer array `nums`.',
    outputFormat: 'The length of the longest strictly increasing subsequence.',
    constraints: ['1 ≤ nums.length ≤ 2,500', '-10⁴ ≤ nums[i] ≤ 10⁴'],
    examples: [
      { args: [[10, 9, 2, 5, 3, 7, 101, 18]], output: 4, note: 'One such subsequence is 2, 3, 7, 101.' },
      { args: [[0, 1, 0, 3, 2, 3]], output: 4 },
      { args: [[7, 7, 7, 7]], output: 1 },
    ],
    hints: ['What is the longest increasing subsequence that ends at position i?', 'For O(n log n), track the smallest possible last value for each length. Those values stay sorted.'],
    editorial: {
      approach:
        'For every length, remember the smallest value that can end an increasing subsequence of that length. This list is always sorted. Each new number replaces the first entry that is not smaller, found by binary search, or extends the list.\n\nThe list’s length is the answer, although its contents are not necessarily a real subsequence.',
      time: 'O(n log n)',
      space: 'O(n)',
      code: `class Solution:
    def lengthOfLIS(self, nums: List[int]) -> int:
        tails = []
        for num in nums:
            i = bisect_left(tails, num)
            if i == len(tails):
                tails.append(num)
            else:
                tails[i] = num
        return len(tails)`,
    },
    hidden: [[[1]], [[5, 4, 3, 2, 1]], [[1, 2, 3, 4]], [[4, 10, 4, 3, 8, 9]], [[1, 3, 6, 7, 9, 4, 10, 5, 6]], [ints(151, 2500, -10000, 10000)], [range(2500)]],
    solve: (nums: number[]) => {
      const best: number[] = []
      nums.forEach((n, i) => {
        best[i] = 1
        for (let j = 0; j < i; j++) if (nums[j]! < n) best[i] = Math.max(best[i]!, best[j]! + 1)
      })
      return Math.max(...best)
    },
  },
  {
    slug: 'edit-distance',
    title: 'Edit Distance',
    difficulty: 'Hard',
    topics: ['dynamic-programming', 'strings'],
    fn: 'minDistance',
    params: [['word1', 'string'], ['word2', 'string']],
    returns: 'int',
    description: 'You can change a word by inserting a character, deleting a character, or replacing one character with another. Return the minimum number of such operations needed to turn `word1` into `word2`.',
    inputFormat: 'Two strings `word1` and `word2`, either of which may be empty.',
    outputFormat: 'The minimum number of operations.',
    constraints: ['0 ≤ word1.length, word2.length ≤ 500', 'Both words contain only lowercase English letters.'],
    examples: [
      { args: ['horse', 'ros'], output: 3, note: 'horse → rorse → rose → ros.' },
      { args: ['intention', 'execution'], output: 5 },
    ],
    hints: [
      'Compare the last characters. If they match, neither needs any work.',
      'If they differ, each of the three operations leads to a smaller version of the same problem.',
      'There are only (m + 1)(n + 1) different pairs of prefixes.',
    ],
    editorial: {
      approach:
        'Let `d[i][j]` be the distance between the first `i` letters of one word and the first `j` of the other. If the last letters match, it equals `d[i-1][j-1]`. Otherwise it is one more than the smallest of deleting, inserting and replacing.\n\nTurning a word into the empty string takes one deletion per letter, which fills the borders. Only the previous row is ever needed.',
      time: 'O(m · n)',
      space: 'O(n)',
      code: `class Solution:
    def minDistance(self, word1: str, word2: str) -> int:
        previous = list(range(len(word2) + 1))
        for i, a in enumerate(word1, 1):
            current = [i]
            for j, b in enumerate(word2, 1):
                if a == b:
                    current.append(previous[j - 1])
                else:
                    current.append(1 + min(previous[j], current[j - 1], previous[j - 1]))
            previous = current
        return previous[-1]`,
    },
    hidden: [['', ''], ['', 'abc'], ['abc', ''], ['same', 'same'], ['kitten', 'sitting'], ['ab', 'ba'], [text(161, 500, 'abcd'), text(162, 480, 'abcd')], ['a'.repeat(500), 'b'.repeat(500)]],
    solve: (a: string, b: string) => {
      const d = range(a.length + 1).map((i) => range(b.length + 1, (j) => (i === 0 ? j : j === 0 ? i : 0)))
      for (let i = 1; i <= a.length; i++)
        for (let j = 1; j <= b.length; j++)
          d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
      return d[a.length]![b.length]
    },
  },
  {
    slug: 'subsets',
    title: 'Subsets',
    difficulty: 'Medium',
    topics: ['backtracking', 'arrays', 'recursion'],
    fn: 'subsets',
    params: [['nums', 'int[]']],
    returns: 'int[][]',
    comparator: 'unordered-nested',
    description: 'All values in `nums` are different. Return every possible subset of them, including the empty one.\n\nNo subset may appear twice. Any order is fine.',
    inputFormat: 'An array `nums` of distinct integers.',
    outputFormat: 'An array of all subsets.',
    constraints: ['1 ≤ nums.length ≤ 10', '-10 ≤ nums[i] ≤ 10', 'All values are distinct.'],
    examples: [
      { args: [[1, 2, 3]], output: [[], [1], [2], [1, 2], [3], [1, 3], [2, 3], [1, 2, 3]] },
      { args: [[0]], output: [[], [0]] },
    ],
    hints: ['For each element there are two choices: include it or leave it out.', 'Given all subsets of the first k elements, how do you get those of the first k + 1?'],
    editorial: {
      approach:
        'Build a subset step by step. At each position, record the current subset, then try adding each later element in turn, recursing, and removing it again. Only adding later elements prevents duplicates such as `[1,2]` and `[2,1]`.',
      time: 'O(n · 2ⁿ)',
      space: 'O(n) besides the output',
      code: `class Solution:
    def subsets(self, nums: List[int]) -> List[List[int]]:
        result = []
        chosen = []

        def explore(start):
            result.append(chosen[:])
            for i in range(start, len(nums)):
                chosen.append(nums[i])
                explore(i + 1)
                chosen.pop()

        explore(0)
        return result`,
    },
    hidden: [[[5, -5]], [[-1, 0, 1, 2]], [[9, 3, 6, -2, 7]], [range(10, (i) => i - 5)]],
    solve: (nums: number[]) => range(2 ** nums.length).map((mask) => nums.filter((_, i) => mask & (1 << i))),
  },
  {
    slug: 'combination-sum',
    title: 'Combination Sum',
    difficulty: 'Medium',
    topics: ['backtracking', 'arrays', 'recursion'],
    fn: 'combinationSum',
    params: [['candidates', 'int[]'], ['target', 'int']],
    returns: 'int[][]',
    comparator: 'unordered-nested',
    description:
      'Given distinct positive integers `candidates` and a `target`, return every combination of candidates that sums to `target`. A candidate may be used any number of times.\n\nTwo combinations are the same if they use each number equally often, regardless of order. List each combination once, in any order.',
    inputFormat: 'An array `candidates` of distinct integers and an integer `target`.',
    outputFormat: 'An array of combinations.',
    constraints: ['1 ≤ candidates.length ≤ 20', '2 ≤ candidates[i] ≤ 40', '1 ≤ target ≤ 40'],
    examples: [
      { args: [[2, 3, 6, 7], 7], output: [[2, 2, 3], [7]] },
      { args: [[2, 3, 5], 8], output: [[2, 2, 2, 2], [2, 3, 3], [3, 5]] },
      { args: [[2], 1], output: [] },
    ],
    hints: ['Build the combination one number at a time and keep track of what remains.', 'To avoid listing [2, 3] and [3, 2], never go back to an earlier candidate.'],
    editorial: {
      approach:
        'Backtrack over the sorted candidates. At each step, try every candidate from the current position on, stay at the same position so it can be reused, and subtract it from the remainder. A remainder of zero is a valid combination.\n\nBecause the candidates are sorted, you can stop as soon as one exceeds the remainder.',
      time: 'Exponential in target / smallest candidate',
      space: 'O(target / smallest candidate) besides the output',
      code: `class Solution:
    def combinationSum(self, candidates: List[int], target: int) -> List[List[int]]:
        candidates.sort()
        result = []
        chosen = []

        def explore(start, remaining):
            if remaining == 0:
                result.append(chosen[:])
                return
            for i in range(start, len(candidates)):
                if candidates[i] > remaining:
                    break
                chosen.append(candidates[i])
                explore(i, remaining - candidates[i])
                chosen.pop()

        explore(0, target)
        return result`,
    },
    hidden: [[[5], 5], [[3, 5], 7], [[8, 7, 4, 3], 11], [[40, 2], 40], [[2, 3, 5, 7, 11, 13], 30], [range(12, (i) => i + 4), 40]],
    solve: (candidates: number[], target: number) => {
      const sums: number[][][] = range(target + 1).map((i) => (i === 0 ? [[]] : []))
      for (const c of [...candidates].sort(ascending))
        for (let t = c; t <= target; t++) for (const combo of sums[t - c]!) sums[t]!.push([...combo, c])
      return sums[target]
    },
  },
  {
    slug: 'generate-parentheses',
    title: 'Generate Parentheses',
    difficulty: 'Medium',
    topics: ['backtracking', 'recursion', 'strings'],
    fn: 'generateParenthesis',
    params: [['n', 'int']],
    returns: 'string[]',
    comparator: 'unordered',
    description: 'Return all strings made of `n` pairs of parentheses that are properly nested. The strings may be in any order.',
    inputFormat: 'An integer `n`.',
    outputFormat: 'An array of strings of length `2n`.',
    constraints: ['1 ≤ n ≤ 8'],
    examples: [
      { args: [3], output: ['((()))', '(()())', '(())()', '()(())', '()()()'] },
      { args: [1], output: ['()'] },
    ],
    hints: ['Build the string one character at a time. When are you allowed to add “(”?', 'You may add “)” only if it closes something that is still open.'],
    editorial: {
      approach:
        'Grow the string while tracking how many brackets have been opened and closed. Add `(` while fewer than `n` are open, and `)` while there are more opened than closed. Every branch therefore stays valid, so nothing is generated and then thrown away.',
      time: 'O(4ⁿ / √n)',
      space: 'O(n) besides the output',
      code: `class Solution:
    def generateParenthesis(self, n: int) -> List[str]:
        result = []

        def build(text, opened, closed):
            if len(text) == 2 * n:
                result.append(text)
                return
            if opened < n:
                build(text + "(", opened + 1, closed)
            if closed < opened:
                build(text + ")", opened, closed + 1)

        build("", 0, 0)
        return result`,
    },
    hidden: [[2], [4], [6], [8]],
    solve: (n: number) => {
      const memo: string[][] = [['']]
      for (let k = 1; k <= n; k++) memo[k] = range(k).flatMap((i) => memo[i]!.flatMap((a) => memo[k - 1 - i]!.map((b) => `(${a})${b}`)))
      return memo[n]
    },
  },
  {
    slug: 'jump-game',
    title: 'Jump Game',
    difficulty: 'Medium',
    topics: ['greedy', 'arrays', 'dynamic-programming'],
    fn: 'canJump',
    params: [['nums', 'int[]']],
    returns: 'bool',
    description: 'You stand on the first position of the array `nums`. From position `i`, you may jump forward by at most `nums[i]` positions.\n\nReturn `true` if you can reach the last position, and `false` otherwise.',
    inputFormat: 'An array `nums` of non-negative integers.',
    outputFormat: 'A boolean.',
    constraints: ['1 ≤ nums.length ≤ 10,000', '0 ≤ nums[i] ≤ 10⁵'],
    examples: [
      { args: [[2, 3, 1, 1, 4]], output: true, note: 'Jump one step to position 1, then three steps to the end.' },
      { args: [[3, 2, 1, 0, 4]], output: false, note: 'Every path leads to position 3, where you are stuck.' },
    ],
    hints: ['You don’t need the actual path, only which positions are reachable.', 'If position i is reachable, so is everything before it. One number is enough to describe that.'],
    editorial: {
      approach:
        'Reachable positions always form an unbroken stretch from the start, so it is enough to track the farthest one. Go through the array and extend that limit with `i + nums[i]`. If you ever arrive at a position beyond the limit, there is a gap you can’t cross.',
      time: 'O(n)',
      space: 'O(1)',
      code: `class Solution:
    def canJump(self, nums: List[int]) -> bool:
        farthest = 0
        for i, jump in enumerate(nums):
            if i > farthest:
                return False
            farthest = max(farthest, i + jump)
        return True`,
    },
    hidden: [[[0]], [[0, 1]], [[1, 0]], [[2, 0, 0]], [[1, 1, 0, 1]], [range(10000, () => 1)], [range(10000, (i) => (i === 9998 ? 0 : 1))], [range(10000, (i) => 9999 - i)]],
    solve: (nums: number[]) => {
      let goal = nums.length - 1
      for (let i = goal; i >= 0; i--) if (i + nums[i]! >= goal) goal = i
      return goal === 0
    },
  },
]
