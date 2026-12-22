import type { Language, Param, ValueType } from '../../shared/types.ts'

export interface Signature {
  fn: string
  params: Param[]
  returns: ValueType
}

const PY: Record<ValueType, string> = {
  int: 'int',
  bool: 'bool',
  string: 'str',
  'int[]': 'List[int]',
  'int[][]': 'List[List[int]]',
  'string[]': 'List[str]',
  'string[][]': 'List[List[str]]',
  ListNode: 'Optional[ListNode]',
  TreeNode: 'Optional[TreeNode]',
}
export const JAVA_PARAM: Record<ValueType, string> = {
  int: 'int',
  bool: 'boolean',
  string: 'String',
  'int[]': 'int[]',
  'int[][]': 'int[][]',
  'string[]': 'String[]',
  'string[][]': 'String[][]',
  ListNode: 'ListNode',
  TreeNode: 'TreeNode',
}
const JAVA_RETURN: Record<ValueType, string> = {
  ...JAVA_PARAM,
  'int[][]': 'List<List<Integer>>',
  'string[]': 'List<String>',
  'string[][]': 'List<List<String>>',
}
export const CPP: Record<ValueType, string> = {
  int: 'int',
  bool: 'bool',
  string: 'string',
  'int[]': 'vector<int>',
  'int[][]': 'vector<vector<int>>',
  'string[]': 'vector<string>',
  'string[][]': 'vector<vector<string>>',
  ListNode: 'ListNode*',
  TreeNode: 'TreeNode*',
}
const JSDOC: Record<ValueType, string> = {
  int: 'number',
  bool: 'boolean',
  string: 'string',
  'int[]': 'number[]',
  'int[][]': 'number[][]',
  'string[]': 'string[]',
  'string[][]': 'string[][]',
  ListNode: 'ListNode | null',
  TreeNode: 'TreeNode | null',
}

const NODE_DOCS: Record<'ListNode' | 'TreeNode', Record<Language, string[]>> = {
  ListNode: {
    python: ['class ListNode:', '    def __init__(self, val=0, next=None)'],
    java: ['class ListNode { int val; ListNode next; ListNode(int val) }'],
    cpp: ['struct ListNode { int val; ListNode* next; ListNode(int x); };'],
    javascript: ['class ListNode { val; next; constructor(val, next) }'],
  },
  TreeNode: {
    python: ['class TreeNode:', '    def __init__(self, val=0, left=None, right=None)'],
    java: ['class TreeNode { int val; TreeNode left, right; TreeNode(int val) }'],
    cpp: ['struct TreeNode { int val; TreeNode *left, *right; TreeNode(int x); };'],
    javascript: ['class TreeNode { val; left; right; constructor(val, left, right) }'],
  },
}

function nodeComment(s: Signature, language: Language): string {
  const used = (['ListNode', 'TreeNode'] as const).filter(
    (t) => s.returns === t || s.params.some((p) => p.type === t),
  )
  if (!used.length) return ''
  const prefix = language === 'python' ? '# ' : '// '
  const lines = ['Provided for you:', ...used.flatMap((t) => NODE_DOCS[t][language])]
  return lines.map((l) => prefix + l).join('\n') + '\n'
}

function javaDefault(type: ValueType): string {
  if (type === 'int') return '0'
  if (type === 'bool') return 'false'
  if (type === 'string') return '""'
  if (type === 'int[]') return 'new int[0]'
  return type.endsWith('[]') ? 'new ArrayList<>()' : 'null'
}

function cppDefault(type: ValueType): string {
  if (type === 'int') return '0'
  if (type === 'bool') return 'false'
  if (type === 'string') return '""'
  return type.endsWith('[]') ? '{}' : 'nullptr'
}

export function starterCode(s: Signature): Record<Language, string> {
  const py = s.params.map((p) => `, ${p.name}: ${PY[p.type]}`).join('')
  const java = s.params.map((p) => `${JAVA_PARAM[p.type]} ${p.name}`).join(', ')
  const cpp = s.params
    .map((p) => (CPP[p.type].startsWith('vector') ? `${CPP[p.type]}& ${p.name}` : `${CPP[p.type]} ${p.name}`))
    .join(', ')
  return {
    python: `${nodeComment(s, 'python')}class Solution:
    def ${s.fn}(self${py}) -> ${PY[s.returns]}:
        # Write your solution here
        pass
`,
    java: `${nodeComment(s, 'java')}class Solution {
    public ${JAVA_RETURN[s.returns]} ${s.fn}(${java}) {
        // Write your solution here
        return ${javaDefault(s.returns)};
    }
}
`,
    cpp: `${nodeComment(s, 'cpp')}class Solution {
public:
    ${CPP[s.returns]} ${s.fn}(${cpp}) {
        // Write your solution here
        return ${cppDefault(s.returns)};
    }
};
`,
    javascript: `${nodeComment(s, 'javascript')}/**
${s.params.map((p) => ` * @param {${JSDOC[p.type]}} ${p.name}`).join('\n')}
 * @return {${JSDOC[s.returns]}}
 */
function ${s.fn}(${s.params.map((p) => p.name).join(', ')}) {
  // Write your solution here
}
`,
  }
}
