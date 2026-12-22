import Editor from '@monaco-editor/react'
import type { Language } from '../../../shared/types'
import { THEME } from '../../lib/monaco'
import { Skeleton } from '../ui/States'

export function CodeEditor({
  language,
  value,
  onChange,
  fontSize,
  readOnly = false,
  path,
}: {
  language: Language
  value: string
  onChange?: (code: string) => void
  fontSize: number
  readOnly?: boolean
  /** One undo history per path. */
  path: string
}) {
  return (
    <Editor
      language={language}
      path={path}
      value={value}
      theme={THEME}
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
