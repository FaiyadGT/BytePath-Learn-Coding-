import type { Language } from '../../shared/types'

/** Formats in the browser. The WebAssembly formatters load the first time they're needed. */
export async function formatCode(language: Language, code: string): Promise<string> {
  if (language === 'python') {
    const ruff = await import('@wasm-fmt/ruff_fmt/vite')
    await ruff.default()
    return ruff.format(code, 'solution.py', { line_width: 100 })
  }
  const clang = await import('@wasm-fmt/clang-format/vite')
  await clang.default()
  const file = { java: 'main.java', cpp: 'main.cpp', javascript: 'main.js' }[language]
  const indent = language === 'javascript' ? 2 : 4
  return clang.format(
    code,
    file,
    `{BasedOnStyle: Google, IndentWidth: ${indent}, AccessModifierOffset: -${indent}, ColumnLimit: 100, SortIncludes: Never}`,
  )
}
