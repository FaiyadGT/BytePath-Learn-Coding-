/**
 * Runs real code through the configured sandbox. Needs Docker or Judge0, so it is
 * separate from the default suite: `npm run test:sandbox`.
 */
import { describe, expect, it } from 'vitest'
import type { Language, Verdict } from '../shared/types.ts'
import { createExecutor } from '../server/execution/index.ts'
import { judge } from '../server/execution/judge.ts'
import { casesOf, PROBLEMS, signatureOf } from '../server/problems/index.ts'

const executor = createExecutor()

function run(slug: string, language: Language, code: string, timeLimitSec = 5) {
  const p = PROBLEMS.find((x) => x.slug === slug)!
  return judge(
    executor,
    { signature: signatureOf(p), comparator: p.comparator ?? 'exact', timeLimitSec },
    casesOf(p),
    language,
    code,
  )
}

const accepted: [string, Language, string][] = [
  // Together these exercise every value type, in and out, in the compiled languages and JS.
  ['invert-binary-tree', 'java', 'class Solution { public TreeNode invertTree(TreeNode r) { if (r == null) return null; TreeNode l = invertTree(r.left); r.left = invertTree(r.right); r.right = l; return r; } }'],
  ['invert-binary-tree', 'cpp', 'class Solution { public: TreeNode* invertTree(TreeNode* r) { if (!r) return r; swap(r->left, r->right); invertTree(r->left); invertTree(r->right); return r; } };'],
  ['invert-binary-tree', 'javascript', 'const invertTree = (r) => r && new TreeNode(r.val, invertTree(r.right), invertTree(r.left))'],
  ['reverse-linked-list', 'java', 'class Solution { public ListNode reverseList(ListNode h) { ListNode p = null; while (h != null) { ListNode n = h.next; h.next = p; p = h; h = n; } return p; } }'],
  ['reverse-linked-list', 'cpp', 'class Solution { public: ListNode* reverseList(ListNode* h) { ListNode* p = nullptr; while (h) { auto n = h->next; h->next = p; p = h; h = n; } return p; } };'],
  ['reverse-linked-list', 'javascript', 'function reverseList(h) { let p = null; while (h) [h.next, p, h] = [p, h, h.next]; return p }'],
  ['group-anagrams', 'java', 'class Solution { public List<List<String>> groupAnagrams(String[] s) { Map<String, List<String>> m = new HashMap<>(); for (String x : s) { char[] c = x.toCharArray(); Arrays.sort(c); m.computeIfAbsent(new String(c), k -> new ArrayList<>()).add(x); } return new ArrayList<>(m.values()); } }'],
  ['group-anagrams', 'cpp', 'class Solution { public: vector<vector<string>> groupAnagrams(vector<string>& s) { map<string, vector<string>> m; for (auto& x : s) { auto k = x; sort(k.begin(), k.end()); m[k].push_back(x); } vector<vector<string>> r; for (auto& [k, v] : m) r.push_back(v); return r; } };'],
  ['group-anagrams', 'javascript', 'var groupAnagrams = function (s) { const m = {}; for (const x of s) (m["_" + [...x].sort().join("")] ??= []).push(x); return Object.values(m) }'],
  // Returning int[][] instead of the starter's List<List<Integer>> must work too.
  ['merge-intervals', 'java', 'class Solution { public int[][] merge(int[][] a) { Arrays.sort(a, (x, y) -> x[0] - y[0]); LinkedList<int[]> r = new LinkedList<>(); for (int[] x : a) { if (!r.isEmpty() && x[0] <= r.getLast()[1]) r.getLast()[1] = Math.max(r.getLast()[1], x[1]); else r.add(x); } return r.toArray(new int[0][]); } }'],
  ['merge-intervals', 'cpp', 'class Solution { public: vector<vector<int>> merge(vector<vector<int>>& a) { sort(a.begin(), a.end()); vector<vector<int>> r; for (auto& x : a) if (!r.empty() && x[0] <= r.back()[1]) r.back()[1] = max(r.back()[1], x[1]); else r.push_back(x); return r; } };'],
  ['longest-substring-without-repeating-characters', 'java', 'class Solution { public int lengthOfLongestSubstring(String s) { int[] last = new int[128]; int l = 0, b = 0; for (int i = 0; i < s.length(); i++) { l = Math.max(l, last[s.charAt(i)]); last[s.charAt(i)] = i + 1; b = Math.max(b, i - l + 1); } return b; } }'],
  ['valid-parentheses', 'cpp', 'class Solution { public: bool isValid(string s) { string t; for (char c : s) { if (c == \'(\') t += \')\'; else if (c == \'[\') t += \']\'; else if (c == \'{\') t += \'}\'; else if (t.empty() || t.back() != c) return false; else t.pop_back(); } return t.empty(); } };'],
]

describe.concurrent('correct solutions', () => {
  it.each(accepted)('%s in %s', async (slug, language, code) => {
    const r = await run(slug, language, code)
    expect(r.errorMessage).toBeNull()
    expect(r.verdict).toBe('Accepted')
    expect(r.runtimeMs).toBeGreaterThanOrEqual(0)
    expect(r.memoryKb).toBeGreaterThan(0)
  })
})

const failing: [string, Language, string, Verdict, RegExp | null][] = [
  ['syntax error', 'python', 'class Solution:\n    def climbStairs(self, n)\n        return 1', 'Compilation Error', /Line 2/],
  ['type error', 'java', 'class Solution {\n  public int climbStairs(int n) {\n    return "x";\n  }\n}', 'Compilation Error', /Solution\.java:3/],
  ['undeclared name', 'cpp', 'class Solution {\npublic:\n  int climbStairs(int n) { return x; }\n};', 'Compilation Error', /solution\.cpp:3/],
  ['syntax error', 'javascript', 'function climbStairs(n) {\n  return (\n}', 'Compilation Error', /solution\.js:3/],
  ['exception', 'python', 'class Solution:\n    def climbStairs(self, n):\n        return [][n]', 'Runtime Error', /Line 3, in climbStairs[\s\S]*IndexError/],
  ['exception', 'java', 'class Solution {\n  public int climbStairs(int n) {\n    return new int[1][5].length / 0;\n  }\n}', 'Runtime Error', /ArithmeticException[\s\S]*Solution\.java:3/],
  ['exception', 'javascript', 'function climbStairs(n) {\n  return null.x\n}', 'Runtime Error', /solution\.js:2[\s\S]*TypeError/],
  ['crash', 'cpp', 'class Solution { public: int climbStairs(int n) { abort(); } };', 'Runtime Error', null],
  ['early exit', 'python', 'class Solution:\n    def climbStairs(self, n):\n        sys.exit(0)', 'Runtime Error', null],
  ['memory hog', 'python', 'class Solution:\n    def climbStairs(self, n):\n        return len([7] * 10**9)', 'Runtime Error', null],
  ['infinite loop', 'python', 'class Solution:\n    def climbStairs(self, n):\n        while True: pass', 'Time Limit Exceeded', null],
  ['infinite loop', 'cpp', 'class Solution { public: int climbStairs(int n) { volatile int x = 0; while (true) x = x + 1; } };', 'Time Limit Exceeded', null],
  ['wrong result', 'javascript', 'const climbStairs = (n) => n', 'Wrong Answer', null],
  ['no return value', 'javascript', 'function climbStairs(n) {}', 'Wrong Answer', null],
]

describe.concurrent('failing solutions', () => {
  it.each(failing)('%s in %s', async (_name, language, code, verdict, message) => {
    const r = await run('climbing-stairs', language, code, 2)
    expect(r.verdict, r.errorMessage ?? '').toBe(verdict)
    if (message) expect(r.errorMessage).toMatch(message)
    if (r.errorMessage) expect(r.errorMessage).not.toMatch(/_bp_|driver\.cpp|bp::|@@/)
  })

  it('reports the case that failed and keeps printed output', async () => {
    const r = await run('climbing-stairs', 'python', 'class Solution:\n    def climbStairs(self, n):\n        print("n is", n)\n        return n if n < 4 else 0')
    expect(r.verdict).toBe('Wrong Answer')
    expect(r.cases.slice(0, 4).map((c) => c.status)).toEqual(['passed', 'passed', 'passed', 'failed'])
    expect(r.cases[3]).toMatchObject({ actual: '0', expected: '5', stdout: 'n is 4' })
  })

  it('cannot reach the network', async () => {
    const r = await run('climbing-stairs', 'python', 'import urllib.request\nclass Solution:\n    def climbStairs(self, n):\n        return urllib.request.urlopen("http://1.1.1.1", timeout=2).status')
    expect(r.verdict).toBe('Runtime Error')
  })
})
