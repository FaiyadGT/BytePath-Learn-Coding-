/// <reference lib="webworker" />
import type { PyodideInterface } from 'pyodide'
import { createRunner, type Ran } from './runner'

export type ToWorker = { kind: 'load'; url: string } | { kind: 'run'; source: string; stdin: string }
export type FromWorker = { kind: 'ready' } | { kind: 'failed' } | { kind: 'output'; text: string } | { kind: 'done'; ran: Ran } | { kind: 'crashed' }

const post = (message: FromWorker) => self.postMessage(message)
let run: ReturnType<typeof createRunner>

/**
 * Programs have no use for the network, and someone may paste in code they don't understand.
 * Without these, it can't make requests as the person who is logged in.
 */
function closeOff(python: PyodideInterface) {
  const names = ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'WebTransport', 'EventSource', 'importScripts', 'Worker', 'BroadcastChannel', 'indexedDB', 'caches', 'cookieStore']
  for (const name of names) {
    for (let scope: object | null = self; scope; scope = Object.getPrototypeOf(scope)) {
      if (Object.hasOwn(scope, name)) Object.defineProperty(scope, name, { value: undefined, configurable: false, writable: false })
    }
  }
  python.runPython('import sys\nfor name in ("js", "pyodide_js"):\n    sys.modules[name] = None')
}

async function load(url: string) {
  const { loadPyodide } = (await import(/* @vite-ignore */ `${url}pyodide.mjs`)) as typeof import('pyodide')
  const python = await loadPyodide({ indexURL: url })
  run = createRunner(python)
  closeOff(python)
}

self.onmessage = async ({ data }: MessageEvent<ToWorker>) => {
  if (data.kind === 'load') {
    await load(data.url).then(
      () => post({ kind: 'ready' }),
      (error: unknown) => {
        console.error('Python could not be loaded:', error)
        post({ kind: 'failed' })
      },
    )
    return
  }
  try {
    post({ kind: 'done', ran: run(data.source, data.stdin, (text) => post({ kind: 'output', text })) })
  } catch {
    // The interpreter itself gave up, and can't be used again.
    post({ kind: 'crashed' })
  }
}
