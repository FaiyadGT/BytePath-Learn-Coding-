import type { BrowserProgram } from '../../shared/types'
import { pythonAvailable, runPython } from '../lib/python'
import { api } from './client'

/**
 * Sends code to be run and checked. Python runs in this browser: the server supplies the
 * program, and checks what it printed. If Python can't be loaded here, the server runs it.
 */
export async function runCode<T extends object>(path: string, body: { code: string; language?: string; input?: string }): Promise<T> {
  const python = (body.language ?? 'python') === 'python'
  if (!python || !(await pythonAvailable())) return api<T>(path, { method: 'POST', body })
  const prepared = await api<{ program: BrowserProgram }>(path, { method: 'POST', body: { ...body, browser: 'prepare' } })
  return api<T>(path, { method: 'POST', body: { ...body, browser: await runPython(prepared.program) } })
}
