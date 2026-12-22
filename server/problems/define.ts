import type { Difficulty, Editorial, ValueType } from '../../shared/types.ts'
import type { Comparator } from '../execution/compare.ts'

export interface ProblemDefinition {
  slug: string
  title: string
  difficulty: Difficulty
  /** Topic slugs, most relevant first. */
  topics: TopicSlug[]
  fn: string
  params: [name: string, type: ValueType][]
  returns: ValueType
  comparator?: Comparator
  /** Seconds for the whole batch of cases. */
  timeLimitSec?: number
  /** Paragraphs separated by blank lines; `code` and **bold** are supported. */
  description: string
  inputFormat: string
  outputFormat: string
  constraints: string[]
  /** Shown to the user and used by "Run". `output` is checked against `solve`. */
  examples: { args: unknown[]; output: unknown; note?: string }[]
  hints: string[]
  /** `code` is a Python solution, independent from `solve`. */
  editorial: Editorial
  /** Hidden inputs; their expected outputs come from `solve`. */
  hidden: unknown[][]
  // Arguments mirror `params`: lists as arrays, trees in level order with nulls.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  solve: (...args: any[]) => unknown
}

export const TOPICS = {
  arrays: 'Arrays',
  strings: 'Strings',
  'hash-tables': 'Hash Tables',
  'two-pointers': 'Two Pointers',
  'sliding-window': 'Sliding Window',
  'binary-search': 'Binary Search',
  'linked-lists': 'Linked Lists',
  'stacks-queues': 'Stacks and Queues',
  trees: 'Trees',
  'binary-trees': 'Binary Trees',
  graphs: 'Graphs',
  'dynamic-programming': 'Dynamic Programming',
  backtracking: 'Backtracking',
  greedy: 'Greedy Algorithms',
  sorting: 'Sorting',
  recursion: 'Recursion',
  math: 'Math',
} as const
export type TopicSlug = keyof typeof TOPICS

/* ---- deterministic input generators, so test data is identical on every boot ---- */

function random(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function ints(seed: number, length: number, min: number, max: number): number[] {
  const next = random(seed)
  return Array.from({ length }, () => min + Math.floor(next() * (max - min + 1)))
}

export const range = (length: number, f: (i: number) => number = (i) => i) => Array.from({ length }, (_, i) => f(i))

export function shuffle<T>(seed: number, items: T[]): T[] {
  const next = random(seed)
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

export const text = (seed: number, length: number, alphabet: string) =>
  ints(seed, length, 0, alphabet.length - 1)
    .map((i) => alphabet[i])
    .join('')

export const ascending = (a: number, b: number) => a - b

/* ---- tree helpers for reference solutions ---- */

export interface Node {
  val: number
  left: Node | null
  right: Node | null
}

export function toTree(values: (number | null)[]): Node | null {
  if (values[0] === undefined || values[0] === null) return null
  const root: Node = { val: values[0], left: null, right: null }
  const queue = [root]
  for (let i = 1, head = 0; i < values.length; head++) {
    for (const side of ['left', 'right'] as const) {
      const v = values[i++]
      if (v !== undefined && v !== null) {
        const child: Node = { val: v, left: null, right: null }
        queue[head]![side] = child
        queue.push(child)
      }
    }
  }
  return root
}

export function fromTree(root: Node | null): (number | null)[] {
  const out: (number | null)[] = []
  const queue: (Node | null)[] = [root]
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head]!
    out.push(node ? node.val : null)
    if (node) queue.push(node.left, node.right)
  }
  while (out.length && out[out.length - 1] === null) out.pop()
  return out
}
