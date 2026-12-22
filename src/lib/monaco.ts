import { loader } from '@monaco-editor/react'
// Only the editor and four grammars, not the 80+ languages in the full bundle.
import 'monaco-editor/esm/vs/editor/edcore.main'
import 'monaco-editor/esm/vs/basic-languages/cpp/cpp.contribution'
import 'monaco-editor/esm/vs/basic-languages/java/java.contribution'
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution'
import 'monaco-editor/esm/vs/basic-languages/python/python.contribution'
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'

self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
// Bundled with the app rather than fetched from a CDN at runtime.
loader.config({ monaco })

export const THEME = 'bytepath'
monaco.editor.defineTheme(THEME, {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '7a8078' },
    { token: 'keyword', foreground: 'b9a0ff' },
    { token: 'string', foreground: 'bcdc78' },
    { token: 'number', foreground: 'edb977' },
    { token: 'type', foreground: '7fc8d8' },
    { token: 'delimiter', foreground: 'b0b2b9' },
  ],
  colors: {
    'editor.background': '#111214',
    'editor.foreground': '#e4e5e8',
    'editor.lineHighlightBackground': '#17181b',
    'editor.lineHighlightBorder': '#00000000',
    'editorLineNumber.foreground': '#565962',
    'editorLineNumber.activeForeground': '#b0b2b9',
    'editor.selectionBackground': '#c6f36a33',
    'editor.inactiveSelectionBackground': '#c6f36a1a',
    'editorCursor.foreground': '#c6f36a',
    'editorIndentGuide.background1': '#232528',
    'editorWidget.background': '#18191c',
    'editorWidget.border': '#34373c',
    focusBorder: '#00000000',
  },
})

// Monaco measures glyph widths once, which goes wrong if the web font arrives later.
void document.fonts.load('14px "DM Mono"').then(() => monaco.editor.remeasureFonts())

export { monaco }
