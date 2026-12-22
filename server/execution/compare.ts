/**
 * exact            - order matters
 * unordered        - top-level order is free (e.g. "return the pairs in any order")
 * unordered-nested - order is free at both levels
 */
export type Comparator = 'exact' | 'unordered' | 'unordered-nested'

const key = (v: unknown) => JSON.stringify(v)

function sortByKey(items: unknown[]): unknown[] {
  return [...items].sort((a, b) => {
    const x = key(a)
    const y = key(b)
    return x < y ? -1 : x > y ? 1 : 0
  })
}

function normalise(value: unknown, comparator: Comparator): unknown {
  if (comparator === 'exact' || !Array.isArray(value)) return value
  if (comparator === 'unordered') return sortByKey(value)
  return sortByKey(value.map((v) => (Array.isArray(v) ? sortByKey(v) : v)))
}

export function matches(actual: unknown, expected: unknown, comparator: Comparator): boolean {
  return key(normalise(actual, comparator)) === key(normalise(expected, comparator))
}
