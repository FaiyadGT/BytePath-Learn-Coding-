// Side-effect imports that monaco-editor ships without type declarations.
declare module 'monaco-editor/esm/vs/editor/edcore.main'
declare module 'monaco-editor/esm/vs/basic-languages/*'

interface Window {
  MonacoEnvironment?: { getWorker: () => Worker }
}
