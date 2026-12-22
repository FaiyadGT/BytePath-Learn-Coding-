import clsx from 'clsx'
import type { ReactNode } from 'react'
import type { CaseResult, NamedValue } from '../../../shared/types'
import { formatRuntime } from '../../lib/format'

export function ValueBlock({ label, tone, children }: { label: string; tone?: 'pass' | 'fail'; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-xs text-ink-3">{label}</p>
      <pre
        className={clsx(
          'max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md border bg-canvas px-3 py-2 font-mono text-sm',
          tone === 'pass' ? 'border-easy-mark/50' : tone === 'fail' ? 'border-hard-mark/60' : 'border-line',
        )}
      >
        {children}
      </pre>
    </div>
  )
}

export function InputBlock({ input }: { input: NamedValue[] }) {
  return (
    <ValueBlock label="Input">
      {input.map((arg, i) => (
        <span key={arg.name}>
          {i > 0 && '\n'}
          <span className="text-ink-3">{arg.name} = </span>
          {arg.value}
        </span>
      ))}
    </ValueBlock>
  )
}

export function CaseView({ result }: { result: CaseResult }) {
  const note = { passed: null, failed: null, error: 'Your code stopped during this case.', not_run: 'This case didn’t run because an earlier one stopped your code.' }[result.status]
  return (
    <div className="space-y-3">
      {note && <p className="text-sm text-ink-2">{note}</p>}
      {result.input.length > 0 && <InputBlock input={result.input} />}
      {result.actual !== null && (
        <ValueBlock label="Your output" tone={result.status === 'passed' ? 'pass' : 'fail'}>
          {result.actual}
        </ValueBlock>
      )}
      <ValueBlock label="Expected output">{result.expected}</ValueBlock>
      {result.stdout && <ValueBlock label="Printed output">{result.stdout}</ValueBlock>}
      {result.runtimeMs !== null && <p className="text-sm text-ink-3">Ran in {formatRuntime(result.runtimeMs)}</p>}
    </div>
  )
}
