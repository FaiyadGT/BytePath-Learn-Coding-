import type { Language } from '../../shared/types.ts'
import { CPP, JAVA_PARAM, type Signature } from './starter.ts'

/**
 * Wraps a user's solution in a program that reads encoded cases from stdin,
 * calls the solution, and prints one line per case:
 *   <marker> <microseconds> <result as JSON>
 * The marker is random per run so ordinary prints can't be mistaken for results.
 */
export interface Program {
  source: string
  /** Lines preceding the user's code, used to correct line numbers in errors. */
  lineOffset: number
}

type Builder = (code: string, sig: Signature, marker: string) => Program

export function buildProgram(language: Language, code: string, sig: Signature, marker: string): Program {
  return BUILDERS[language](code, sig, marker)
}

/* ------------------------------------------------------------------ Python */

const PY_PRELUDE = `from typing import *
import bisect, collections, functools, heapq, itertools, math, random, re, string, sys
from bisect import bisect_left, bisect_right, insort
from collections import Counter, OrderedDict, defaultdict, deque
from functools import cache, cmp_to_key, lru_cache, reduce
from heapq import heapify, heappop, heappush, heappushpop, nlargest, nsmallest
from itertools import accumulate, combinations, permutations, product
from math import ceil, floor, gcd, inf, sqrt
class ListNode:
    def __init__(self, val=0, next=None): self.val = val; self.next = next
class TreeNode:
    def __init__(self, val=0, left=None, right=None): self.val = val; self.left = left; self.right = right
sys.setrecursionlimit(20000)
`

const python: Builder = (code, sig, marker) => {
  const reads = sig.params.map((p) => `_read("${p.type}")`).join(', ')
  const epilogue = `

def _bp_main(ListNode=ListNode, TreeNode=TreeNode):
    import sys, json, time
    from collections import deque
    tok = iter(sys.stdin.read().split())
    made = []  # every node, so long chains can be taken apart afterwards
    def _read(t):
        if t == "int": return int(next(tok))
        if t == "bool": return next(tok) == "1"
        if t == "string": return bytes.fromhex(next(tok)[1:]).decode()
        if t == "ListNode":
            head = tail = ListNode()
            for _ in range(int(next(tok))):
                tail.next = ListNode(int(next(tok))); tail = tail.next; made.append(tail)
            return head.next
        if t == "TreeNode":
            raw = [next(tok) for _ in range(int(next(tok)))]
            vals = [None if v == "n" else TreeNode(int(v)) for v in raw]
            made.extend(v for v in vals if v is not None)
            if not vals: return None
            i = 1; q = deque([vals[0]])
            while q and i < len(vals):
                node = q.popleft()
                for side in ("left", "right"):
                    if i < len(vals):
                        if vals[i] is not None:
                            setattr(node, side, vals[i]); q.append(vals[i])
                        i += 1
            return vals[0]
        return [_read(t[:-2]) for _ in range(int(next(tok)))]
    def out(v):
        if isinstance(v, ListNode):
            r = []
            while v is not None and len(r) < 100001: r.append(v.val); made.append(v); v = v.next
            return r
        if isinstance(v, TreeNode):
            r = []; q = deque([v])
            while q and len(r) < 200001:
                n = q.popleft()
                if n is None: r.append(None)
                else: r.append(n.val); made.append(n); q.append(n.left); q.append(n.right)
            while r and r[-1] is None: r.pop()
            return r
        return v
    def other(o):
        return list(o) if hasattr(o, "__iter__") else repr(o)
    # Lessons teach plain functions before classes, so either form is accepted.
    space = globals()
    if "Solution" in space: solve = lambda *args: Solution().${sig.fn}(*args)
    elif "${sig.fn}" in space: solve = space["${sig.fn}"]
    else: raise NameError("name '${sig.fn}' is not defined")
    for _ in range(int(next(tok))):
        args = [${reads}]
        start = time.perf_counter_ns()
        result = solve(*args)
        took = (time.perf_counter_ns() - start) // 1000
        text = json.dumps(out(result), separators=(",", ":"), default=other)
        sys.stdout.write("\\n${marker} %d %s\\n" % (took, text)); sys.stdout.flush()
        # Freeing a long chain from its head nests one call per node, which a browser's stack can't hold.
        for node in made:
            if isinstance(node, ListNode): node.next = None
            else: node.left = node.right = None
        made.clear()

_bp_main()
`
  return { source: PY_PRELUDE + code + epilogue, lineOffset: PY_PRELUDE.split('\n').length - 1 }
}

/* -------------------------------------------------------------- JavaScript */

const javascript: Builder = (code, sig, marker) => {
  const reads = sig.params.map((p) => `read('${p.type}')`).join(', ')
  // Function declarations are hoisted, so nothing needs to precede user code.
  const epilogue = `
;function ListNode(val, next) { this.val = val === undefined ? 0 : val; this.next = next === undefined ? null : next }
function TreeNode(val, left, right) { this.val = val === undefined ? 0 : val; this.left = left === undefined ? null : left; this.right = right === undefined ? null : right }
;(() => {
  const fs = require('fs');
  const tok = fs.readFileSync(0, 'utf8').split(/\\s+/); let at = 0;
  const read = (t) => {
    if (t === 'int') return Number(tok[at++]);
    if (t === 'bool') return tok[at++] === '1';
    if (t === 'string') return Buffer.from(tok[at++].slice(1), 'hex').toString();
    if (t === 'ListNode') {
      const head = new ListNode(); let tail = head;
      for (let n = Number(tok[at++]); n > 0; n--) { tail.next = new ListNode(Number(tok[at++])); tail = tail.next }
      return head.next;
    }
    if (t === 'TreeNode') {
      const vals = Array.from({ length: Number(tok[at++]) }, () => { const v = tok[at++]; return v === 'n' ? null : new TreeNode(Number(v)) });
      if (!vals.length) return null;
      const q = [vals[0]]; let i = 1;
      for (let h = 0; h < q.length && i < vals.length; h++)
        for (const side of ['left', 'right'])
          if (i < vals.length) { const c = vals[i++]; if (c) { q[h][side] = c; q.push(c) } }
      return vals[0];
    }
    return Array.from({ length: Number(tok[at++]) }, () => read(t.slice(0, -2)));
  };
  const out = (v) => {
    if (v === undefined) return null;
    if (v instanceof Set) return [...v];
    if (v instanceof ListNode) { const r = []; for (; v && r.length < 100001; v = v.next) r.push(v.val); return r }
    if (v instanceof TreeNode) {
      const r = [], q = [v];
      for (let h = 0; h < q.length && r.length < 200001; h++) { const n = q[h]; r.push(n ? n.val : null); if (n) q.push(n.left, n.right) }
      while (r.length && r[r.length - 1] === null) r.pop();
      return r;
    }
    return v;
  };
  for (let n = Number(tok[at++]); n > 0; n--) {
    const args = [${reads}];
    const start = process.hrtime.bigint();
    const result = ${sig.fn}(...args);
    const took = (process.hrtime.bigint() - start) / 1000n;
    process.stdout.write('\\n${marker} ' + took + ' ' + JSON.stringify(out(result)) + '\\n');
  }
})();
`
  return { source: code + epilogue, lineOffset: 0 }
}

/* -------------------------------------------------------------------- Java */

/** Shares a line with the user's first line, so reported line numbers match. */
export const JAVA_IMPORTS = 'import java.util.*; import java.util.function.*; import java.util.stream.*; '

const java: Builder = (code, sig, marker) => {
  const declare = sig.params
    .map((p, i) => `${JAVA_PARAM[p.type]} a${i} = read_${p.type.replaceAll('[]', 's')}();`)
    .join(' ')
  const args = sig.params.map((_, i) => `a${i}`).join(', ')
  const epilogue = `
class ListNode { int val; ListNode next; ListNode() {} ListNode(int val) { this.val = val; } ListNode(int val, ListNode next) { this.val = val; this.next = next; } }
class TreeNode { int val; TreeNode left, right; TreeNode() {} TreeNode(int val) { this.val = val; } TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; } }
public class Main {
  static java.util.StringTokenizer tok;
  static String next() { return tok.nextToken(); }
  static int read_int() { return Integer.parseInt(next()); }
  static boolean read_bool() { return next().equals("1"); }
  static String read_string() {
    String h = next(); byte[] b = new byte[(h.length() - 1) / 2];
    for (int i = 0; i < b.length; i++) b[i] = (byte) Integer.parseInt(h.substring(1 + 2 * i, 3 + 2 * i), 16);
    return new String(b, java.nio.charset.StandardCharsets.UTF_8);
  }
  static int[] read_ints() { int[] r = new int[read_int()]; for (int i = 0; i < r.length; i++) r[i] = read_int(); return r; }
  static int[][] read_intss() { int[][] r = new int[read_int()][]; for (int i = 0; i < r.length; i++) r[i] = read_ints(); return r; }
  static String[] read_strings() { String[] r = new String[read_int()]; for (int i = 0; i < r.length; i++) r[i] = read_string(); return r; }
  static String[][] read_stringss() { String[][] r = new String[read_int()][]; for (int i = 0; i < r.length; i++) r[i] = read_strings(); return r; }
  static ListNode read_ListNode() { ListNode head = new ListNode(), t = head; for (int v : read_ints()) { t.next = new ListNode(v); t = t.next; } return head.next; }
  static TreeNode read_TreeNode() {
    TreeNode[] v = new TreeNode[read_int()];
    for (int i = 0; i < v.length; i++) { String s = next(); v[i] = s.equals("n") ? null : new TreeNode(Integer.parseInt(s)); }
    if (v.length == 0) return null;
    java.util.ArrayDeque<TreeNode> q = new java.util.ArrayDeque<>(); q.add(v[0]); int i = 1;
    while (!q.isEmpty() && i < v.length) {
      TreeNode n = q.poll();
      if (v[i] != null) { n.left = v[i]; q.add(v[i]); } i++;
      if (i < v.length) { if (v[i] != null) { n.right = v[i]; q.add(v[i]); } i++; }
    }
    return v[0];
  }
  static void out(Object o, StringBuilder s) {
    if (o == null) s.append("null");
    else if (o instanceof String || o instanceof Character) {
      s.append('"');
      for (char c : o.toString().toCharArray()) {
        if (c == '"' || c == '\\\\') s.append('\\\\').append(c);
        else if (c < 32 || c > 126) s.append(String.format("\\\\u%04x", (int) c));
        else s.append(c);
      }
      s.append('"');
    }
    else if (o instanceof int[]) { s.append('['); int[] a = (int[]) o; for (int i = 0; i < a.length; i++) { if (i > 0) s.append(','); s.append(a[i]); } s.append(']'); }
    else if (o instanceof Object[]) out(java.util.Arrays.asList((Object[]) o), s);
    else if (o instanceof java.util.Collection) { s.append('['); boolean f = true; for (Object x : (java.util.Collection<?>) o) { if (!f) s.append(','); f = false; out(x, s); } s.append(']'); }
    else if (o instanceof ListNode) { s.append('['); int c = 0; for (ListNode n = (ListNode) o; n != null && c < 100001; n = n.next) { if (c++ > 0) s.append(','); s.append(n.val); } s.append(']'); }
    else if (o instanceof TreeNode) {
      java.util.List<Object> r = new java.util.ArrayList<>(); java.util.LinkedList<TreeNode> q = new java.util.LinkedList<>(); q.add((TreeNode) o);
      while (!q.isEmpty() && r.size() < 200001) { TreeNode n = q.poll(); if (n == null) r.add(null); else { r.add(n.val); q.add(n.left); q.add(n.right); } }
      while (!r.isEmpty() && r.get(r.size() - 1) == null) r.remove(r.size() - 1);
      out(r, s);
    }
    else s.append(o);
  }
  public static void main(String[] argv) throws Exception {
    tok = new java.util.StringTokenizer(new String(System.in.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8));
    for (int n = read_int(); n > 0; n--) {
      ${declare}
      long start = System.nanoTime();
      Object result = new Solution().${sig.fn}(${args});
      long took = (System.nanoTime() - start) / 1000;
      StringBuilder s = new StringBuilder("\\n${marker} ").append(took).append(' '); out(result, s); s.append('\\n');
      System.out.print(s); System.out.flush();
    }
  }
}
`
  return { source: JAVA_IMPORTS + code + epilogue, lineOffset: 0 }
}

/* --------------------------------------------------------------------- C++ */

const cpp: Builder = (code, sig, marker) => {
  const declare = sig.params.map((p, i) => `${CPP[p.type]} a${i}; bp::read(a${i});`).join(' ')
  const args = sig.params.map((_, i) => `a${i}`).join(', ')
  const source = `#include <bits/stdc++.h>
using namespace std;
struct ListNode { int val; ListNode* next; ListNode() : val(0), next(nullptr) {} ListNode(int x) : val(x), next(nullptr) {} ListNode(int x, ListNode* n) : val(x), next(n) {} };
struct TreeNode { int val; TreeNode *left, *right; TreeNode() : val(0), left(nullptr), right(nullptr) {} TreeNode(int x) : val(x), left(nullptr), right(nullptr) {} TreeNode(int x, TreeNode* l, TreeNode* r) : val(x), left(l), right(r) {} };
#line 1 "solution.cpp"
${code}
#line 1 "driver.cpp"
namespace bp {
  string next() { string s; cin >> s; return s; }
  void read(int& v) { v = stoi(next()); }
  void read(bool& v) { v = next() == "1"; }
  void read(string& v) { string h = next(); v.clear(); for (size_t i = 1; i + 1 < h.size(); i += 2) v += (char) stoi(h.substr(i, 2), nullptr, 16); }
  void read(ListNode*& v) { int n; read(n); ListNode head; ListNode* t = &head; while (n--) { int x; read(x); t->next = new ListNode(x); t = t->next; } v = head.next; }
  void read(TreeNode*& v) {
    int n; read(n); vector<TreeNode*> a(n);
    for (auto& x : a) { string s = next(); x = s == "n" ? nullptr : new TreeNode(stoi(s)); }
    v = n ? a[0] : nullptr; queue<TreeNode*> q; if (v) q.push(v);
    for (int i = 1; !q.empty() && i < n;) {
      TreeNode* p = q.front(); q.pop();
      if ((p->left = a[i++])) q.push(p->left);
      if (i < n && (p->right = a[i++])) q.push(p->right);
    }
  }
  template <class T> void read(vector<T>& v) { int n; read(n); v.resize(n); for (auto& x : v) read(x); }
  void out(ostream& o, bool v) { o << (v ? "true" : "false"); }
  void out(ostream& o, int v) { o << v; }
  void out(ostream& o, long long v) { o << v; }
  void out(ostream& o, const string& v) {
    o << '"';
    for (unsigned char c : v) { if (c == '"' || c == '\\\\') o << '\\\\' << c; else if (c < 32 || c > 126) { char b[8]; snprintf(b, 8, "\\\\u%04x", c); o << b; } else o << c; }
    o << '"';
  }
  void out(ostream& o, ListNode* v) { o << '['; for (int i = 0; v && i < 100001; v = v->next) o << (i++ ? "," : "") << v->val; o << ']'; }
  void out(ostream& o, TreeNode* v) {
    vector<string> r; queue<TreeNode*> q; if (v) q.push(v);
    while (!q.empty() && r.size() < 200001) { auto n = q.front(); q.pop(); if (!n) r.push_back("null"); else { r.push_back(to_string(n->val)); q.push(n->left); q.push(n->right); } }
    while (!r.empty() && r.back() == "null") r.pop_back();
    o << '['; for (size_t i = 0; i < r.size(); i++) o << (i ? "," : "") << r[i]; o << ']';
  }
  template <class T> void out(ostream& o, const vector<T>& v) { o << '['; for (size_t i = 0; i < v.size(); i++) { if (i) o << ','; out(o, v[i]); } o << ']'; }
}
int main() {
  int n; bp::read(n);
  while (n--) {
    ${declare}
    auto start = chrono::steady_clock::now();
    auto result = Solution().${sig.fn}(${args});
    auto took = chrono::duration_cast<chrono::microseconds>(chrono::steady_clock::now() - start).count();
    cout << "\\n${marker} " << took << ' '; bp::out(cout, result); cout << '\\n' << flush;
  }
}
`
  return { source, lineOffset: 0 }
}

const BUILDERS: Record<Language, Builder> = { python, java, cpp, javascript }
