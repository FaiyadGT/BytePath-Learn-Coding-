import type { Language } from '../../shared/types.ts'
import {
  type ExecutionOutcome,
  type ExecutionRequest,
  type ExecutionResult,
  type Executor,
  ExecutionUnavailableError,
} from './types.ts'

/** Newest first; the first id the instance actually offers is used. */
const LANGUAGE_IDS: Record<Language, number[]> = {
  python: [109, 100, 92, 71],
  java: [91, 62],
  cpp: [105, 54, 53, 52],
  javascript: [102, 97, 93, 63],
}
const CPP_FLAGS = '-O2 -std=c++17'
const MEMORY_LIMIT_KB = 256_000
const RESULT_TIMEOUT_MS = 45_000

interface Judge0Submission {
  status: { id: number; description: string }
  stdout: string | null
  stderr: string | null
  compile_output: string | null
  message: string | null
  time: string | null
  memory: number | null
}

export interface Judge0Options {
  url: string
  apiKey?: string
  /** Set when the instance is reached through RapidAPI. */
  rapidApiHost?: string
}

const encode = (s: string) => Buffer.from(s, 'utf8').toString('base64')
const decode = (s: string | null) => (s ? Buffer.from(s, 'base64').toString('utf8') : '')
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export class Judge0Executor implements Executor {
  readonly name = 'judge0'
  private languages: Promise<Record<Language, number>> | null = null
  private readonly options: Judge0Options

  constructor(options: Judge0Options) {
    this.options = options
  }

  async execute(request: ExecutionRequest): Promise<ExecutionResult> {
    const languageIds = await this.resolveLanguages()
    const { token } = await this.call<{ token: string }>('/submissions?base64_encoded=true&wait=false', {
      method: 'POST',
      body: JSON.stringify({
        language_id: languageIds[request.language],
        source_code: encode(request.source),
        stdin: encode(request.stdin),
        cpu_time_limit: request.timeLimitSec,
        cpu_extra_time: 0.5,
        wall_time_limit: request.timeLimitSec * 2 + 5,
        memory_limit: MEMORY_LIMIT_KB,
        enable_network: false,
        ...(request.language === 'cpp' ? { compiler_options: CPP_FLAGS } : {}),
      }),
    })

    const deadline = Date.now() + RESULT_TIMEOUT_MS
    for (let delay = 350; Date.now() < deadline; delay = Math.min(delay * 1.3, 1500)) {
      await sleep(delay)
      const submission = await this.call<Judge0Submission>(
        `/submissions/${encodeURIComponent(token)}?base64_encoded=true&fields=status,stdout,stderr,compile_output,message,time,memory`,
      )
      // 1 = queued, 2 = processing
      if (submission.status.id > 2) return toResult(submission)
    }
    throw new ExecutionUnavailableError('Judge0 did not finish in time')
  }

  private resolveLanguages(): Promise<Record<Language, number>> {
    this.languages ??= this.call<{ id: number }[]>('/languages')
      .then((list) => {
        const available = new Set(list.map((l) => l.id))
        const pick = (language: Language) => {
          const id = LANGUAGE_IDS[language].find((x) => available.has(x))
          if (id === undefined) throw new ExecutionUnavailableError(`Judge0 instance has no ${language} runtime`)
          return id
        }
        return { python: pick('python'), java: pick('java'), cpp: pick('cpp'), javascript: pick('javascript') }
      })
      .catch((error) => {
        this.languages = null // try again on the next request
        throw error
      })
    return this.languages
  }

  private async call<T>(path: string, init?: RequestInit): Promise<T> {
    const { url, apiKey, rapidApiHost } = this.options
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (apiKey && rapidApiHost) {
      headers['X-RapidAPI-Key'] = apiKey
      headers['X-RapidAPI-Host'] = rapidApiHost
    } else if (apiKey) {
      headers['X-Auth-Token'] = apiKey
    }
    let status: number
    let text: string
    try {
      const response = await fetch(url + path, { ...init, headers, signal: AbortSignal.timeout(15_000) })
      status = response.status
      text = await response.text()
    } catch (cause) {
      throw new ExecutionUnavailableError('Could not reach Judge0', { cause })
    }
    if (status >= 400) {
      throw new ExecutionUnavailableError(`Judge0 responded ${status}: ${text.slice(0, 120)}`)
    }
    try {
      return JSON.parse(text) as T
    } catch (cause) {
      throw new ExecutionUnavailableError('Judge0 returned an unreadable response', { cause })
    }
  }
}

function toResult(s: Judge0Submission): ExecutionResult {
  const { id, description } = s.status
  // 13 = internal error, 14 = exec format error: the judge failed, not the user.
  if (id >= 13) throw new ExecutionUnavailableError(`Judge0: ${description} ${decode(s.message)}`)
  const outcome: ExecutionOutcome =
    id === 6 ? 'compile_error' : id === 5 ? 'time_limit' : id <= 4 ? 'ok' : 'runtime_error'
  const stderr = decode(outcome === 'compile_error' ? s.compile_output : s.stderr)
  return {
    outcome,
    stdout: decode(s.stdout),
    stderr: stderr || (outcome === 'runtime_error' ? description : ''),
    runtimeMs: s.time === null ? null : Math.round(Number(s.time) * 1000),
    memoryKb: s.memory,
  }
}
