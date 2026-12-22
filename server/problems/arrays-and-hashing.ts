import { ascending, ints, type ProblemDefinition, range, shuffle, text } from './define.ts'

export const arraysAndHashing: ProblemDefinition[] = [
  {
    slug: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    topics: ['arrays', 'hash-tables'],
    fn: 'twoSum',
    params: [['nums', 'int[]'], ['target', 'int']],
    returns: 'int[]',
    comparator: 'unordered',
    description:
      'You are given a list of integers `nums` and an integer `target`. Find two different positions in the list whose values add up to `target`, and return those two indices.\n\nEvery input has **exactly one** valid pair. You may return the two indices in either order.',
    inputFormat: 'An integer array `nums` and an integer `target`.',
    outputFormat: 'An array holding the two zero-based indices.',
    constraints: ['2 ≤ nums.length ≤ 20,000', '-10⁹ ≤ nums[i], target ≤ 10⁹', 'Exactly one pair adds up to target.'],
    examples: [
      { args: [[2, 7, 11, 15], 9], output: [0, 1], note: 'nums[0] + nums[1] = 2 + 7 = 9.' },
      { args: [[3, 2, 4], 6], output: [1, 2], note: 'Position 0 can’t be used twice, so 3 + 3 is not an option.' },
      { args: [[3, 3], 6], output: [0, 1] },
    ],
    hints: [
      'Checking every pair works, but how many pairs are there for 20,000 numbers?',
      'For a given number x, exactly one partner value works: target − x.',
      'Remember each value and its index as you go. Then the partner lookup takes constant time.',
    ],
    editorial: {
      approach:
        'Walk through the list once while keeping a hash map from value to index. Before storing the current number, look up `target - number`. If it is there, the two indices are the answer.\n\nLooking up **before** storing guarantees an element is never paired with itself.',
      time: 'O(n)',
      space: 'O(n)',
      code: `class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for i, num in enumerate(nums):
            if target - num in seen:
                return [seen[target - num], i]
            seen[num] = i
        return []`,
    },
    hidden: [
      [[-1, -2, -3, -4, -5], -8],
      [[0, 4, 3, 0], 0],
      [[1000000000, 5, -1000000000, 8], 0],
      [[1, 5, 9, 14, 20, 31], 51],
      [[...range(19998, (i) => i * 2), 100001, 100000], 200001],
    ],
    solve: (nums: number[], target: number) => {
      const seen = new Map<number, number>()
      for (const [i, n] of nums.entries()) {
        const j = seen.get(target - n)
        if (j !== undefined) return [j, i]
        seen.set(n, i)
      }
      return []
    },
  },
  {
    slug: 'contains-duplicate',
    title: 'Contains Duplicate',
    difficulty: 'Easy',
    topics: ['arrays', 'hash-tables', 'sorting'],
    fn: 'containsDuplicate',
    params: [['nums', 'int[]']],
    returns: 'bool',
    description:
      'Given an integer array `nums`, decide whether any value appears more than once.\n\nReturn `true` if at least one value is repeated, and `false` if all values are distinct.',
    inputFormat: 'An integer array `nums`.',
    outputFormat: 'A boolean.',
    constraints: ['1 ≤ nums.length ≤ 20,000', '-10⁹ ≤ nums[i] ≤ 10⁹'],
    examples: [
      { args: [[1, 2, 3, 1]], output: true, note: 'The value 1 appears at positions 0 and 3.' },
      { args: [[1, 2, 3, 4]], output: false },
      { args: [[1, 1, 1, 3, 3, 4, 3, 2, 4, 2]], output: true },
    ],
    hints: ['After sorting, where would equal values end up?', 'A set can tell you instantly whether you have seen a value.'],
    editorial: {
      approach:
        'Add numbers to a set one at a time. The first number that is already in the set is a duplicate, so you can stop early. If the loop finishes, everything was distinct.\n\nSorting first and comparing neighbours also works, trading O(n) memory for O(n log n) time.',
      time: 'O(n)',
      space: 'O(n)',
      code: `class Solution:
    def containsDuplicate(self, nums: List[int]) -> bool:
        seen = set()
        for num in nums:
            if num in seen:
                return True
            seen.add(num)
        return False`,
    },
    hidden: [
      [[7]],
      [[0, 0]],
      [[-1, 1, -2, 2]],
      [[1000000000, -1000000000, 1000000000]],
      [shuffle(3, range(20000))],
      [[...range(19999), 0]],
    ],
    solve: (nums: number[]) => new Set(nums).size !== nums.length,
  },
  {
    slug: 'valid-anagram',
    title: 'Valid Anagram',
    difficulty: 'Easy',
    topics: ['strings', 'hash-tables', 'sorting'],
    fn: 'isAnagram',
    params: [['s', 'string'], ['t', 'string']],
    returns: 'bool',
    description:
      'Two strings are anagrams when one can be rearranged into the other, using every letter exactly once.\n\nGiven strings `s` and `t`, return `true` if they are anagrams of each other and `false` otherwise.',
    inputFormat: 'Two strings `s` and `t`.',
    outputFormat: 'A boolean.',
    constraints: ['1 ≤ s.length, t.length ≤ 20,000', 's and t contain only lowercase English letters.'],
    examples: [
      { args: ['anagram', 'nagaram'], output: true },
      { args: ['rat', 'car'], output: false, note: 's has a “t” that t does not.' },
    ],
    hints: ['Strings of different lengths can be ruled out immediately.', 'What if you counted how often each letter occurs?'],
    editorial: {
      approach:
        'Order doesn’t matter, only how many of each letter there are. Count the letters of `s`, then subtract the letters of `t`. If any count drops below zero, `t` needs a letter that `s` doesn’t have.\n\nWith equal lengths, never going below zero means every count ends at exactly zero.',
      time: 'O(n)',
      space: 'O(1), at most 26 counters',
      code: `class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        if len(s) != len(t):
            return False
        counts = {}
        for ch in s:
            counts[ch] = counts.get(ch, 0) + 1
        for ch in t:
            if counts.get(ch, 0) == 0:
                return False
            counts[ch] -= 1
        return True`,
    },
    hidden: [
      ['a', 'a'],
      ['a', 'ab'],
      ['aacc', 'ccac'],
      ['listen', 'silent'],
      ['aabb', 'abab'],
      [text(5, 20000, 'abcdefghij'), [...text(5, 20000, 'abcdefghij')].reverse().join('')],
    ],
    solve: (s: string, t: string) => [...s].sort().join('') === [...t].sort().join(''),
  },
  {
    slug: 'longest-common-prefix',
    title: 'Longest Common Prefix',
    difficulty: 'Easy',
    topics: ['strings', 'arrays'],
    fn: 'longestCommonPrefix',
    params: [['strs', 'string[]']],
    returns: 'string',
    description:
      'Given an array of strings, return the longest string that every one of them starts with.\n\nIf they have nothing in common at the start, return an empty string.',
    inputFormat: 'An array of strings `strs`.',
    outputFormat: 'The shared prefix, possibly empty.',
    constraints: ['1 ≤ strs.length ≤ 200', '0 ≤ strs[i].length ≤ 200', 'Strings contain only lowercase English letters.'],
    examples: [
      { args: [['flower', 'flow', 'flight']], output: 'fl' },
      { args: [['dog', 'racecar', 'car']], output: '', note: 'The first letters already differ.' },
    ],
    hints: ['The answer can never be longer than the shortest string.', 'Compare all strings one column at a time and stop at the first mismatch.'],
    editorial: {
      approach:
        'Treat the strings as rows of a table and scan column by column. As soon as a string ends, or its character differs from the first string’s, everything before that column is the answer.',
      time: 'O(total characters)',
      space: 'O(1)',
      code: `class Solution:
    def longestCommonPrefix(self, strs: List[str]) -> str:
        first = strs[0]
        for i, ch in enumerate(first):
            for word in strs[1:]:
                if i == len(word) or word[i] != ch:
                    return first[:i]
        return first`,
    },
    hidden: [
      [['solo']],
      [['']],
      [['', 'abc']],
      [['ab', 'a']],
      [['interview', 'internet', 'internal', 'interval']],
      [range(200).map(() => 'a'.repeat(200))],
      [range(200).map((i) => 'b'.repeat(150) + (i === 199 ? 'c' : 'd'))],
    ],
    solve: (strs: string[]) => {
      let prefix = strs[0]!
      for (const s of strs) while (!s.startsWith(prefix)) prefix = prefix.slice(0, -1)
      return prefix
    },
  },
  {
    slug: 'group-anagrams',
    title: 'Group Anagrams',
    difficulty: 'Medium',
    topics: ['hash-tables', 'strings', 'sorting'],
    fn: 'groupAnagrams',
    params: [['strs', 'string[]']],
    returns: 'string[][]',
    comparator: 'unordered-nested',
    description:
      'Sort the words in `strs` into groups so that two words share a group exactly when they are anagrams of each other.\n\nThe groups, and the words inside each group, may be returned in any order.',
    inputFormat: 'An array of strings `strs`.',
    outputFormat: 'An array of groups, each an array of strings.',
    constraints: ['1 ≤ strs.length ≤ 5,000', '0 ≤ strs[i].length ≤ 100', 'Words contain only lowercase English letters.'],
    examples: [
      {
        args: [['eat', 'tea', 'tan', 'ate', 'nat', 'bat']],
        output: [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']],
        note: 'No other word uses the letters of “bat”.',
      },
      { args: [['']], output: [['']] },
      { args: [['a']], output: [['a']] },
    ],
    hints: ['What do all the words in one group have in common?', 'Find a key that is identical for anagrams, such as the sorted letters, and use it in a hash map.'],
    editorial: {
      approach:
        'Give each word a signature that ignores letter order: its letters, sorted. Anagrams share a signature and other words never do, so a map from signature to words builds the groups in one pass.\n\nCounting the 26 letters instead of sorting removes the log factor for long words.',
      time: 'O(n · k log k) for n words of length k',
      space: 'O(n · k)',
      code: `class Solution:
    def groupAnagrams(self, strs: List[str]) -> List[List[str]]:
        groups = defaultdict(list)
        for word in strs:
            groups["".join(sorted(word))].append(word)
        return list(groups.values())`,
    },
    hidden: [
      [['abc', 'bca', 'cab', 'xyz']],
      [['a', 'a', 'a']],
      [['ab', 'abb', 'aab', 'ba']],
      [['', '', 'b']],
      [range(3000).map((i) => text(i, 3, 'abcdef'))],
    ],
    solve: (strs: string[]) => {
      const groups = new Map<string, string[]>()
      for (const s of strs) {
        const k = [...s].sort().join('')
        groups.set(k, [...(groups.get(k) ?? []), s])
      }
      return [...groups.values()]
    },
  },
  {
    slug: 'top-k-frequent-elements',
    title: 'Top K Frequent Elements',
    difficulty: 'Medium',
    topics: ['hash-tables', 'arrays', 'sorting'],
    fn: 'topKFrequent',
    params: [['nums', 'int[]'], ['k', 'int']],
    returns: 'int[]',
    comparator: 'unordered',
    description:
      'Given an integer array `nums` and an integer `k`, return the `k` values that occur most often.\n\nThe answer is guaranteed to be unique, and you may return it in any order.',
    inputFormat: 'An integer array `nums` and an integer `k`.',
    outputFormat: 'An array of `k` integers.',
    constraints: ['1 ≤ nums.length ≤ 20,000', '-10⁴ ≤ nums[i] ≤ 10⁴', '1 ≤ k ≤ number of distinct values'],
    examples: [
      { args: [[1, 1, 1, 2, 2, 3], 2], output: [1, 2], note: '1 occurs three times and 2 occurs twice.' },
      { args: [[1], 1], output: [1] },
    ],
    hints: ['Start by counting how often each value occurs.', 'A value can occur at most nums.length times. Could that bound replace sorting?'],
    editorial: {
      approach:
        'Count the values, then drop each one into a bucket indexed by its count. Reading the buckets from the highest count down yields values in order of frequency, with no comparison sort.\n\nA heap of size `k` is a good alternative when `k` is small, at O(n log k).',
      time: 'O(n)',
      space: 'O(n)',
      code: `class Solution:
    def topKFrequent(self, nums: List[int], k: int) -> List[int]:
        counts = Counter(nums)
        buckets = [[] for _ in range(len(nums) + 1)]
        for value, count in counts.items():
            buckets[count].append(value)
        result = []
        for bucket in reversed(buckets):
            for value in bucket:
                result.append(value)
                if len(result) == k:
                    return result
        return result`,
    },
    hidden: [
      [[4, 4, 4, 6, 6, 6, 7], 2],
      [[-1, -1, -5], 1],
      [[3, 1, 2], 3],
      [[5, 5, 9, 9, 9, 1], 2],
      [shuffle(9, range(150).flatMap((i) => Array<number>(i + 1).fill(i * 37 - 2000))), 25],
    ],
    solve: (nums: number[], k: number) => {
      const counts = new Map<number, number>()
      for (const n of nums) counts.set(n, (counts.get(n) ?? 0) + 1)
      return [...counts].sort((a, b) => b[1] - a[1]).slice(0, k).map(([n]) => n)
    },
  },
  {
    slug: 'product-of-array-except-self',
    title: 'Product of Array Except Self',
    difficulty: 'Medium',
    topics: ['arrays'],
    fn: 'productExceptSelf',
    params: [['nums', 'int[]']],
    returns: 'int[]',
    description:
      'Given an integer array `nums`, build an array `answer` where `answer[i]` is the product of every element of `nums` **except** `nums[i]`.\n\nTry to solve it in linear time without using division.',
    inputFormat: 'An integer array `nums`.',
    outputFormat: 'An integer array of the same length.',
    constraints: ['2 ≤ nums.length ≤ 20,000', '-30 ≤ nums[i] ≤ 30', 'Every value in the answer fits in a 32-bit integer.'],
    examples: [
      { args: [[1, 2, 3, 4]], output: [24, 12, 8, 6], note: 'answer[0] = 2 · 3 · 4 = 24.' },
      { args: [[-1, 1, 0, -3, 3]], output: [0, 0, 9, 0, 0], note: 'Only the position holding the zero avoids multiplying by it.' },
    ],
    hints: [
      'The answer at i is (product of everything to the left) × (product of everything to the right).',
      'Both of those can be built with a running product, one from each direction.',
    ],
    editorial: {
      approach:
        'Make two passes. The first goes left to right and stores in `answer[i]` the product of all elements before `i`. The second goes right to left with a running product of the elements after `i` and multiplies it in.\n\nNo division is needed, so zeros require no special handling.',
      time: 'O(n)',
      space: 'O(1) besides the output',
      code: `class Solution:
    def productExceptSelf(self, nums: List[int]) -> List[int]:
        n = len(nums)
        answer = [1] * n
        left = 1
        for i in range(n):
            answer[i] = left
            left *= nums[i]
        right = 1
        for i in range(n - 1, -1, -1):
            answer[i] *= right
            right *= nums[i]
        return answer`,
    },
    hidden: [
      [[2, 3]],
      [[0, 0]],
      [[0, 4, 5]],
      [[-1, -1, -1, -1]],
      [[30, -30, 2, 1, 1, 5]],
      [ints(11, 20000, 0, 1).map((b) => (b ? 1 : -1))],
    ],
    solve: (nums: number[]) => {
      const zeros = nums.filter((n) => n === 0).length
      const product = nums.reduce((p, n) => (n === 0 ? p : p * n), 1)
      return nums.map((n) => (zeros > 1 ? 0 : zeros === 1 ? (n === 0 ? product : 0) : product / n))
    },
  },
  {
    slug: 'longest-consecutive-sequence',
    title: 'Longest Consecutive Sequence',
    difficulty: 'Medium',
    topics: ['hash-tables', 'arrays'],
    fn: 'longestConsecutive',
    params: [['nums', 'int[]']],
    returns: 'int',
    description:
      'Given an unsorted array `nums`, find the length of the longest run of consecutive integers (such as 4, 5, 6, 7) that can be formed from its values.\n\nThe values can be anywhere in the array. Aim for O(n) time.',
    inputFormat: 'An integer array `nums`, possibly empty.',
    outputFormat: 'The length of the longest run.',
    constraints: ['0 ≤ nums.length ≤ 20,000', '-10⁹ ≤ nums[i] ≤ 10⁹'],
    examples: [
      { args: [[100, 4, 200, 1, 3, 2]], output: 4, note: 'The run is 1, 2, 3, 4.' },
      { args: [[0, 3, 7, 2, 5, 8, 4, 6, 0, 1]], output: 9 },
    ],
    hints: ['Put the values in a set so you can ask “is x + 1 present?” in constant time.', 'Only start counting from a value that begins a run. How can you tell that it does?'],
    editorial: {
      approach:
        'Store all values in a set. A value `x` begins a run exactly when `x - 1` is missing. From each such start, count upwards until a value is missing.\n\nThe nested loop looks quadratic, but each value is visited only as part of its own run, so the total work is linear.',
      time: 'O(n)',
      space: 'O(n)',
      code: `class Solution:
    def longestConsecutive(self, nums: List[int]) -> int:
        values = set(nums)
        best = 0
        for value in values:
            if value - 1 in values:
                continue
            end = value
            while end + 1 in values:
                end += 1
            best = max(best, end - value + 1)
        return best`,
    },
    hidden: [
      [[]],
      [[5]],
      [[1, 2, 0, 1]],
      [[-3, -2, -1, 10, 11]],
      [[9, 1, 4, 7, 3, -1, 0, 5, 8, -1, 6]],
      [shuffle(21, range(20000))],
      [ints(22, 20000, -30000, 30000)],
    ],
    solve: (nums: number[]) => {
      const sorted = [...new Set(nums)].sort(ascending)
      let best = 0
      let run = 0
      sorted.forEach((n, i) => {
        run = i > 0 && sorted[i - 1] === n - 1 ? run + 1 : 1
        best = Math.max(best, run)
      })
      return best
    },
  },
  {
    slug: 'maximum-subarray',
    title: 'Maximum Subarray',
    difficulty: 'Medium',
    topics: ['arrays', 'dynamic-programming'],
    fn: 'maxSubArray',
    params: [['nums', 'int[]']],
    returns: 'int',
    description: 'Among all contiguous, non-empty stretches of the integer array `nums`, find the one with the largest sum and return that sum.',
    inputFormat: 'An integer array `nums`.',
    outputFormat: 'The largest sum.',
    constraints: ['1 ≤ nums.length ≤ 20,000', '-10⁴ ≤ nums[i] ≤ 10⁴'],
    examples: [
      { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], output: 6, note: 'The stretch [4, -1, 2, 1] sums to 6.' },
      { args: [[1]], output: 1 },
      { args: [[5, 4, -1, 7, 8]], output: 23 },
    ],
    hints: ['Consider the best stretch that ends exactly at position i.', 'If the best sum ending just before i is negative, is it worth extending?'],
    editorial: {
      approach:
        'This is Kadane’s algorithm. Track the best sum of a stretch **ending here**. For each number, either extend the previous stretch or start fresh, whichever is larger. The answer is the maximum of those values over the whole array.',
      time: 'O(n)',
      space: 'O(1)',
      code: `class Solution:
    def maxSubArray(self, nums: List[int]) -> int:
        best = current = nums[0]
        for num in nums[1:]:
            current = max(num, current + num)
            best = max(best, current)
        return best`,
    },
    hidden: [
      [[-1]],
      [[-3, -2, -5]],
      [[0, -1, 0]],
      [[8, -19, 5, -4, 20]],
      [ints(31, 20000, -100, 100)],
      [range(20000, () => 10000)],
    ],
    solve: (nums: number[]) => {
      let best = -Infinity
      let lowest = 0
      let prefix = 0
      for (const n of nums) {
        prefix += n
        best = Math.max(best, prefix - lowest)
        lowest = Math.min(lowest, prefix)
      }
      return best
    },
  },
  {
    slug: 'merge-intervals',
    title: 'Merge Intervals',
    difficulty: 'Medium',
    topics: ['sorting', 'arrays'],
    fn: 'merge',
    params: [['intervals', 'int[][]']],
    returns: 'int[][]',
    comparator: 'unordered',
    description:
      'Each entry of `intervals` is a pair `[start, end]`. Combine all intervals that overlap and return the resulting non-overlapping intervals, which together cover the same ground.\n\nIntervals that merely touch, such as `[1, 4]` and `[4, 5]`, count as overlapping. The result may be in any order.',
    inputFormat: 'An array of `[start, end]` pairs.',
    outputFormat: 'An array of merged `[start, end]` pairs.',
    constraints: ['1 ≤ intervals.length ≤ 5,000', '0 ≤ start ≤ end ≤ 10⁶'],
    examples: [
      { args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], output: [[1, 6], [8, 10], [15, 18]], note: '[1, 3] and [2, 6] overlap.' },
      { args: [[[1, 4], [4, 5]]], output: [[1, 5]] },
    ],
    hints: ['Which order of intervals makes overlaps easy to spot?', 'After sorting by start, an interval can only overlap the last merged one.'],
    editorial: {
      approach:
        'Sort by start. Go through the intervals while keeping the last merged one. If the next interval starts at or before the end of the last, extend that end to the larger of the two. Otherwise it begins a new merged interval.',
      time: 'O(n log n)',
      space: 'O(n)',
      code: `class Solution:
    def merge(self, intervals: List[List[int]]) -> List[List[int]]:
        merged = []
        for start, end in sorted(intervals):
            if merged and start <= merged[-1][1]:
                merged[-1][1] = max(merged[-1][1], end)
            else:
                merged.append([start, end])
        return merged`,
    },
    hidden: [
      [[[5, 5]]],
      [[[1, 10], [2, 3], [4, 5]]],
      [[[4, 7], [1, 4]]],
      [[[2, 3], [4, 5], [6, 7], [8, 9], [1, 10]]],
      [[[0, 0], [1, 1], [0, 1]]],
      [ints(41, 5000, 0, 999000).map((s, i) => [s, s + (i % 180)])],
    ],
    solve: (intervals: [number, number][]) => {
      const out: [number, number][] = []
      for (const [s, e] of [...intervals].sort((a, b) => a[0] - b[0])) {
        const last = out.at(-1)
        if (last && s <= last[1]) last[1] = Math.max(last[1], e)
        else out.push([s, e])
      }
      return out
    },
  },
]
