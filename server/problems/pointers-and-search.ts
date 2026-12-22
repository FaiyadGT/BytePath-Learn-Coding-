import { ascending, ints, type ProblemDefinition, range, text } from './define.ts'

export const pointersAndSearch: ProblemDefinition[] = [
  {
    slug: 'valid-palindrome',
    title: 'Valid Palindrome',
    difficulty: 'Easy',
    topics: ['two-pointers', 'strings'],
    fn: 'isPalindrome',
    params: [['s', 'string']],
    returns: 'bool',
    description:
      'A phrase is a palindrome if it reads the same in both directions once you ignore case and everything that isn’t a letter or a digit.\n\nGiven a string `s`, return whether it is a palindrome. A string with no letters or digits counts as one.',
    inputFormat: 'A string `s`.',
    outputFormat: 'A boolean.',
    constraints: ['1 ≤ s.length ≤ 20,000', 's contains only printable ASCII characters.'],
    examples: [
      { args: ['A man, a plan, a canal: Panama'], output: true, note: 'It reads “amanaplanacanalpanama”.' },
      { args: ['race a car'], output: false },
      { args: [' '], output: true, note: 'Nothing is left after removing the space.' },
    ],
    hints: ['You could build a cleaned copy and reverse it. Can you do it without the copy?', 'Move one pointer from each end, skipping characters that don’t count.'],
    editorial: {
      approach:
        'Place a pointer at each end. Skip characters that aren’t alphanumeric, compare the two that remain in lowercase, then move both inward. Any mismatch means it isn’t a palindrome.',
      time: 'O(n)',
      space: 'O(1)',
      code: `class Solution:
    def isPalindrome(self, s: str) -> bool:
        left, right = 0, len(s) - 1
        while left < right:
            if not s[left].isalnum():
                left += 1
            elif not s[right].isalnum():
                right -= 1
            elif s[left].lower() != s[right].lower():
                return False
            else:
                left += 1
                right -= 1
        return True`,
    },
    hidden: [['a'], ['0P'], ['.,'], ['ab_a'], ['No lemon, no melon'], ['1a2'], ['a'.repeat(9999) + 'b' + 'a'.repeat(9999)], ['a'.repeat(10000) + 'b' + 'a'.repeat(9999)]],
    solve: (s: string) => {
      const clean = s.toLowerCase().replace(/[^a-z0-9]/g, '')
      return clean === [...clean].reverse().join('')
    },
  },
  {
    slug: 'two-sum-ii',
    title: 'Two Sum II: Sorted Input',
    difficulty: 'Medium',
    topics: ['two-pointers', 'arrays', 'binary-search'],
    fn: 'twoSum',
    params: [['numbers', 'int[]'], ['target', 'int']],
    returns: 'int[]',
    description:
      'The array `numbers` is sorted in non-decreasing order. Find the two elements that add up to `target` and return their positions, counted **from 1**, with the smaller position first.\n\nThere is exactly one solution, and you may not use the same element twice. Try to use only constant extra memory.',
    inputFormat: 'A sorted integer array `numbers` and an integer `target`.',
    outputFormat: 'An array `[i, j]` of 1-based positions with `i < j`.',
    constraints: ['2 ≤ numbers.length ≤ 20,000', '-10⁵ ≤ numbers[i] ≤ 10⁵', 'Exactly one solution exists.'],
    examples: [
      { args: [[2, 7, 11, 15], 9], output: [1, 2], note: '2 + 7 = 9, at positions 1 and 2.' },
      { args: [[2, 3, 4], 6], output: [1, 3] },
      { args: [[-1, 0], -1], output: [1, 2] },
    ],
    hints: ['Look at the smallest and the largest number together.', 'If that sum is too large, which of the two can’t be part of any solution?'],
    editorial: {
      approach:
        'Start with one pointer at each end. If the sum is too small, only moving the left pointer can raise it. If it is too large, only moving the right pointer can lower it. Every step rules out one element for good, so the pair is found in a single sweep.',
      time: 'O(n)',
      space: 'O(1)',
      code: `class Solution:
    def twoSum(self, numbers: List[int], target: int) -> List[int]:
        left, right = 0, len(numbers) - 1
        while left < right:
            total = numbers[left] + numbers[right]
            if total == target:
                return [left + 1, right + 1]
            if total < target:
                left += 1
            else:
                right -= 1
        return []`,
    },
    hidden: [
      [[1, 1], 2],
      [[-5, -3, 0, 2, 9], -8],
      [[1, 3, 5, 8, 12], 20],
      [[0, 0, 3, 4], 0],
      [range(20000, (i) => i * 2 + (i === 19999 ? 1 : 0)), 39997 + 2],
    ],
    solve: (numbers: number[], target: number) => {
      const seen = new Map<number, number>()
      for (const [i, n] of numbers.entries()) {
        const j = seen.get(target - n)
        if (j !== undefined) return [j + 1, i + 1]
        seen.set(n, i)
      }
      return []
    },
  },
  {
    slug: '3sum',
    title: '3Sum',
    difficulty: 'Medium',
    topics: ['two-pointers', 'arrays', 'sorting'],
    fn: 'threeSum',
    params: [['nums', 'int[]']],
    returns: 'int[][]',
    comparator: 'unordered-nested',
    description:
      'Find every distinct triple of values from `nums`, taken from three different positions, that adds up to zero.\n\nThe result must not contain the same triple twice. Triples, and the numbers inside them, may be in any order.',
    inputFormat: 'An integer array `nums`.',
    outputFormat: 'An array of triples.',
    constraints: ['3 ≤ nums.length ≤ 1,000', '-10⁵ ≤ nums[i] ≤ 10⁵'],
    examples: [
      { args: [[-1, 0, 1, 2, -1, -4]], output: [[-1, -1, 2], [-1, 0, 1]], note: 'The triple [-1, 0, 1] can be formed in two ways but is listed once.' },
      { args: [[0, 1, 1]], output: [] },
      { args: [[0, 0, 0]], output: [[0, 0, 0]] },
    ],
    hints: ['Fix one number. What problem remains for the other two?', 'Sorting makes the rest a sorted two-sum, and puts duplicates side by side so you can skip them.'],
    editorial: {
      approach:
        'Sort the array and fix the smallest element of the triple. The remaining two must sum to its negative, which the two-pointer sweep finds in linear time.\n\nTo avoid repeats, skip a fixed element equal to the previous one, and after each match move the left pointer past equal values.',
      time: 'O(n²)',
      space: 'O(1) besides sorting and output',
      code: `class Solution:
    def threeSum(self, nums: List[int]) -> List[List[int]]:
        nums.sort()
        result = []
        for i, first in enumerate(nums):
            if first > 0:
                break
            if i > 0 and first == nums[i - 1]:
                continue
            left, right = i + 1, len(nums) - 1
            while left < right:
                total = first + nums[left] + nums[right]
                if total < 0:
                    left += 1
                elif total > 0:
                    right -= 1
                else:
                    result.append([first, nums[left], nums[right]])
                    left += 1
                    while left < right and nums[left] == nums[left - 1]:
                        left += 1
        return result`,
    },
    hidden: [
      [[1, 2, 3]],
      [[-2, 0, 1, 1, 2]],
      [[0, 0, 0, 0]],
      [[3, 0, -2, -1, 1, 2]],
      [[-4, -2, -2, -2, 0, 1, 2, 2, 2, 3, 3, 4, 4, 6, 6]],
      [ints(51, 1000, -3000, 3000)],
    ],
    solve: (nums: number[]) => {
      const counts = new Map<number, number>()
      for (const n of nums) counts.set(n, (counts.get(n) ?? 0) + 1)
      const values = [...counts.keys()].sort(ascending)
      const out: number[][] = []
      for (const [i, a] of values.entries()) {
        for (const b of values.slice(i)) {
          const c = -a - b
          if (c < b) break
          const need = new Map<number, number>()
          for (const x of [a, b, c]) need.set(x, (need.get(x) ?? 0) + 1)
          if ([...need].every(([x, k]) => (counts.get(x) ?? 0) >= k)) out.push([a, b, c])
        }
      }
      return out
    },
  },
  {
    slug: 'container-with-most-water',
    title: 'Container With Most Water',
    difficulty: 'Medium',
    topics: ['two-pointers', 'greedy', 'arrays'],
    fn: 'maxArea',
    params: [['height', 'int[]']],
    returns: 'int',
    description:
      'Vertical walls stand at positions 0, 1, 2, … and the wall at position `i` has height `height[i]`. Choose two walls so that the container they form with the ground holds as much water as possible.\n\nThe water level is limited by the shorter wall. Return the largest possible area.',
    inputFormat: 'An integer array `height`.',
    outputFormat: 'The maximum area.',
    constraints: ['2 ≤ height.length ≤ 20,000', '0 ≤ height[i] ≤ 10⁴'],
    examples: [
      { args: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], output: 49, note: 'Walls of height 8 and 7 stand 7 apart: 7 × 7 = 49.' },
      { args: [[1, 1]], output: 1 },
    ],
    hints: ['Begin with the widest container. Any other one is narrower, so it must be taller to win.', 'Which of the two walls should you give up when moving inward?'],
    editorial: {
      approach:
        'Start with the outermost walls and record the area. Then move the pointer at the **shorter** wall inward.\n\nThat is safe: the shorter wall caps the height, so pairing it with any closer wall gives less width and no extra height. It has already reached its best result.',
      time: 'O(n)',
      space: 'O(1)',
      code: `class Solution:
    def maxArea(self, height: List[int]) -> int:
        left, right = 0, len(height) - 1
        best = 0
        while left < right:
            best = max(best, (right - left) * min(height[left], height[right]))
            if height[left] < height[right]:
                left += 1
            else:
                right -= 1
        return best`,
    },
    hidden: [[[0, 0]], [[4, 3, 2, 1, 4]], [[1, 2, 1]], [[1, 2, 4, 3]], [ints(61, 3000, 0, 10000)], [range(20000, (i) => i % 10001)]],
    solve: (h: number[]) => {
      // For each wall taken as the shorter one, the best partner is the farthest wall at least as tall.
      let best = 0
      const order = h.map((_, i) => i).sort((a, b) => h[b]! - h[a]!)
      let lo = Infinity
      let hi = -Infinity
      for (const i of order) {
        lo = Math.min(lo, i)
        hi = Math.max(hi, i)
        best = Math.max(best, h[i]! * Math.max(i - lo, hi - i))
      }
      return best
    },
  },
  {
    slug: 'trapping-rain-water',
    title: 'Trapping Rain Water',
    difficulty: 'Hard',
    topics: ['two-pointers', 'dynamic-programming', 'stacks-queues'],
    fn: 'trap',
    params: [['height', 'int[]']],
    returns: 'int',
    description:
      'An elevation map is given as an array `height`, where each entry is the height of a bar one unit wide. After heavy rain, water settles between the bars.\n\nReturn how many units of water are trapped.',
    inputFormat: 'An array `height` of non-negative integers.',
    outputFormat: 'The total amount of trapped water.',
    constraints: ['1 ≤ height.length ≤ 20,000', '0 ≤ height[i] ≤ 10⁴'],
    examples: [
      { args: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], output: 6 },
      { args: [[4, 2, 0, 3, 2, 5]], output: 9, note: 'Between the 4 and the 5, water rises to level 4: 2 + 4 + 1 + 2 = 9.' },
    ],
    hints: [
      'The water above a single bar depends only on the tallest bar to its left and the tallest to its right.',
      'The level is the smaller of those two maxima. Precompute them, or find a way to know the smaller one as you go.',
    ],
    editorial: {
      approach:
        'Water above bar `i` equals `min(highest left, highest right) - height[i]`. Use two pointers and track the highest bar seen from each side.\n\nWhichever side has the lower maximum determines the level there, no matter what lies in the middle, so that side can be settled and its pointer moved.',
      time: 'O(n)',
      space: 'O(1)',
      code: `class Solution:
    def trap(self, height: List[int]) -> int:
        left, right = 0, len(height) - 1
        left_max = right_max = water = 0
        while left <= right:
            if left_max <= right_max:
                left_max = max(left_max, height[left])
                water += left_max - height[left]
                left += 1
            else:
                right_max = max(right_max, height[right])
                water += right_max - height[right]
                right -= 1
        return water`,
    },
    hidden: [[[5]], [[1, 2, 3]], [[3, 2, 1]], [[2, 0, 2]], [[5, 4, 1, 2]], [[0, 7, 1, 4, 6]], [ints(71, 20000, 0, 10000)]],
    solve: (h: number[]) => {
      const right = [...h]
      for (let i = h.length - 2; i >= 0; i--) right[i] = Math.max(right[i]!, right[i + 1]!)
      let left = 0
      let water = 0
      h.forEach((x, i) => {
        left = Math.max(left, x)
        water += Math.min(left, right[i]!) - x
      })
      return water
    },
  },
  {
    slug: 'best-time-to-buy-and-sell-stock',
    title: 'Best Time to Buy and Sell Stock',
    difficulty: 'Easy',
    topics: ['sliding-window', 'arrays', 'dynamic-programming'],
    fn: 'maxProfit',
    params: [['prices', 'int[]']],
    returns: 'int',
    description:
      '`prices[i]` is the price of a stock on day `i`. You may buy one share on one day and sell it on a **later** day.\n\nReturn the largest profit you can make. If no trade makes money, return `0`.',
    inputFormat: 'An integer array `prices`.',
    outputFormat: 'The maximum profit.',
    constraints: ['1 ≤ prices.length ≤ 20,000', '0 ≤ prices[i] ≤ 10⁴'],
    examples: [
      { args: [[7, 1, 5, 3, 6, 4]], output: 5, note: 'Buy at 1 on day 1 and sell at 6 on day 4.' },
      { args: [[7, 6, 4, 3, 1]], output: 0, note: 'The price only falls, so it is best not to trade.' },
    ],
    hints: ['If you sell today, on which earlier day would you like to have bought?', 'You only need to remember one number about the past.'],
    editorial: {
      approach:
        'Scan the days once while remembering the lowest price so far. On each day, selling now would earn `price - lowest`. Keep the best of those, then update the lowest price.',
      time: 'O(n)',
      space: 'O(1)',
      code: `class Solution:
    def maxProfit(self, prices: List[int]) -> int:
        lowest = prices[0]
        best = 0
        for price in prices:
            best = max(best, price - lowest)
            lowest = min(lowest, price)
        return best`,
    },
    hidden: [[[3]], [[1, 2]], [[2, 1]], [[2, 4, 1]], [[3, 2, 6, 5, 0, 3]], [ints(81, 20000, 0, 10000)], [range(20000, (i) => 10000 - (i >> 1))]],
    solve: (p: number[]) => {
      let high = 0
      let best = 0
      for (let i = p.length - 1; i >= 0; i--) {
        high = Math.max(high, p[i]!)
        best = Math.max(best, high - p[i]!)
      }
      return best
    },
  },
  {
    slug: 'longest-substring-without-repeating-characters',
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'Medium',
    topics: ['sliding-window', 'strings', 'hash-tables'],
    fn: 'lengthOfLongestSubstring',
    params: [['s', 'string']],
    returns: 'int',
    description: 'Given a string `s`, return the length of its longest contiguous substring in which no character occurs twice.',
    inputFormat: 'A string `s`, possibly empty.',
    outputFormat: 'The length of the longest such substring.',
    constraints: ['0 ≤ s.length ≤ 20,000', 's contains only printable ASCII characters.'],
    examples: [
      { args: ['abcabcbb'], output: 3, note: '“abc” has no repeats.' },
      { args: ['bbbbb'], output: 1 },
      { args: ['pwwkew'], output: 3, note: 'The answer is “wke”. “pwke” is not contiguous.' },
    ],
    hints: ['Keep a window that never contains a repeated character.', 'When a new character is already in the window, how far must the left edge move?'],
    editorial: {
      approach:
        'Slide a window over the string and store the last index of each character. When the new character already occurs inside the window, jump the left edge to just after that occurrence. The widest window seen is the answer.\n\nCheck that the stored index is actually inside the window, because it may be left over from earlier.',
      time: 'O(n)',
      space: 'O(size of the alphabet)',
      code: `class Solution:
    def lengthOfLongestSubstring(self, s: str) -> int:
        last_seen = {}
        left = best = 0
        for right, ch in enumerate(s):
            if last_seen.get(ch, -1) >= left:
                left = last_seen[ch] + 1
            last_seen[ch] = right
            best = max(best, right - left + 1)
        return best`,
    },
    hidden: [[''], [' '], ['au'], ['dvdf'], ['abba'], ['tmmzuxt'], ['a b!c a"\\'], [text(91, 20000, 'abcdefghijklmnopqrstuvwxyz0123456789')]],
    solve: (s: string) => {
      const window = new Set<string>()
      let left = 0
      let best = 0
      for (const ch of s) {
        while (window.has(ch)) window.delete(s[left++]!)
        window.add(ch)
        best = Math.max(best, window.size)
      }
      return best
    },
  },
  {
    slug: 'minimum-window-substring',
    title: 'Minimum Window Substring',
    difficulty: 'Hard',
    topics: ['sliding-window', 'strings', 'hash-tables'],
    fn: 'minWindow',
    params: [['s', 'string'], ['t', 'string']],
    returns: 'string',
    description:
      'Find the shortest contiguous substring of `s` that contains every character of `t`, including repeats: if `t` has two `a`s, the substring needs at least two.\n\nIf several substrings tie for shortest, return the one that starts earliest. If none exists, return an empty string.',
    inputFormat: 'Two strings `s` and `t`.',
    outputFormat: 'The shortest matching substring, or an empty string.',
    constraints: ['1 ≤ s.length, t.length ≤ 20,000', 's and t contain only English letters.'],
    examples: [
      { args: ['ADOBECODEBANC', 'ABC'], output: 'BANC' },
      { args: ['a', 'a'], output: 'a' },
      { args: ['a', 'aa'], output: '', note: 's has only one “a”, but two are needed.' },
    ],
    hints: [
      'Grow a window to the right until it contains everything you need.',
      'Once it does, shrink it from the left for as long as it stays valid.',
      'Keep one counter of missing characters so that checking validity takes constant time.',
    ],
    editorial: {
      approach:
        'Store how many of each character are still needed, plus one total of missing characters. Extending the right edge uses up need. When nothing is missing, the window is valid, so advance the left edge past surplus characters and record its length.\n\nThen drop the leftmost character, which makes the window invalid again, and continue. Each edge moves at most `n` times.',
      time: 'O(|s| + |t|)',
      space: 'O(size of the alphabet)',
      code: `class Solution:
    def minWindow(self, s: str, t: str) -> str:
        need = Counter(t)
        missing = len(t)
        left = 0
        best = None
        for right, ch in enumerate(s):
            if need[ch] > 0:
                missing -= 1
            need[ch] -= 1
            if missing:
                continue
            while need[s[left]] < 0:
                need[s[left]] += 1
                left += 1
            if best is None or right - left < best[1] - best[0]:
                best = (left, right)
            need[s[left]] += 1
            missing += 1
            left += 1
        return s[best[0]:best[1] + 1] if best else ""`,
    },
    hidden: [
      ['a', 'b'],
      ['ab', 'b'],
      ['bba', 'ab'],
      ['cabwefgewcwaefgcf', 'cae'],
      ['aaflslflsldkalskaaa', 'aaa'],
      ['aAbB', 'AB'],
      [text(95, 20000, 'abcdefghijklmnopqrstuvwxyz'), 'zyxwvuzz'],
      ['a'.repeat(19999) + 'b', 'ab'],
    ],
    solve: (s: string, t: string) => {
      const need = new Map<string, number>()
      for (const c of t) need.set(c, (need.get(c) ?? 0) + 1)
      const have = new Map<string, number>()
      let covered = 0
      let left = 0
      let best: string | null = null
      for (let right = 0; right < s.length; right++) {
        const c = s[right]!
        have.set(c, (have.get(c) ?? 0) + 1)
        if (have.get(c) === need.get(c)) covered++
        while (covered === need.size) {
          if (best === null || right - left + 1 < best.length) best = s.slice(left, right + 1)
          const d = s[left++]!
          if (have.get(d) === need.get(d)) covered--
          have.set(d, have.get(d)! - 1)
        }
      }
      return best ?? ''
    },
  },
  {
    slug: 'binary-search',
    title: 'Binary Search',
    difficulty: 'Easy',
    topics: ['binary-search', 'arrays'],
    fn: 'search',
    params: [['nums', 'int[]'], ['target', 'int']],
    returns: 'int',
    description:
      'The array `nums` is sorted in increasing order and has no duplicates. Return the index of `target`, or `-1` if it isn’t there.\n\nYour solution should take O(log n) time.',
    inputFormat: 'A sorted integer array `nums` and an integer `target`.',
    outputFormat: 'The zero-based index of `target`, or `-1`.',
    constraints: ['1 ≤ nums.length ≤ 20,000', '-10⁵ ≤ nums[i], target ≤ 10⁵', 'All values are distinct and sorted.'],
    examples: [
      { args: [[-1, 0, 3, 5, 9, 12], 9], output: 4 },
      { args: [[-1, 0, 3, 5, 9, 12], 2], output: -1 },
    ],
    hints: ['Compare the target with the middle element. Which half can you ignore?', 'Be careful to exclude the middle itself when narrowing, or the loop may never end.'],
    editorial: {
      approach:
        'Keep a range that must contain the target if it exists. Compare the middle element: a match ends the search, and otherwise half of the range, middle included, is ruled out. When the range is empty, the target is absent.',
      time: 'O(log n)',
      space: 'O(1)',
      code: `class Solution:
    def search(self, nums: List[int], target: int) -> int:
        low, high = 0, len(nums) - 1
        while low <= high:
            mid = (low + high) // 2
            if nums[mid] == target:
                return mid
            if nums[mid] < target:
                low = mid + 1
            else:
                high = mid - 1
        return -1`,
    },
    hidden: [[[5], 5], [[5], -5], [[1, 3], 3], [[1, 3], 1], [[1, 3], 2], [range(20000, (i) => i * 3 - 30000), 29997], [range(20000, (i) => i * 3 - 30000), 1]],
    solve: (nums: number[], target: number) => nums.indexOf(target),
  },
  {
    slug: 'search-in-rotated-sorted-array',
    title: 'Search in Rotated Sorted Array',
    difficulty: 'Medium',
    topics: ['binary-search', 'arrays'],
    fn: 'search',
    params: [['nums', 'int[]'], ['target', 'int']],
    returns: 'int',
    description:
      'An increasing array of distinct integers was cut at an unknown point and the two parts were swapped. For example, `[0,1,2,4,5,6,7]` might become `[4,5,6,7,0,1,2]`. It may also be unchanged.\n\nGiven the resulting array `nums`, return the index of `target`, or `-1` if it is missing. Aim for O(log n) time.',
    inputFormat: 'An integer array `nums` and an integer `target`.',
    outputFormat: 'The zero-based index of `target`, or `-1`.',
    constraints: ['1 ≤ nums.length ≤ 20,000', '-10⁵ ≤ nums[i], target ≤ 10⁵', 'All values are distinct.'],
    examples: [
      { args: [[4, 5, 6, 7, 0, 1, 2], 0], output: 4 },
      { args: [[4, 5, 6, 7, 0, 1, 2], 3], output: -1 },
      { args: [[1], 0], output: -1 },
    ],
    hints: ['Split the array anywhere: at least one half is always properly sorted.', 'In a sorted half, comparing with its two ends tells you whether the target lies inside.'],
    editorial: {
      approach:
        'Run a binary search, but at each step work out which half is sorted by comparing `nums[low]` with `nums[mid]`. If the target falls within the sorted half’s range, continue there. Otherwise it can only be in the other half.',
      time: 'O(log n)',
      space: 'O(1)',
      code: `class Solution:
    def search(self, nums: List[int], target: int) -> int:
        low, high = 0, len(nums) - 1
        while low <= high:
            mid = (low + high) // 2
            if nums[mid] == target:
                return mid
            if nums[low] <= nums[mid]:
                if nums[low] <= target < nums[mid]:
                    high = mid - 1
                else:
                    low = mid + 1
            elif nums[mid] < target <= nums[high]:
                low = mid + 1
            else:
                high = mid - 1
        return -1`,
    },
    hidden: [
      [[1], 1],
      [[1, 3], 3],
      [[3, 1], 1],
      [[5, 1, 3], 5],
      [[1, 2, 3, 4, 5], 4],
      [[6, 7, 1, 2, 3, 4, 5], 6],
      [range(20000, (i) => ((i + 7331) % 20000) * 2), 14660],
      [range(20000, (i) => ((i + 7331) % 20000) * 2), 14661],
    ],
    solve: (nums: number[], target: number) => nums.indexOf(target),
  },
  {
    slug: 'koko-eating-bananas',
    title: 'Koko Eating Bananas',
    difficulty: 'Medium',
    topics: ['binary-search', 'arrays'],
    fn: 'minEatingSpeed',
    params: [['piles', 'int[]'], ['h', 'int']],
    returns: 'int',
    description:
      'Koko has several piles of bananas and `h` hours to finish them. She picks a fixed speed `k`. Each hour she chooses one pile and eats up to `k` bananas from it. If fewer are left, she finishes the pile and waits for the next hour.\n\nReturn the smallest whole number `k` that lets her eat everything within `h` hours.',
    inputFormat: 'An integer array `piles` and an integer `h`.',
    outputFormat: 'The minimum speed `k`.',
    constraints: ['1 ≤ piles.length ≤ 10,000', 'piles.length ≤ h ≤ 10⁹', '1 ≤ piles[i] ≤ 10⁹'],
    examples: [
      { args: [[3, 6, 7, 11], 8], output: 4, note: 'At speed 4 the piles take 1 + 2 + 2 + 3 = 8 hours.' },
      { args: [[30, 11, 23, 4, 20], 5], output: 30, note: 'With one hour per pile, she must clear the biggest in an hour.' },
      { args: [[30, 11, 23, 4, 20], 6], output: 23 },
    ],
    hints: ['For a fixed speed, how many hours does one pile take?', 'If speed k is enough, so is every faster speed. What does that suggest?'],
    editorial: {
      approach:
        'Binary search on the **answer**. Speeds that are fast enough form a continuous range up to the largest pile, so look for its lower end. To test a speed, add up `ceil(pile / speed)` over all piles.\n\nThe total can exceed 32 bits at low speeds, so use a wider type in Java and C++.',
      time: 'O(n log m) where m is the largest pile',
      space: 'O(1)',
      code: `class Solution:
    def minEatingSpeed(self, piles: List[int], h: int) -> int:
        low, high = 1, max(piles)
        while low < high:
            speed = (low + high) // 2
            hours = sum((pile + speed - 1) // speed for pile in piles)
            if hours <= h:
                high = speed
            else:
                low = speed + 1
        return low`,
    },
    hidden: [
      [[1], 1],
      [[1000000000], 2],
      [[312884470], 312884469],
      [[1, 1, 1, 999999999], 10],
      [[2, 2], 1000000000],
      [ints(97, 10000, 1, 1000000000), 25000],
    ],
    solve: (piles: number[], h: number) => {
      let k = 0
      // Greedy bit descent: the largest speed that is still too slow, plus one.
      for (let step = 2 ** 30; step >= 1; step /= 2) {
        const hours = piles.reduce((t, p) => t + Math.ceil(p / (k + step)), 0)
        if (hours > h) k += step
      }
      return k + 1
    },
  },
]
