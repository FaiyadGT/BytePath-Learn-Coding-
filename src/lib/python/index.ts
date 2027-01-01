import { useSyncExternalStore } from 'react'
import type { BrowserExecution, BrowserProgram } from '../../../shared/types'
import type { FromWorker, ToWorker } from './worker'

declare const __PYODIDE_URL__: string

type Status = 'idle' | 'loading' | 'ready' | 'failed'

/** About 6 MB the first time; the browser keeps it after that. */
const LOAD_TIMEOUT_MS = 90_000
/** What the server accepts, with room for the rest of the request. */
const MAX_SENT = 800_000
/** Shown per case by the server at most, so printing more than this is never missed. */
const MAX_PRINTED = 5_000

let worker: Worker | null = null
let ready: Promise<Worker> | null = null
let status: Status = 'idle'
const listeners = new Set<() => void>()

function setStatus(next: Status) {
  status = next
  for (const notify of listeners) notify()
}

const send = (to: Worker, message: ToWorker) => to.postMessage(message)

function discard() {
  worker?.terminate()
  worker = null
  ready = null
  setStatus('idle')
}

function start(): Promise<Worker> {
  ready ??= new Promise<Worker>((resolve, reject) => {
    setStatus('loading')
    const fail = () => {
      clearTimeout(timer)
      discard()
      setStatus('failed')
      reject(new Error('Python could not be loaded'))
    }
    const timer = setTimeout(fail, LOAD_TIMEOUT_MS)
    try {
      const created = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
      worker = created
      created.onerror = fail
      created.onmessage = ({ data }: MessageEvent<FromWorker>) => {
        if (data.kind !== 'ready') return fail()
        clearTimeout(timer)
        setStatus('ready')
        resolve(created)
      }
      send(created, { kind: 'load', url: new URL(__PYODIDE_URL__, location.origin).href })
    } catch {
      fail()
    }
  })
  return ready
}

/** Loads Python ahead of the first run. Safe to call often. */
export function warmUpPython() {
  start().catch(() => {
    /* the next run tries again, then falls back to the server */
  })
}

/** Keeps every result line, and only as much of the rest as anyone could be shown. */
export function trimOutput(stdout: string, marker: string): string {
  if (stdout.length <= MAX_SENT / 4) return stdout
  const kept: string[] = []
  let printed = 0
  for (const line of stdout.split('\n')) {
    if (line.startsWith(`${marker} `)) {
      kept.push(line)
      printed = 0
    } else if (printed < MAX_PRINTED) {
      kept.push(line.slice(0, MAX_PRINTED))
      printed += line.length + 1
    }
  }
  return kept.join('\n').slice(0, MAX_SENT)
}

function execute(on: Worker, program: BrowserProgram): Promise<BrowserExecution> {
  return new Promise((resolve) => {
    const output: string[] = []
    const finish = (rest: Omit<BrowserExecution, 'marker' | 'stdout'>) => {
      clearTimeout(timer)
      on.onmessage = null
      on.onerror = null
      resolve({ marker: program.marker, stdout: trimOutput(output.join(''), program.marker), ...rest })
    }
    // A stuck program can only be stopped by ending its worker. A new one is made ready at once.
    const restart = () => {
      discard()
      warmUpPython()
    }
    const crashed = () => {
      restart()
      finish({ outcome: 'runtime_error', stderr: 'RecursionError: the program used more memory or nested calls than the browser allows', runtimeMs: null })
    }
    const timer = setTimeout(() => {
      restart()
      finish({ outcome: 'time_limit', stderr: '', runtimeMs: null })
    }, program.timeLimitSec * 1000)
    on.onerror = crashed
    on.onmessage = ({ data }: MessageEvent<FromWorker>) => {
      if (data.kind === 'output') output.push(data.text)
      else if (data.kind === 'done') finish(data.ran)
      else crashed()
    }
    send(on, { kind: 'run', source: program.source, stdin: program.stdin })
  })
}

let queue: Promise<unknown> = Promise.resolve()

/** Runs a program in this browser, one at a time. Rejects only if Python can't be loaded. */
export function runPython(program: BrowserProgram): Promise<BrowserExecution> {
  const result = queue.then(async () => execute(await start(), program))
  queue = result.catch(() => {})
  return result
}

const subscribe = (notify: () => void) => {
  listeners.add(notify)
  return () => void listeners.delete(notify)
}
export const usePythonLoading = () => useSyncExternalStore(subscribe, () => status === 'loading')

/** Waits for Python, so a browser that can't run it is found out before anything is sent. */
export const pythonAvailable = () => start().then(
  () => true,
  () => false,
)
