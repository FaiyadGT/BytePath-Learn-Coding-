import type { TopicSlug } from '../problems/define.ts'

export interface TopicGuide {
  /** One line for the overview page. */
  summary: string
  /** Paragraphs for someone meeting the topic for the first time. */
  explanation: string
  /** Clues in a problem statement that point to this topic. */
  signals: string[]
  /** A short Python example. `check` is run by the tests, never shown. */
  example: { title: string; code: string; check: string }
}

export const TOPIC_GUIDES: Record<TopicSlug, TopicGuide> = {
  arrays: {
    summary: 'Values stored side by side, reachable instantly by position.',
    explanation:
      'An array keeps its values in one continuous row, so jumping to position `i` takes the same time no matter how long the array is. Searching for a value, or inserting in the middle, may mean touching every element.\n\nMost array problems have an obvious solution that compares everything with everything. The skill to build is noticing what you can **remember** while walking through once, so that you never have to look back.',
    signals: ['You need a sum, maximum or count over a sequence', 'The question is about neighbouring elements or stretches', 'A nested loop works but is too slow'],
    example: {
      title: 'Carry one value along instead of looking back',
      code: `def largest_rise(prices):
    lowest = prices[0]
    best = 0
    for price in prices:
        best = max(best, price - lowest)
        lowest = min(lowest, price)
    return best`,
      check: 'assert largest_rise([7, 1, 5, 3, 6, 4]) == 5',
    },
  },
  strings: {
    summary: 'Sequences of characters, with a few traps of their own.',
    explanation:
      'A string behaves much like an array of characters, so most array techniques carry over. The main difference is that strings can’t be changed in Python, Java and JavaScript: every “change” builds a new string.\n\nAdding one character at a time inside a loop can therefore become slow. Collect the pieces in a list and join them once at the end.',
    signals: ['You compare words or look for repeated characters', 'Order of letters doesn’t matter, so counting is enough', 'You need a prefix, suffix or substring'],
    example: {
      title: 'Collect pieces, then join once',
      code: `def only_letters(text):
    kept = []
    for ch in text:
        if ch.isalpha():
            kept.append(ch.lower())
    return "".join(kept)`,
      check: 'assert only_letters("A-b 1C") == "abc"',
    },
  },
  'hash-tables': {
    summary: 'Look anything up by its key in constant time.',
    explanation:
      'A hash table, called a `dict` in Python, stores pairs of keys and values and finds any key in roughly constant time. A set is the same idea without the values: it only answers “have I seen this?”.\n\nThis is the most common way to remove a nested loop. Rather than searching the list again for a partner, store what you’ve seen and ask the table. The price is extra memory.',
    signals: ['You ask “have I seen this before?”', 'You need to count or group things', 'For each element you’re looking for a matching one'],
    example: {
      title: 'Count, then look up',
      code: `def first_unique(text):
    counts = {}
    for ch in text:
        counts[ch] = counts.get(ch, 0) + 1
    for i, ch in enumerate(text):
        if counts[ch] == 1:
            return i
    return -1`,
      check: 'assert first_unique("aabcb") == 3 and first_unique("aa") == -1',
    },
  },
  'two-pointers': {
    summary: 'Two positions moving through the data together.',
    explanation:
      'Instead of trying every pair, keep two positions and move one of them at each step. In a sorted array, pointers at both ends let you rule out an element with every comparison: if the sum is too small, only the left pointer can help by moving right.\n\nThe pointers can also start together and move at different speeds, which is useful in linked lists.',
    signals: ['The input is sorted, or sorting it does no harm', 'You’re looking for a pair or triple with some property', 'You compare the two ends of something'],
    example: {
      title: 'Close in from both ends',
      code: `def has_pair(sorted_nums, target):
    left, right = 0, len(sorted_nums) - 1
    while left < right:
        total = sorted_nums[left] + sorted_nums[right]
        if total == target:
            return True
        if total < target:
            left += 1
        else:
            right -= 1
    return False`,
      check: 'assert has_pair([1, 3, 5, 9], 12) and not has_pair([1, 3, 5], 7)',
    },
  },
  'sliding-window': {
    summary: 'A moving stretch that grows and shrinks as you scan.',
    explanation:
      'Many problems ask for the best continuous stretch of an array or string. Checking every stretch from scratch repeats a lot of work, because neighbouring stretches are nearly identical.\n\nA window avoids that. Extend the right edge to take in a new element. When the window breaks a rule, move the left edge forward until it is valid again. Each edge only ever moves forward, so the whole scan is linear.',
    signals: ['The words “substring”, “subarray” or “consecutive”', 'You want the longest or shortest stretch meeting a condition', 'Adding or removing one element is cheap to account for'],
    example: {
      title: 'Grow on the right, shrink on the left',
      code: `def longest_within(nums, limit):
    left = total = best = 0
    for right, num in enumerate(nums):
        total += num
        while total > limit:
            total -= nums[left]
            left += 1
        best = max(best, right - left + 1)
    return best`,
      check: 'assert longest_within([4, 2, 1, 1, 5], 4) == 3',
    },
  },
  'binary-search': {
    summary: 'Discard half of the possibilities with every question.',
    explanation:
      'To find a word in a paper dictionary you open it in the middle and decide which half to keep. Repeating that finds one item among a million in about 20 steps.\n\nIt isn’t limited to sorted arrays. It works whenever a yes-or-no question switches from “no” to “yes” exactly once. That includes questions about the **answer** itself, such as “is this speed fast enough?”.',
    signals: ['The data is sorted, or partly sorted', 'The task demands O(log n)', 'You want the smallest value that is good enough'],
    example: {
      title: 'Find where “no” turns into “yes”',
      code: `def first_at_least(sorted_nums, target):
    low, high = 0, len(sorted_nums)
    while low < high:
        mid = (low + high) // 2
        if sorted_nums[mid] >= target:
            high = mid
        else:
            low = mid + 1
    return low`,
      check: 'assert first_at_least([1, 3, 3, 8], 3) == 1 and first_at_least([1], 5) == 1',
    },
  },
  'linked-lists': {
    summary: 'Nodes that each point to the next one.',
    explanation:
      'A linked list is a chain: every node holds a value and a reference to the next node. You can’t jump to position `i`, but inserting or removing next to a node you’re holding only means changing a reference or two.\n\nThe usual mistake is overwriting a reference before saving what it pointed to, which loses the rest of the chain. A placeholder node in front of the head removes most special cases.',
    signals: ['The input is given as a `head` node', 'You need to rearrange nodes without extra memory', 'You need the middle, or a position counted from the end'],
    example: {
      title: 'One pointer at double speed finds the middle',
      code: `def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow`,
      check: `class N:
    def __init__(self, v, n=None): self.val, self.next = v, n
assert middle(N(1, N(2, N(3)))).val == 2`,
    },
  },
  'stacks-queues': {
    summary: 'Take out the newest item, or the oldest.',
    explanation:
      'A **stack** works like a pile of plates: the last one added is the first one out. It fits anything nested, where the most recent open item has to be closed first. A **queue** is a waiting line, where the first one in is the first one out, and it is the engine behind level-by-level exploration.\n\nA useful variation is the monotonic stack. It keeps only items still waiting for something, such as days waiting for a warmer one.',
    signals: ['Brackets, nesting or undo', '“The next greater” or “the previous smaller” element', 'Things are processed in order of arrival'],
    example: {
      title: 'Items wait on the stack until answered',
      code: `def next_greater(nums):
    answer = [-1] * len(nums)
    waiting = []
    for i, num in enumerate(nums):
        while waiting and nums[waiting[-1]] < num:
            answer[waiting.pop()] = num
        waiting.append(i)
    return answer`,
      check: 'assert next_greater([2, 1, 3]) == [3, 3, -1]',
    },
  },
  trees: {
    summary: 'Hierarchies that branch out from a single root.',
    explanation:
      'A tree starts at one root node, and every node can have children. There are no loops, so there is exactly one path from the root to any node.\n\nThe key insight is that every child is the root of a smaller tree. If you can combine the answers of the children into an answer for the parent, you’ve solved the whole tree.',
    signals: ['The data is a hierarchy', 'The question is about depth, paths or levels', 'The answer for a node depends on its children'],
    example: {
      title: 'Combine the answers of both subtrees',
      code: `def count_nodes(root):
    if root is None:
        return 0
    return 1 + count_nodes(root.left) + count_nodes(root.right)`,
      check: `class N:
    def __init__(self, l=None, r=None): self.left, self.right = l, r
assert count_nodes(N(N(), N(N()))) == 4`,
    },
  },
  'binary-trees': {
    summary: 'Trees where each node has at most two children.',
    explanation:
      'In a binary tree the children are called left and right. You can visit it depth first, following one branch to the bottom before trying the next, or level by level using a queue.\n\nA binary **search** tree adds a rule: everything on the left is smaller than the node, and everything on the right is larger. Visiting left, node, right therefore yields the values in sorted order.',
    signals: ['The input is a `root` with `left` and `right`', 'You need values level by level', 'The tree is described as a search tree'],
    example: {
      title: 'Left, node, right gives sorted order in a search tree',
      code: `def in_order(root):
    if root is None:
        return []
    return in_order(root.left) + [root.val] + in_order(root.right)`,
      check: `class N:
    def __init__(self, v, l=None, r=None): self.val, self.left, self.right = v, l, r
assert in_order(N(2, N(1), N(3))) == [1, 2, 3]`,
    },
  },
  graphs: {
    summary: 'Things and the connections between them.',
    explanation:
      'A graph is a set of nodes joined by edges: cities and roads, courses and prerequisites, or neighbouring cells on a map. Unlike trees, graphs can contain loops, so you must keep track of what you’ve already visited.\n\nTwo ways of exploring cover most problems. Depth first follows a path as far as it goes. Breadth first expands in rings, which finds the shortest route when every step costs the same.',
    signals: ['Grids where you move between neighbouring cells', 'Dependencies between tasks', 'Questions about connected groups or shortest routes'],
    example: {
      title: 'Explore everything reachable, once',
      code: `def reachable(graph, start):
    seen = {start}
    stack = [start]
    while stack:
        node = stack.pop()
        for neighbour in graph[node]:
            if neighbour not in seen:
                seen.add(neighbour)
                stack.append(neighbour)
    return seen`,
      check: 'assert reachable({1: [2], 2: [1], 3: []}, 1) == {1, 2}',
    },
  },
  'dynamic-programming': {
    summary: 'Solve each smaller version once and reuse the result.',
    explanation:
      'Some problems break into smaller versions of themselves, and the same small versions keep coming up. Dynamic programming stores each result so that it is only computed once.\n\nStart by describing in one sentence what `best[i]` means. Then ask what the **last** decision was: which coin, which step, which letter. That tells you which smaller answers you need. Fill the table from the simplest case upward.',
    signals: ['“How many ways” or “the minimum cost”', 'Each choice affects what is possible later', 'Plain recursion works but repeats itself'],
    example: {
      title: 'Build up from the smallest case',
      code: `def cheapest_climb(cost):
    best = [0] * (len(cost) + 1)
    for i in range(2, len(cost) + 1):
        best[i] = min(best[i - 1] + cost[i - 1], best[i - 2] + cost[i - 2])
    return best[-1]`,
      check: 'assert cheapest_climb([10, 15, 20]) == 15',
    },
  },
  backtracking: {
    summary: 'Try a choice, explore it, then undo it.',
    explanation:
      'Backtracking builds a solution one choice at a time. After exploring everything that follows from a choice, you undo it and try the next. It’s how you would walk through a maze: follow a corridor, and return to the last junction when it ends.\n\nThe number of combinations grows very quickly, so the art is to abandon a branch as soon as it can’t lead to a valid result.',
    signals: ['“Return all” combinations, subsets or arrangements', 'The input is small, often under 20', 'A solution is built step by step under rules'],
    example: {
      title: 'Choose, explore, undo',
      code: `def arrangements(items):
    result, current = [], []

    def explore():
        if len(current) == len(items):
            result.append(current[:])
            return
        for item in items:
            if item not in current:
                current.append(item)
                explore()
                current.pop()

    explore()
    return result`,
      check: 'assert len(arrangements([1, 2, 3])) == 6',
    },
  },
  greedy: {
    summary: 'Take the best option now and never look back.',
    explanation:
      'A greedy algorithm makes the choice that looks best at each step and never reconsiders it. When that works, the solution is short and fast.\n\nIt doesn’t always work. With coins 1, 3 and 4, taking the largest coin first pays 6 as 4 + 1 + 1, although 3 + 3 is better. Before trusting a greedy idea, look for a counterexample or a reason why the early choice can never hurt.',
    signals: ['One running value sums up everything so far', 'Sorting makes the right choice obvious', 'You can argue that a local choice never hurts later'],
    example: {
      title: 'Always take the meeting that ends first',
      code: `def most_meetings(meetings):
    count = 0
    free_from = 0
    for start, end in sorted(meetings, key=lambda m: m[1]):
        if start >= free_from:
            count += 1
            free_from = end
    return count`,
      check: 'assert most_meetings([(0, 5), (1, 2), (3, 4)]) == 2',
    },
  },
  sorting: {
    summary: 'Put things in order so the rest becomes easy.',
    explanation:
      'You’ll rarely write a sorting algorithm yourself, since every language has a fast one built in that takes O(n log n) time. What matters is recognising when sorting **first** simplifies everything after it.\n\nIn sorted data, equal values sit together, overlapping ranges are neighbours, and binary search and two pointers become possible. Most languages also let you sort by a key, such as an interval’s start.',
    signals: ['Order in the input doesn’t matter to the answer', 'You need duplicates, overlaps or closest values', 'O(n log n) is fast enough'],
    example: {
      title: 'After sorting, the closest values are neighbours',
      code: `def smallest_gap(nums):
    nums = sorted(nums)
    return min(b - a for a, b in zip(nums, nums[1:]))`,
      check: 'assert smallest_gap([10, 3, 8, 1]) == 2',
    },
  },
  recursion: {
    summary: 'A function that solves a smaller copy of its own problem.',
    explanation:
      'A recursive function needs two parts: a **base case** that is answered directly, and a step that reduces the problem and calls itself. Without a base case it never stops.\n\nWhen writing one, don’t trace every call in your head. Assume the call on the smaller input already returns the right answer, and work out how to finish from there. Each unfinished call uses memory, so very deep recursion can overflow.',
    signals: ['The data is nested or tree shaped', 'The problem contains a smaller version of itself', 'The definition refers to itself'],
    example: {
      title: 'Base case first, then the smaller problem',
      code: `def flatten(items):
    if not items:
        return []
    first, rest = items[0], items[1:]
    if isinstance(first, list):
        return flatten(first) + flatten(rest)
    return [first] + flatten(rest)`,
      check: 'assert flatten([1, [2, [3]], 4]) == [1, 2, 3, 4]',
    },
  },
  math: {
    summary: 'Digits, remainders and patterns in numbers.',
    explanation:
      'These problems need little theory, but a few tools come up constantly. The remainder operator `%` tests divisibility and wraps around cycles. Dividing by 10 and taking the remainder peels digits off a number one at a time.\n\nWatch the size of your numbers. In Java and C++, an `int` overflows a little above two billion, so sums and products may need a wider type.',
    signals: ['Digits, divisibility or repeating cycles', 'The input is a single number', 'Working out small cases by hand reveals a pattern'],
    example: {
      title: 'Peel off digits with division and remainder',
      code: `def digit_sum(n):
    total = 0
    while n > 0:
        n, digit = divmod(n, 10)
        total += digit
    return total`,
      check: 'assert digit_sum(409) == 13',
    },
  },
}
