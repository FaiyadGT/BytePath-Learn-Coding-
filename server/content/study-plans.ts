export interface StudyPlanDefinition {
  slug: string
  title: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  summary: string
  /** Worked through in order; each stage builds on the ones before it. */
  stages: { title: string; goal: string; problems: string[] }[]
}

export const STUDY_PLANS: StudyPlanDefinition[] = [
  {
    slug: 'first-steps',
    title: 'First steps',
    level: 'Beginner',
    summary: 'Start here if you know the basics of a language but haven’t solved algorithm problems before.',
    stages: [
      {
        title: 'Loops and lookups',
        goal: 'Get used to the editor, then learn how a set or dictionary replaces a second loop.',
        problems: ['fizz-buzz', 'contains-duplicate', 'valid-anagram', 'two-sum'],
      },
      {
        title: 'One pass is enough',
        goal: 'Solve string and array problems by keeping track of the right thing as you go.',
        problems: ['longest-common-prefix', 'valid-palindrome', 'best-time-to-buy-and-sell-stock', 'happy-number'],
      },
      {
        title: 'Two classic tools',
        goal: 'Halve the search space with binary search, and match nested items with a stack.',
        problems: ['binary-search', 'valid-parentheses'],
      },
      {
        title: 'Linked lists and recursion',
        goal: 'Follow and change references, then let a function call itself.',
        problems: ['reverse-linked-list', 'merge-two-sorted-lists', 'maximum-depth-of-binary-tree', 'invert-binary-tree', 'climbing-stairs'],
      },
    ],
  },
  {
    slug: 'core-patterns',
    title: 'Core patterns',
    level: 'Intermediate',
    summary: 'The techniques behind most interview questions, one pattern at a time.',
    stages: [
      {
        title: 'Hashing in depth',
        goal: 'Choose keys that group and count, and avoid sorting where you can.',
        problems: ['group-anagrams', 'top-k-frequent-elements', 'product-of-array-except-self', 'longest-consecutive-sequence'],
      },
      {
        title: 'Pointers and windows',
        goal: 'Replace nested loops with positions that only move forward.',
        problems: ['two-sum-ii', '3sum', 'container-with-most-water', 'longest-substring-without-repeating-characters'],
      },
      {
        title: 'Beyond plain binary search',
        goal: 'Search data that is only partly sorted, and search for the answer itself.',
        problems: ['search-in-rotated-sorted-array', 'koko-eating-bananas'],
      },
      {
        title: 'Trees and graphs',
        goal: 'Explore level by level and depth first, and detect cycles.',
        problems: ['binary-tree-level-order-traversal', 'validate-binary-search-tree', 'number-of-islands', 'course-schedule'],
      },
      {
        title: 'Backtracking',
        goal: 'Generate every valid result by choosing, exploring and undoing.',
        problems: ['subsets', 'combination-sum', 'generate-parentheses'],
      },
      {
        title: 'Greedy and dynamic programming',
        goal: 'Learn when a local choice is enough, and when you need a table.',
        problems: ['maximum-subarray', 'jump-game', 'coin-change', 'longest-increasing-subsequence'],
      },
    ],
  },
  {
    slug: 'interview-essentials',
    title: 'Interview essentials',
    level: 'Intermediate',
    summary: 'Fifteen problems that cover the most ground when an interview is coming up soon.',
    stages: [
      {
        title: 'Warm up',
        goal: 'Aim to explain each solution out loud, including its time and memory use.',
        problems: ['two-sum', 'best-time-to-buy-and-sell-stock', 'valid-parentheses', 'reverse-linked-list', 'binary-search'],
      },
      {
        title: 'The usual suspects',
        goal: 'Describe your approach before you start typing, as you would in an interview.',
        problems: ['group-anagrams', 'longest-substring-without-repeating-characters', '3sum', 'merge-intervals', 'number-of-islands'],
      },
      {
        title: 'Think it through',
        goal: 'Start with a simple solution, find what makes it slow, then improve it.',
        problems: ['validate-binary-search-tree', 'course-schedule', 'coin-change', 'daily-temperatures', 'trapping-rain-water'],
      },
    ],
  },
  {
    slug: 'hard-problems',
    title: 'Reaching hard problems',
    level: 'Advanced',
    summary: 'Every hard problem in the library, each prepared by an easier one that uses the same idea.',
    stages: [
      {
        title: 'Windows with conditions',
        goal: 'Go from a window with one simple rule to one that tracks several counts.',
        problems: ['longest-substring-without-repeating-characters', 'minimum-window-substring'],
      },
      {
        title: 'Walls and water',
        goal: 'Use what the shorter side guarantees to decide which pointer moves.',
        problems: ['container-with-most-water', 'trapping-rain-water'],
      },
      {
        title: 'Monotonic stacks',
        goal: 'Keep only the items that are still waiting for an answer.',
        problems: ['daily-temperatures', 'largest-rectangle-in-histogram'],
      },
      {
        title: 'Two-dimensional tables',
        goal: 'Extend dynamic programming from one sequence to two.',
        problems: ['longest-increasing-subsequence', 'edit-distance'],
      },
    ],
  },
]
