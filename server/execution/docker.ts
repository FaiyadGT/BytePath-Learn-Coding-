import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
  type ExecutionOutcome,
  type ExecutionRequest,
  type ExecutionResult,
  type Executor,
  ExecutionUnavailableError,
} from './types.ts'

const MAX_OUTPUT_BYTES = 4_000_000
/** Allowance for container start and compilation on top of the program's limit. */
const OVERHEAD_MS = 25_000
const EXIT_COMPILE_ERROR = 120
const EXIT_KILLED = 137

export interface DockerOptions {
  image: string
  maxConcurrent: number
}

/** One throwaway container per execution, with no network and hard limits. */
export class DockerExecutor implements Executor {
  readonly name = 'docker'
  private running = 0
  private readonly waiting: (() => void)[] = []
  private readonly options: DockerOptions

  constructor(options: DockerOptions) {
    this.options = options
  }

  async execute(request: ExecutionRequest): Promise<ExecutionResult> {
    if (this.running >= this.options.maxConcurrent) {
      await new Promise<void>((resolve) => this.waiting.push(resolve))
    } else {
      this.running++
    }
    try {
      return await this.run(request)
    } finally {
      const next = this.waiting.shift()
      if (next) next() // hand the slot over
      else this.running--
    }
  }

  private run(request: ExecutionRequest): Promise<ExecutionResult> {
    const name = `bytepath-${randomUUID()}`
    const args = [
      'run', '--rm', '--interactive', '--name', name,
      '--network', 'none',
      '--read-only',
      '--tmpfs', '/work:rw,exec,nosuid,nodev,size=64m,mode=1777',
      '--tmpfs', '/tmp:rw,noexec,nosuid,nodev,size=16m',
      '--memory', '384m', '--memory-swap', '384m',
      '--cpus', '1',
      '--pids-limit', '96',
      '--ulimit', 'stack=67108864:67108864',
      '--ulimit', 'fsize=33554432:33554432',
      '--cap-drop', 'ALL',
      '--security-opt', 'no-new-privileges',
      '--user', '65534:65534',
      this.options.image,
      'bytepath-run', request.language, String(request.timeLimitSec),
    ]

    return new Promise((resolve, reject) => {
      const child = spawn('docker', args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true })
      const stdout: Buffer[] = []
      const stderr: Buffer[] = []
      let bytes = 0
      let stopped: 'timeout' | 'output' | null = null
      const stop = (reason: 'timeout' | 'output') => {
        if (stopped) return
        stopped = reason
        // Killing only the CLI would leave the container running.
        spawn('docker', ['kill', name], { stdio: 'ignore', windowsHide: true }).on('error', () => child.kill())
      }
      const timer = setTimeout(() => stop('timeout'), request.timeLimitSec * 1000 + OVERHEAD_MS)
      const collect = (into: Buffer[]) => (chunk: Buffer) => {
        bytes += chunk.length
        if (bytes > MAX_OUTPUT_BYTES) stop('output')
        else into.push(chunk)
      }
      child.stdout.on('data', collect(stdout))
      child.stderr.on('data', collect(stderr))
      child.stdin.on('error', () => {}) // the container died before reading its input
      child.on('error', (cause) => {
        clearTimeout(timer)
        reject(new ExecutionUnavailableError('Could not start Docker', { cause }))
      })
      child.on('close', (code) => {
        clearTimeout(timer)
        const err = Buffer.concat(stderr).toString('utf8')
        const usage = /\n@@usage ([\d.]+) ([\d.]+) ([\d.]+) (\d+)\n$/.exec(err)
        // 125-127 are docker's own failures: daemon down, image missing, ...
        if (!stopped && !usage && code !== null && code >= 125 && code <= 127) {
          return reject(new ExecutionUnavailableError(`Docker failed (${code}): ${err.slice(0, 300)}`))
        }
        const elapsed = usage ? Number(usage[1]) : 0
        let outcome: ExecutionOutcome = 'runtime_error'
        if (stopped === 'output') outcome = 'runtime_error'
        else if (stopped === 'timeout') outcome = 'time_limit'
        else if (code === EXIT_KILLED && elapsed >= request.timeLimitSec) outcome = 'time_limit'
        else if (code === EXIT_COMPILE_ERROR && !usage) outcome = 'compile_error'
        else if (code === 0) outcome = 'ok'
        resolve({
          outcome,
          stdout: Buffer.concat(stdout).toString('utf8'),
          stderr:
            stopped === 'output'
              ? 'Output limit exceeded.'
              : err.replace(/\n@@usage .*\n$/, '').replace(/^Command terminated by signal \d+\n?/m, ''),
          runtimeMs: usage ? Math.round((Number(usage[2]) + Number(usage[3])) * 1000) : null,
          memoryKb: usage ? Number(usage[4]) : null,
        })
      })

      const source = Buffer.from(request.source, 'utf8')
      child.stdin.end(Buffer.concat([Buffer.from(`${source.length}\n`), source, Buffer.from(request.stdin)]))
    })
  }
}
