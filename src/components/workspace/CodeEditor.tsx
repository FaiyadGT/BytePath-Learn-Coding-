import Editor, { type OnMount } from '@monaco-editor/react'
import { useEffect, useRef, useState } from 'react'
import type { Language } from '../../../shared/types'
import { THEME } from '../../lib/monaco'
import { warmUpPython } from '../../lib/python'
import { Skeleton } from '../ui/States'

export function CodeEditor({
  language,
  value,
  onChange,
  fontSize,
  readOnly = false,
  path,
  errorLine = null,
}: {
  language: Language
  value: string
  onChange?: (code: string) => void
  fontSize: number
  readOnly?: boolean
  /** One undo history per path. */
  path: string
  /** Marks the line an error points to. */
  errorLine?: number | null
}) {
  const [editor, setEditor] = useState<Parameters<OnMount>[0] | null>(null)
  const marks = useRef<ReturnType<Parameters<OnMount>[0]['createDecorationsCollection']> | null>(null)
  // Anyone with an editor open is about to run something.
  useEffect(() => {
    if (language === 'python' && !readOnly) warmUpPython()
  }, [language, readOnly])
  useEffect(() => {
    if (!editor) return
    marks.current ??= editor.createDecorationsCollection()
    const line = errorLine !== null && errorLine <= (editor.getModel()?.getLineCount() ?? 0) ? errorLine : null
    if (line === null) return marks.current.clear()
    marks.current.set([{ range: { startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: 1 }, options: { isWholeLine: true, className: 'code-error-line' } }])
    editor.revealLineInCenterIfOutsideViewport(line)
  }, [editor, errorLine])
  return (
    <Editor
      language={language}
      path={path}
      value={value}
      theme={THEME}
      onMount={setEditor}
      onChange={(code) => onChange?.(code ?? '')}
      loading={<Skeleton className="m-4 h-40 w-full" />}
      options={{
        ariaLabel: readOnly ? 'Submitted code' : 'Code editor',
        automaticLayout: true,
        fontFamily: '"DM Mono", Consolas, monospace',
        fontSize,
        lineHeight: 1.6,
        minimap: { enabled: false },
        padding: { top: 12, bottom: 12 },
        readOnly,
        domReadOnly: readOnly,
        scrollBeyondLastLine: false,
        scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10, alwaysConsumeMouseWheel: false },
        tabSize: language === 'javascript' ? 2 : 4,
        detectIndentation: false,
        lineNumbersMinChars: 3,
        overviewRulerLanes: 0,
        renderLineHighlight: readOnly ? 'none' : 'line',
        // Suggestions only know words already in the file, which is more noise than help.
        quickSuggestions: false,
        wordBasedSuggestions: 'off',
        fixedOverflowWidgets: true,
      }}
    />
  )
}
