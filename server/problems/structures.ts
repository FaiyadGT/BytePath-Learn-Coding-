import { ascending, fromTree, ints, type Node, type ProblemDefinition, range, shuffle, text, toTree } from './define.ts'

/** Level-order array of a tree that is one long chain of right children. */
const rightChain = (length: number, value: (i: number) => number): (number | null)[] =>
  range(length).flatMap((i) => (i === 0 ? [value(0)] : [null, value(i)]))

const perfectTree = (depth: number, seed: number) => ints(seed, 2 ** depth - 1, -1000, 1000)

export const structures: ProblemDefinition[] = [
  {
    slug: 'reverse-linked-list',
    title: 'Reverse Linked List',
    difficulty: 'Easy',
    topics: ['linked-lists', 'recursion'],
    fn: 'reverseList',
    params: [['head', 'ListNode']],
    returns: 'ListNode',
    description: 'You are given the `head` of a singly linked list. Reverse the direction of the list and return its new head.\n\nIn the examples, a list is written as an array of its values.',
    inputFormat: 'The head of a linked list, possibly empty.',
    outputFormat: 'The head of the reversed list.',
    constraints: ['0 ≤ number of nodes ≤ 5,000', '-5,000 ≤ node value ≤ 5,000'],
    examples: [
      { args: [[1, 2, 3, 4, 5]], output: [5, 4, 3, 2, 1] },
      { args: [[1, 2]], output: [2, 1] },
      { args: [[]], output: [] },
    ],
    hints: ['Every node’s next pointer must point to the node that used to come before it.', 'Save the next node before you overwrite the pointer, or you lose the rest of the list.'],
    editorial: {
      approach:
        'Walk through the list with two references: the part already reversed and the node being processed. For each node, remember its successor, point it back at the reversed part, and move on. When the list runs out, the reversed part is the whole answer.',
      time: 'O(n)',
      space: 'O(1)',
      code: `class Solution:
    def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:
        previous = None
        while head:
            following = head.next
            head.next = previous
            previous = head
            head = following
        return previous`,
    },
    hidden: [[[7]], [[1, 1, 2]], [[-5000, 0, 5000]], [ints(101, 5000, -5000, 5000)]],
    solve: (head: number[]) => [...head].reverse(),
  },
  {
    slug: 'merge-two-sorted-lists',
    title: 'Merge Two Sorted Lists',
    difficulty: 'Easy',
    topics: ['linked-lists', 'recursion'],
    fn: 'mergeTwoLists',
    params: [['list1', 'ListNode'], ['list2', 'ListNode']],
    returns: 'ListNode',
    description: 'Two linked lists, `list1` and `list2`, are each sorted in non-decreasing order. Combine their nodes into a single sorted list and return its head.',
    inputFormat: 'The heads of two sorted linked lists, either of which may be empty.',
    outputFormat: 'The head of the merged list.',
    constraints: ['0 ≤ nodes in each list ≤ 3,000', '-10⁴ ≤ node value ≤ 10⁴'],
    examples: [
      { args: [[1, 2, 4], [1, 3, 4]], output: [1, 1, 2, 3, 4, 4] },
      { args: [[], []], output: [] },
      { args: [[], [0]], output: [0] },
    ],
    hints: ['The next node of the result is always the smaller of the two current heads.', 'A placeholder node in front of the result saves you from treating the first node differently.'],
    editorial: {
      approach:
        'Start with a dummy node and a `tail` reference. While both lists have nodes, attach the smaller head and advance that list. When one runs out, attach the rest of the other, which is already sorted.',
      time: 'O(n + m)',
      space: 'O(1)',
      code: `class Solution:
    def mergeTwoLists(self, list1: Optional[ListNode], list2: Optional[ListNode]) -> Optional[ListNode]:
        dummy = tail = ListNode()
        while list1 and list2:
            if list1.val <= list2.val:
                tail.next, list1 = list1, list1.next
            else:
                tail.next, list2 = list2, list2.next
            tail = tail.next
        tail.next = list1 or list2
        return dummy.next`,
    },
    hidden: [[[5], []], [[2], [1]], [[1, 2, 3], [4, 5, 6]], [[-3, -3], [-3]], [ints(103, 3000, -10000, 10000).sort(ascending), ints(104, 3000, -10000, 10000).sort(ascending)]],
    solve: (a: number[], b: number[]) => [...a, ...b].sort(ascending),
  },
  {
    slug: 'remove-nth-node-from-end-of-list',
    title: 'Remove Nth Node From End of List',
    difficulty: 'Medium',
    topics: ['linked-lists', 'two-pointers'],
    fn: 'removeNthFromEnd',
    params: [['head', 'ListNode'], ['n', 'int']],
    returns: 'ListNode',
    description: 'Remove the `n`-th node counted from the **end** of a linked list and return the head of what remains.\n\nCan you do it in a single pass?',
    inputFormat: 'The head of a linked list and an integer `n`.',
    outputFormat: 'The head of the updated list.',
    constraints: ['1 ≤ number of nodes ≤ 5,000', '1 ≤ n ≤ number of nodes', '0 ≤ node value ≤ 1,000'],
    examples: [
      { args: [[1, 2, 3, 4, 5], 2], output: [1, 2, 3, 5], note: 'The second node from the end holds 4.' },
      { args: [[1], 1], output: [] },
      { args: [[1, 2], 1], output: [1] },
    ],
    hints: ['Two pointers that keep a fixed distance reach the end n nodes apart.', 'What happens when the node to remove is the head? A dummy node takes care of it.'],
    editorial: {
      approach:
        'Put a dummy node before the head and start two pointers there. Move the first one `n` steps ahead, then move both until the first is on the last node. The second is now just before the node to remove, so skip over it.\n\nThe dummy means that removing the head needs no special case.',
      time: 'O(n)',
      space: 'O(1)',
      code: `class Solution:
    def removeNthFromEnd(self, head: Optional[ListNode], n: int) -> Optional[ListNode]:
        dummy = ListNode(0, head)
        fast = slow = dummy
        for _ in range(n):
            fast = fast.next
        while fast.next:
            fast = fast.next
            slow = slow.next
        slow.next = slow.next.next
        return dummy.next`,
    },
    hidden: [[[1, 2], 2], [[1, 2, 3], 3], [[1, 2, 3], 2], [[9, 9, 9, 9], 4], [ints(107, 5000, 0, 1000), 4321]],
    solve: (head: number[], n: number) => head.filter((_, i) => i !== head.length - n),
  },
  {
    slug: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    topics: ['stacks-queues', 'strings'],
    fn: 'isValid',
    params: [['s', 'string']],
    returns: 'bool',
    description:
      'The string `s` consists only of the brackets `(`, `)`, `[`, `]`, `{` and `}`. It is valid when every opening bracket is closed by a bracket of the same kind, in the correct order.\n\nReturn whether `s` is valid.',
    inputFormat: 'A string `s` of brackets.',
    outputFormat: 'A boolean.',
    constraints: ['1 ≤ s.length ≤ 10,000', 's contains only the characters ()[]{}.'],
    examples: [
      { args: ['()[]{}'], output: true },
      { args: ['(]'], output: false },
      { args: ['([)]'], output: false, note: 'The “[” must be closed before the “(”.' },
    ],
    hints: ['Which opening bracket does a closing bracket have to match?', 'The most recent unmatched one. Which data structure gives you the most recent item?'],
    editorial: {
      approach:
        'Push opening brackets onto a stack. A closing bracket must match the one on top, which is then popped. A mismatch or an empty stack means the string is invalid.\n\nAt the end the stack must be empty, or some brackets were never closed.',
      time: 'O(n)',
      space: 'O(n)',
      code: `class Solution:
    def isValid(self, s: str) -> bool:
        pairs = {")": "(", "]": "[", "}": "{"}
        stack = []
        for ch in s:
            if ch not in pairs:
                stack.append(ch)
            elif not stack or stack.pop() != pairs[ch]:
                return False
        return not stack`,
    },
    hidden: [['('], [')'], ['()'], ['(('], ['{[]}'], ['(){}}{'], ['([{}])('], ['('.repeat(5000) + ')'.repeat(5000)], ['[('.repeat(2500) + ')]'.repeat(2499) + '])']],
    solve: (s: string) => {
      const stack: string[] = []
      for (const c of s) {
        const i = '([{'.indexOf(c)
        if (i >= 0) stack.push(')]}'[i]!)
        else if (stack.pop() !== c) return false
      }
      return stack.length === 0
    },
  },
  {
    slug: 'daily-temperatures',
    title: 'Daily Temperatures',
    difficulty: 'Medium',
    topics: ['stacks-queues', 'arrays'],
    fn: 'dailyTemperatures',
    params: [['temperatures', 'int[]']],
    returns: 'int[]',
    description:
      'Given a list of daily `temperatures`, work out for each day how many days you have to wait for a strictly warmer one.\n\nIf no warmer day follows, the answer for that day is `0`.',
    inputFormat: 'An integer array `temperatures`.',
    outputFormat: 'An integer array of the same length.',
    constraints: ['1 ≤ temperatures.length ≤ 20,000', '30 ≤ temperatures[i] ≤ 100'],
    examples: [
      { args: [[73, 74, 75, 71, 69, 72, 76, 73]], output: [1, 1, 4, 2, 1, 1, 0, 0], note: 'Day 2 (75°) waits until day 6 (76°), four days later.' },
      { args: [[30, 40, 50, 60]], output: [1, 1, 1, 0] },
    ],
    hints: ['Keep the days that are still waiting for a warmer one.', 'The temperatures of the waiting days never increase. Which one should you check first?'],
    editorial: {
      approach:
        'Keep a stack of days still waiting for a warmer temperature. Their temperatures never increase from bottom to top. When a warmer day arrives, pop every cooler day and record the distance.\n\nEach day is pushed and popped at most once, so the total work is linear.',
      time: 'O(n)',
      space: 'O(n)',
      code: `class Solution:
    def dailyTemperatures(self, temperatures: List[int]) -> List[int]:
        answer = [0] * len(temperatures)
        waiting = []
        for day, temp in enumerate(temperatures):
            while waiting and temperatures[waiting[-1]] < temp:
                previous = waiting.pop()
                answer[previous] = day - previous
            waiting.append(day)
        return answer`,
    },
    hidden: [[[50]], [[90, 80, 70]], [[60, 60, 61]], [[55, 38, 53, 81, 61, 93, 97, 32, 43, 78]], [ints(111, 20000, 30, 100)], [[...range(19999, () => 40), 41]]],
    solve: (t: number[]) => {
      const nextAt = new Map<number, number>()
      const out = t.map(() => 0)
      for (let i = t.length - 1; i >= 0; i--) {
        let best = Infinity
        for (let w = t[i]! + 1; w <= 100; w++) best = Math.min(best, nextAt.get(w) ?? Infinity)
        if (best < Infinity) out[i] = best - i
        nextAt.set(t[i]!, i)
      }
      return out
    },
  },
  {
    slug: 'largest-rectangle-in-histogram',
    title: 'Largest Rectangle in Histogram',
    difficulty: 'Hard',
    topics: ['stacks-queues', 'arrays'],
    fn: 'largestRectangleArea',
    params: [['heights', 'int[]']],
    returns: 'int',
    description: 'A histogram has bars one unit wide whose heights are given by `heights`. Return the area of the largest axis-aligned rectangle that fits entirely inside it.',
    inputFormat: 'An array `heights` of non-negative integers.',
    outputFormat: 'The largest area.',
    constraints: ['1 ≤ heights.length ≤ 20,000', '0 ≤ heights[i] ≤ 10⁴'],
    examples: [
      { args: [[2, 1, 5, 6, 2, 3]], output: 10, note: 'The bars 5 and 6 fit a rectangle 2 wide and 5 tall.' },
      { args: [[2, 4]], output: 4 },
    ],
    hints: [
      'The best rectangle is as tall as one of its bars. For a given bar, how far can it extend both ways?',
      'You need the nearest shorter bar on each side.',
      'A stack of bars with increasing heights finds both in one pass.',
    ],
    editorial: {
      approach:
        'Keep a stack of bar indices with increasing heights. When a shorter bar arrives, the taller bars on top can’t extend any further. Pop each one: its right limit is the current index, and its left limit is the new top of the stack.\n\nA final bar of height zero flushes whatever is left.',
      time: 'O(n)',
      space: 'O(n)',
      code: `class Solution:
    def largestRectangleArea(self, heights: List[int]) -> int:
        stack = [-1]
        best = 0
        for i, height in enumerate(heights + [0]):
            while stack[-1] != -1 and heights[stack[-1]] >= height:
                tall = heights[stack.pop()]
                best = max(best, tall * (i - stack[-1] - 1))
            stack.append(i)
        return best`,
    },
    hidden: [[[0]], [[7]], [[1, 1, 1]], [[5, 4, 3, 2, 1]], [[2, 1, 2]], [[4, 2, 0, 3, 2, 5]], [ints(113, 20000, 0, 10000)], [range(20000, (i) => i >> 1)]],
    solve: (h: number[]) => {
      const n = h.length
      const left = Array<number>(n)
      const right = Array<number>(n)
      for (let i = 0; i < n; i++) {
        let j = i - 1
        while (j >= 0 && h[j]! >= h[i]!) j = left[j]!
        left[i] = j
      }
      for (let i = n - 1; i >= 0; i--) {
        let j = i + 1
        while (j < n && h[j]! >= h[i]!) j = right[j]!
        right[i] = j
      }
      return h.reduce((best, x, i) => Math.max(best, x * (right[i]! - left[i]! - 1)), 0)
    },
  },
  {
    slug: 'maximum-depth-of-binary-tree',
    title: 'Maximum Depth of Binary Tree',
    difficulty: 'Easy',
    topics: ['binary-trees', 'trees', 'recursion'],
    fn: 'maxDepth',
    params: [['root', 'TreeNode']],
    returns: 'int',
    description:
      'Return the depth of a binary tree: the number of nodes on the longest path from the `root` down to a leaf. An empty tree has depth `0`.\n\nIn the examples, trees are written level by level, with `null` for a missing child.',
    inputFormat: 'The root of a binary tree, possibly empty.',
    outputFormat: 'The depth of the tree.',
    constraints: ['0 ≤ number of nodes ≤ 5,000', 'The tree is at most 1,000 levels deep.'],
    examples: [
      { args: [[3, 9, 20, null, null, 15, 7]], output: 3 },
      { args: [[1, null, 2]], output: 2 },
    ],
    hints: ['If you knew the depth of both subtrees, what would the depth of the whole tree be?', 'What is the depth of a missing node?'],
    editorial: {
      approach: 'A tree’s depth is one more than the deeper of its two subtrees, and an empty tree has depth zero. That definition translates directly into a recursive function.',
      time: 'O(n)',
      space: 'O(height) for the call stack',
      code: `class Solution:
    def maxDepth(self, root: Optional[TreeNode]) -> int:
        if root is None:
            return 0
        return 1 + max(self.maxDepth(root.left), self.maxDepth(root.right))`,
    },
    hidden: [[[]], [[0]], [[1, 2, 3, 4, null, null, 5]], [[1, 2, null, 3, null, 4]], [perfectTree(12, 121)], [rightChain(1000, (i) => i)]],
    solve: (root: (number | null)[]) => {
      let level = [toTree(root)].filter((n) => n !== null)
      let depth = 0
      while (level.length) {
        depth++
        level = level.flatMap((n) => [n.left, n.right]).filter((n) => n !== null)
      }
      return depth
    },
  },
  {
    slug: 'invert-binary-tree',
    title: 'Invert Binary Tree',
    difficulty: 'Easy',
    topics: ['binary-trees', 'trees', 'recursion'],
    fn: 'invertTree',
    params: [['root', 'TreeNode']],
    returns: 'TreeNode',
    description: 'Mirror a binary tree by swapping the left and right child of every node. Return the root of the mirrored tree.',
    inputFormat: 'The root of a binary tree, possibly empty.',
    outputFormat: 'The root of the mirrored tree.',
    constraints: ['0 ≤ number of nodes ≤ 5,000', 'The tree is at most 1,000 levels deep.'],
    examples: [
      { args: [[4, 2, 7, 1, 3, 6, 9]], output: [4, 7, 2, 9, 6, 3, 1] },
      { args: [[2, 1, 3]], output: [2, 3, 1] },
      { args: [[]], output: [] },
    ],
    hints: ['What do you have to do at a single node?', 'After swapping its children, the same task remains for each of them.'],
    editorial: {
      approach: 'Visit every node and swap its two children. Recursion does it in a few lines: invert both subtrees, then attach them on opposite sides.',
      time: 'O(n)',
      space: 'O(height) for the call stack',
      code: `class Solution:
    def invertTree(self, root: Optional[TreeNode]) -> Optional[TreeNode]:
        if root:
            root.left, root.right = self.invertTree(root.right), self.invertTree(root.left)
        return root`,
    },
    hidden: [[[1]], [[1, 2]], [[1, null, 2, 3]], [[1, 2, 3, 4, null, null, 5]], [perfectTree(12, 123)], [rightChain(1000, (i) => i)]],
    solve: (values: (number | null)[]) => {
      const root = toTree(values)
      const queue = root ? [root] : []
      for (const n of queue) {
        ;[n.left, n.right] = [n.right, n.left]
        if (n.left) queue.push(n.left)
        if (n.right) queue.push(n.right)
      }
      return fromTree(root)
    },
  },
  {
    slug: 'binary-tree-level-order-traversal',
    title: 'Binary Tree Level Order Traversal',
    difficulty: 'Medium',
    topics: ['binary-trees', 'trees', 'stacks-queues'],
    fn: 'levelOrder',
    params: [['root', 'TreeNode']],
    returns: 'int[][]',
    description: 'Return the values of a binary tree grouped by level: first the root, then its children, then their children, and so on. Within a level, go from left to right.',
    inputFormat: 'The root of a binary tree, possibly empty.',
    outputFormat: 'An array with one array of values per level.',
    constraints: ['0 ≤ number of nodes ≤ 5,000', '-1,000 ≤ node value ≤ 1,000'],
    examples: [
      { args: [[3, 9, 20, null, null, 15, 7]], output: [[3], [9, 20], [15, 7]] },
      { args: [[1]], output: [[1]] },
      { args: [[]], output: [] },
    ],
    hints: ['A queue visits nodes in the order you discovered them.', 'How many nodes are in the queue at the moment a level begins?'],
    editorial: {
      approach:
        'Run a breadth-first search with a queue. When a level begins, the queue holds exactly the nodes of that level. Take that many nodes out, collect their values, and add their children for the next round.',
      time: 'O(n)',
      space: 'O(n)',
      code: `class Solution:
    def levelOrder(self, root: Optional[TreeNode]) -> List[List[int]]:
        levels = []
        queue = deque([root] if root else [])
        while queue:
            level = []
            for _ in range(len(queue)):
                node = queue.popleft()
                level.append(node.val)
                if node.left:
                    queue.append(node.left)
                if node.right:
                    queue.append(node.right)
            levels.append(level)
        return levels`,
    },
    hidden: [[[1, 2]], [[1, null, 2]], [[1, 2, 3, 4, null, null, 5]], [[-1, 0, 1, null, -1000, 1000]], [perfectTree(12, 127)], [rightChain(800, (i) => i - 400)]],
    solve: (values: (number | null)[]) => {
      const levels: number[][] = []
      const visit = (n: Node | null, depth: number) => {
        if (!n) return
        ;(levels[depth] ??= []).push(n.val)
        visit(n.left, depth + 1)
        visit(n.right, depth + 1)
      }
      visit(toTree(values), 0)
      return levels
    },
  },
  {
    slug: 'validate-binary-search-tree',
    title: 'Validate Binary Search Tree',
    difficulty: 'Medium',
    topics: ['binary-trees', 'trees', 'recursion'],
    fn: 'isValidBST',
    params: [['root', 'TreeNode']],
    returns: 'bool',
    description:
      'Decide whether a binary tree is a valid binary search tree. For every node, **all** values in its left subtree must be strictly smaller, and **all** values in its right subtree strictly larger.',
    inputFormat: 'The root of a binary tree.',
    outputFormat: 'A boolean.',
    constraints: ['1 ≤ number of nodes ≤ 5,000', '-2³¹ ≤ node value ≤ 2³¹ − 1', 'The tree is at most 1,000 levels deep.'],
    examples: [
      { args: [[2, 1, 3]], output: true },
      { args: [[5, 1, 4, null, null, 3, 6]], output: false, note: 'The right child 4 is smaller than the root 5.' },
    ],
    hints: ['Comparing each node only with its direct children is not enough. Can you find a counterexample?', 'Every node has to lie between two limits inherited from its ancestors.'],
    editorial: {
      approach:
        'Pass down an open interval in which the node’s value must lie. Going left lowers the upper limit to the current value, and going right raises the lower limit.\n\nThe values span the full 32-bit range, so use wider limits or null instead of the integer extremes.',
      time: 'O(n)',
      space: 'O(height) for the call stack',
      code: `class Solution:
    def isValidBST(self, root: Optional[TreeNode]) -> bool:
        def valid(node, low, high):
            if node is None:
                return True
            if not low < node.val < high:
                return False
            return valid(node.left, low, node.val) and valid(node.right, node.val, high)

        return valid(root, -inf, inf)`,
    },
    hidden: [
      [[1]],
      [[2, 2, 2]],
      [[5, 4, 6, null, null, 3, 7]],
      [[2147483647]],
      [[-2147483648, null, 2147483647]],
      [[10, 5, 15, 3, 7, 12, 20]],
      [[10, 5, 15, 3, 11]],
      [rightChain(1000, (i) => i)],
      [rightChain(1000, (i) => (i === 999 ? 500 : i))],
    ],
    solve: (values: (number | null)[]) => {
      const order: number[] = []
      const visit = (n: Node | null) => {
        if (!n) return
        visit(n.left)
        order.push(n.val)
        visit(n.right)
      }
      visit(toTree(values))
      return order.every((v, i) => i === 0 || order[i - 1]! < v)
    },
  },
  {
    slug: 'number-of-islands',
    title: 'Number of Islands',
    difficulty: 'Medium',
    topics: ['graphs', 'arrays'],
    fn: 'numIslands',
    params: [['grid', 'string[]']],
    returns: 'int',
    description:
      'A map is given as rows of characters, where `1` is land and `0` is water. An island is a group of land cells connected horizontally or vertically. Everything outside the map is water.\n\nReturn the number of islands.',
    inputFormat: 'An array `grid` of equally long strings made of `0` and `1`.',
    outputFormat: 'The number of islands.',
    constraints: ['1 ≤ rows, columns ≤ 100', 'grid[i][j] is “0” or “1”.'],
    examples: [
      { args: [['11110', '11010', '11000', '00000']], output: 1 },
      { args: [['11000', '11000', '00100', '00011']], output: 3, note: 'Cells that touch only at a corner are not connected.' },
    ],
    hints: ['When you find land you haven’t seen, that’s a new island. How do you avoid counting it again?', 'Explore outward from that cell and mark all connected land as visited.'],
    editorial: {
      approach:
        'Scan the grid. Each unvisited land cell is a new island, so add one to the count and flood-fill from there, marking every connected land cell. An explicit stack avoids deep recursion on large islands.',
      time: 'O(rows · columns)',
      space: 'O(rows · columns)',
      code: `class Solution:
    def numIslands(self, grid: List[str]) -> int:
        rows, cols = len(grid), len(grid[0])
        seen = set()
        islands = 0
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] == "0" or (r, c) in seen:
                    continue
                islands += 1
                seen.add((r, c))
                stack = [(r, c)]
                while stack:
                    y, x = stack.pop()
                    for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                        if 0 <= ny < rows and 0 <= nx < cols and grid[ny][nx] == "1" and (ny, nx) not in seen:
                            seen.add((ny, nx))
                            stack.append((ny, nx))
        return islands`,
    },
    hidden: [
      [['0']],
      [['1']],
      [['101']],
      [['1', '0', '1', '1']],
      [['111', '101', '111']],
      [['10101', '01010', '10101']],
      [range(100).map((i) => text(130 + i, 100, '01'))],
      [range(100).map(() => '1'.repeat(100))],
    ],
    solve: (grid: string[]) => {
      const cols = grid[0]!.length
      const parent = range(grid.length * cols)
      const find = (x: number): number => {
        while (parent[x] !== x) x = parent[x] = parent[parent[x]!]!
        return x
      }
      grid.forEach((row, r) =>
        [...row].forEach((cell, c) => {
          if (cell !== '1') return
          if (row[c + 1] === '1') parent[find(r * cols + c)] = find(r * cols + c + 1)
          if (grid[r + 1]?.[c] === '1') parent[find(r * cols + c)] = find((r + 1) * cols + c)
        }),
      )
      return parent.filter((p, i) => p === i && grid[Math.floor(i / cols)]![i % cols] === '1').length
    },
  },
  {
    slug: 'course-schedule',
    title: 'Course Schedule',
    difficulty: 'Medium',
    topics: ['graphs'],
    fn: 'canFinish',
    params: [['numCourses', 'int'], ['prerequisites', 'int[][]']],
    returns: 'bool',
    description:
      'There are `numCourses` courses, numbered from `0`. Each pair `[a, b]` in `prerequisites` means that course `b` must be finished before course `a`.\n\nReturn `true` if there is an order in which all courses can be completed, and `false` otherwise.',
    inputFormat: 'An integer `numCourses` and an array `prerequisites` of `[a, b]` pairs.',
    outputFormat: 'A boolean.',
    constraints: ['1 ≤ numCourses ≤ 2,000', '0 ≤ prerequisites.length ≤ 5,000', 'All pairs are distinct.'],
    examples: [
      { args: [2, [[1, 0]]], output: true, note: 'Take course 0, then course 1.' },
      { args: [2, [[1, 0], [0, 1]]], output: false, note: 'Each course requires the other first.' },
    ],
    hints: ['Think of courses as nodes and prerequisites as arrows. What pattern makes finishing impossible?', 'Keep taking courses that have no unmet prerequisites. Do you get through all of them?'],
    editorial: {
      approach:
        'The courses can be completed exactly when the prerequisite graph has no cycle. Kahn’s algorithm checks this: count the unmet prerequisites of each course, take every course with none, and lower the counts of the courses that depend on it.\n\nIf some courses are never taken, they are stuck in or behind a cycle.',
      time: 'O(V + E)',
      space: 'O(V + E)',
      code: `class Solution:
    def canFinish(self, numCourses: int, prerequisites: List[List[int]]) -> bool:
        unlocks = [[] for _ in range(numCourses)]
        unmet = [0] * numCourses
        for course, required in prerequisites:
            unlocks[required].append(course)
            unmet[course] += 1
        ready = [c for c in range(numCourses) if unmet[c] == 0]
        taken = 0
        while ready:
            taken += 1
            for course in unlocks[ready.pop()]:
                unmet[course] -= 1
                if unmet[course] == 0:
                    ready.append(course)
        return taken == numCourses`,
    },
    hidden: [
      [1, []],
      [3, [[1, 0], [2, 1]]],
      [3, [[1, 0], [2, 1], [0, 2]]],
      [4, [[1, 0], [2, 0], [3, 1], [3, 2]]],
      [5, [[1, 4], [2, 4], [3, 1], [3, 2]]],
      [1, [[0, 0]]],
      [2000, shuffle(141, range(1999).map((i) => [i + 1, i]))],
      [2000, [...range(1999).map((i) => [i + 1, i]), [0, 1999]]],
    ],
    solve: (n: number, pairs: [number, number][]) => {
      const requires: number[][] = range(n).map(() => [])
      for (const [a, b] of pairs) requires[a]!.push(b)
      const state = Array<0 | 1 | 2>(n).fill(0)
      const acyclic = (v: number): boolean => {
        if (state[v]) return state[v] === 2
        state[v] = 1
        if (!requires[v]!.every(acyclic)) return false
        state[v] = 2
        return true
      }
      return range(n).every(acyclic)
    },
  },
]
