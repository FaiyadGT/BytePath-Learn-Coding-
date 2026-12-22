import type { Param, ValueType } from '../../shared/types.ts'

/**
 * Test inputs travel to the sandbox as whitespace separated tokens so that the
 * Java and C++ drivers don't need a JSON parser:
 *   int      -> 42            string -> x<hex bytes>      bool -> 0 | 1
 *   T[]      -> <length> then each element
 *   ListNode -> same as int[]
 *   TreeNode -> level order length, then values with "n" for null
 */
function encodeValue(type: ValueType, value: unknown, out: string[]): void {
  switch (type) {
    case 'int':
      out.push(String(value))
      return
    case 'bool':
      out.push(value ? '1' : '0')
      return
    case 'string':
      out.push('x' + Buffer.from(value as string, 'utf8').toString('hex'))
      return
    case 'TreeNode': {
      const nodes = value as (number | null)[]
      out.push(String(nodes.length))
      for (const node of nodes) out.push(node === null ? 'n' : String(node))
      return
    }
    case 'ListNode':
      return encodeValue('int[]', value, out)
    default: {
      const items = value as unknown[]
      const inner = type.slice(0, -2) as ValueType
      out.push(String(items.length))
      for (const item of items) encodeValue(inner, item, out)
    }
  }
}

export function encodeCases(params: Param[], inputs: unknown[][]): string {
  const out: string[] = [String(inputs.length)]
  for (const args of inputs) params.forEach((p, i) => encodeValue(p.type, args[i], out))
  return out.join(' ') + '\n'
}
