import { INTRODUCTION_LESSONS } from './level0-introduction.ts'
import { FOUNDATIONS_LESSONS } from './level0-foundations.ts'
import { FOUNDATION_EXTENSIONS } from './level0-extensions.ts'
import { scriptsToFunctions } from './level0-bridge.ts'
import { COLLECTION_LESSONS } from './level0-collections.ts'
import { ALGORITHM_LESSONS, BIG_O_LESSONS, DATA_STRUCTURE_LESSONS } from './level1-algorithms.ts'
import { ARRAY_LESSONS, HASH_TABLE_LESSONS, STRING_LESSONS } from './level1-structures.ts'
import type { LessonDefinition, LevelDefinition, ModuleDefinition } from './types.ts'

const planned = (slug: string, title: string, summary: string, topics: string[]): ModuleDefinition => ({ slug, title, summary, topics, lessons: [] })

/**
 * The whole course, in the order it is meant to be taken. Modules with no lessons are
 * shown as planned, never as if their topics had been taught.
 */
export const CURRICULUM: LevelDefinition[] = [
  {
    number: 0,
    title: 'Programming Foundations',
    summary: 'Everything you need before data structures and algorithms, starting from zero.',
    modules: [
      {
        slug: 'introduction-to-programming',
        title: 'Introduction to Programming',
        summary: 'What programs and algorithms are, how Python runs your code, and your first programs.',
        topics: ['What programming is', 'How computers execute instructions', 'Algorithms', 'Programming languages', 'Syntax', 'Statements and expressions', 'Variables', 'Input and output'],
        lessons: INTRODUCTION_LESSONS,
      },
      { slug: 'variables-and-data-types', title: 'Variables and Data Types', summary: 'The kinds of values programs work with, and how to convert between them.', topics: ['Integers', 'Floating-point numbers', 'Strings', 'Booleans', 'Type conversion', 'Constants', 'Basic operations'], lessons: [FOUNDATIONS_LESSONS[0]!, ...FOUNDATION_EXTENSIONS.variablesAndTypes] },
      { slug: 'conditional-statements', title: 'Conditional Statements', summary: 'Making decisions in code.', topics: ['if, else and elif', 'Comparison operators', 'Logical operators', 'Nested conditionals'], lessons: [FOUNDATIONS_LESSONS[1]!, ...FOUNDATION_EXTENSIONS.conditionals] },
      { slug: 'loops', title: 'Loops', summary: 'Repeating work without repeating code.', topics: ['for loops', 'while loops', 'Nested loops', 'Loop conditions'], lessons: [FOUNDATIONS_LESSONS[2]!, ...FOUNDATION_EXTENSIONS.loops] },
      { slug: 'functions', title: 'Functions', summary: 'Packaging code so it can be reused.', topics: ['Parameters and arguments', 'Return values', 'Scope', 'Function composition', 'A first look at recursion'], lessons: [FOUNDATIONS_LESSONS[3]!, ...FOUNDATION_EXTENSIONS.functions] },
      { slug: 'lists-dictionaries-and-sets', title: 'Lists, Dictionaries and Sets', summary: 'Working with many values at once, the starting point of almost every problem.', topics: ['Lists', 'Looping through items', 'break and continue', 'Building results', 'Dictionaries', 'Counting', 'Sets'], lessons: COLLECTION_LESSONS },
      { slug: 'basic-problem-solving', title: 'Basic Problem Solving', summary: 'A method for working through problems you haven’t seen before.', topics: ['Breaking problems down', 'Understanding requirements', 'Pseudocode', 'Tracing code', 'Debugging', 'Testing', 'Moving to the problem editor'], lessons: [FOUNDATIONS_LESSONS[4]!, ...FOUNDATION_EXTENSIONS.problemSolving, scriptsToFunctions] },
    ],
  },
  {
    number: 1,
    title: 'Introduction to Data Structures and Algorithms',
    summary: 'How to measure an algorithm, and the first structures for storing data.',
    modules: [
      { slug: 'what-are-data-structures', title: 'What Are Data Structures?', summary: 'Why the way data is organised matters.', topics: ['Storing and organising information', 'Choosing a structure', 'Abstract data types'], lessons: DATA_STRUCTURE_LESSONS },
      { slug: 'introduction-to-algorithms', title: 'Introduction to Algorithms', summary: 'Judging algorithms by the work they do.', topics: ['Efficiency', 'Time and space complexity', 'Best, average and worst cases'], lessons: ALGORITHM_LESSONS },
      { slug: 'big-o-notation', title: 'Big O Notation', summary: 'Describing how running time grows with input size.', topics: ['O(1), O(log n), O(n) and O(n²)', 'Analysing loops', 'Simplifying expressions', 'Space complexity'], lessons: BIG_O_LESSONS },
      { slug: 'arrays', title: 'Arrays', summary: 'The most fundamental data structure.', topics: ['Indexing', 'Traversal', 'Insertion and removal', 'Searching', 'Static and dynamic arrays'], lessons: ARRAY_LESSONS },
      { slug: 'strings', title: 'Strings', summary: 'Working with text one character at a time.', topics: ['Indexing and traversal', 'Reversing', 'Palindromes', 'Character frequency'], lessons: STRING_LESSONS },
      { slug: 'hash-tables', title: 'Hash Tables and Hash Maps', summary: 'Constant-time lookup by key.', topics: ['Hash functions', 'Collisions', 'Dictionaries and sets', 'Frequency counting'], lessons: HASH_TABLE_LESSONS },
    ],
  },
  {
    number: 2,
    title: 'Essential Problem-Solving Patterns',
    summary: 'The patterns behind most interview questions.',
    modules: [
      planned('two-pointers', 'Two Pointers', 'Two positions that move through the data together.', ['Opposite-direction pointers', 'Same-direction pointers', 'When to use them']),
      planned('sliding-window', 'Sliding Window', 'A range that grows and shrinks as you scan.', ['Fixed-size windows', 'Variable-size windows', 'Maintaining window state']),
      planned('prefix-sums', 'Prefix Sums', 'Answering range questions in constant time.', ['Cumulative sums', 'Range queries', 'Prefix sums with hash maps']),
      planned('binary-search', 'Binary Search', 'Halving the search space at every step.', ['Search boundaries', 'Pointer updates', 'Binary search on the answer']),
      planned('sorting-algorithms', 'Sorting Algorithms', 'Seven sorting algorithms and when to use each.', ['Bubble, selection and insertion sort', 'Merge sort and quick sort', 'Heap sort and counting sort', 'Stability']),
    ],
  },
  {
    number: 3,
    title: 'Core Data Structures',
    summary: 'Linked structures, stacks, queues, trees and heaps.',
    modules: [
      planned('linked-lists', 'Linked Lists', 'Chains of nodes connected by references.', ['Singly and doubly linked lists', 'Insertion and deletion', 'Reversal', 'Fast and slow pointers']),
      planned('stacks', 'Stacks', 'Last in, first out.', ['Push and pop', 'Implementations', 'Applications']),
      planned('queues', 'Queues', 'First in, first out.', ['Enqueue and dequeue', 'Circular queues', 'Deques', 'Priority queues']),
      planned('trees', 'Trees', 'Hierarchies of nodes.', ['Terminology', 'Binary trees', 'Height and depth', 'Preorder, inorder, postorder and level order']),
      planned('binary-search-trees', 'Binary Search Trees', 'Trees that keep their values ordered.', ['Search, insertion and deletion', 'Minimum and maximum', 'Validation']),
      planned('heaps', 'Heaps and Priority Queues', 'Always knowing the smallest or largest item.', ['Min and max heaps', 'Insertion and removal', 'Heapify', 'Heap sort']),
    ],
  },
  {
    number: 4,
    title: 'Intermediate Algorithms',
    summary: 'Recursion, search through possibilities, and graphs.',
    modules: [
      planned('recursion', 'Recursion', 'Functions that call themselves.', ['Base and recursive cases', 'The call stack', 'Tracing', 'Recursion and iteration']),
      planned('backtracking', 'Backtracking', 'Exploring choices and undoing them.', ['Decision trees', 'Choosing and undoing', 'Pruning']),
      planned('greedy-algorithms', 'Greedy Algorithms', 'When the best choice now is the best choice overall.', ['Local and global optima', 'Greedy choice property', 'Interval scheduling']),
      planned('divide-and-conquer', 'Divide and Conquer', 'Splitting problems into independent parts.', ['Subproblems', 'Combining results', 'Recurrence relations']),
      planned('graph-fundamentals', 'Graph Fundamentals', 'Vertices, edges and how to store them.', ['Directed and undirected graphs', 'Weighted graphs', 'Adjacency matrices and lists']),
      planned('graph-traversal', 'Graph Traversal', 'Visiting every reachable vertex.', ['Breadth-first search', 'Depth-first search', 'Connected components', 'Cycle detection']),
    ],
  },
  {
    number: 5,
    title: 'Advanced Data Structures and Algorithms',
    summary: 'Dynamic programming, advanced graphs and trees, and optimisation.',
    modules: [
      planned('dynamic-programming', 'Dynamic Programming', 'Solving each subproblem once.', ['Overlapping subproblems', 'Memoisation and tabulation', 'State transitions', 'Recognising DP problems']),
      planned('advanced-graphs', 'Advanced Graph Algorithms', 'Shortest paths, spanning trees and more.', ['Topological sort', 'Dijkstra and Bellman-Ford', 'Floyd-Warshall', 'Union-find', 'Kruskal and Prim']),
      planned('advanced-trees', 'Advanced Trees', 'Balanced and specialised trees.', ['AVL and red-black trees', 'Tries', 'Segment and Fenwick trees', 'Lowest common ancestor']),
      planned('advanced-techniques', 'Advanced Algorithmic Techniques', 'Tools for harder problems.', ['Monotonic stacks and queues', 'Bit manipulation', 'Meet in the middle', 'Sweep line', 'Coordinate compression']),
      planned('complexity-and-optimization', 'Complexity and Optimization', 'Deeper analysis of algorithms.', ['Amortised analysis', 'Recurrences and the master theorem', 'Time and memory trade-offs']),
    ],
  },
]

export interface PlacedLesson {
  lesson: LessonDefinition
  level: LevelDefinition
  module: ModuleDefinition
  /** Position in the whole course, from 0. */
  index: number
}

/** Every written lesson in course order. */
export const LESSONS: PlacedLesson[] = CURRICULUM.flatMap((level) => level.modules.flatMap((module) => module.lessons.map((lesson) => ({ lesson, level, module })))).map(
  (placed, index) => ({ ...placed, index }),
)
