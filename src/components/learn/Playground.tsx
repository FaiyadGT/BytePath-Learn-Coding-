import { Play, RotateCcw } from 'lucide-react'
import { useId, useState } from 'react'
import type { LessonSection } from '../../../shared/types'
import { errorMessage } from '../../api/client'
import { usePlayground } from '../../api/learn'
import { lineToMark, recover } from '../../lib/recovery'
import { Button } from '../ui/Button'
import { InlineText } from '../ui/RichText'
import { CodeEditor } from '../workspace/CodeEditor'
import { RunningNote } from '../workspace/RunningNote'
import { RawError, RecoveryCard } from './RecoveryCard'

type Section = Extract<LessonSection, { kind: 'playground' }>

const VERDICT = { error: 'Runtime Error', syntax: 'Compilation Error', timeout: 'Time Limit Exceeded' } as const

/** A small program to change and run. There is no right answer, so nothing is marked. */
export default function Playground({ slug, section, index }: { slug: string; section: Section; index: number }) {
  const inputId = useId()
  const [code, setCode] = useState(section.code)
  const [input, setInput] = useState(section.input ?? '')
  const [marked, setMarked] = useState<number | null>(null)
  const run = usePlayground(slug)
  const result = run.data
  const changed = code !== section.code || input !== (section.input ?? '')

  const edit = (next: string) => {
    setCode(next)
    setMarked(null)
  }
  const start = () => {
    setMarked(null)
    run.mutate({ code, input }, { onSuccess: (data) => setMarked(data.status === 'ok' ? null : lineToMark({ verdict: VERDICT[data.status], errorMessage: data.errorMessage }, code)) })
  }
  const recovery =
    result && result.status !== 'ok'
      ? recover({ verdict: VERDICT[result.status], errorMessage: result.errorMessage, failed: null, answer: 'print', code: run.variables?.code }, 'python')
      : null

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-lg border border-line-strong bg-panel">
        <div className="flex h-10 items-center justify-between border-b border-line px-3 text-sm text-ink-3">
          <span>Your program</span>
          <button
            type="button"
            disabled={!changed}
            onClick={() => {
              edit(section.code)
              setInput(section.input ?? '')
              run.reset()
            }}
            className="flex items-center gap-1.5 rounded px-1.5 py-1 hover:text-ink disabled:opacity-40"
          >
            <RotateCcw size={13} aria-hidden /> Reset
          </button>
        </div>
        <div style={{ height: Math.max(5, section.code.split('\n').length + 1) * 23 + 24 }}>
          <CodeEditor language="python" value={code} onChange={edit} fontSize={14} path={`playground/${slug}/${index}`} errorLine={marked} />
        </div>
        {section.input !== undefined && (
          <div className="border-t border-line px-4 py-3">
            <label htmlFor={inputId} className="mb-1 block text-xs text-ink-3">
              What the user types, one line for each input()
            </label>
            <textarea
              id={inputId}
              rows={Math.max(2, input.split('\n').length)}
              value={input}
              maxLength={2000}
              spellCheck={false}
              onChange={(e) => setInput(e.target.value)}
              className="w-full resize-y rounded-md border border-line-strong bg-canvas px-3 py-2 font-mono text-sm focus:border-accent focus:outline-none"
            />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3">
          <Button variant="primary" icon={<Play size={14} aria-hidden />} loading={run.isPending} disabled={!code.trim()} onClick={start}>
            Run
          </Button>
          <p className="text-sm text-ink-3">Your computer carries out the program, top to bottom.</p>
        </div>
        <div aria-live="polite" className="border-t border-line px-4 py-3">
          <p className="mb-1 text-xs text-ink-3">Output</p>
          {run.isPending ? (
            <RunningNote className="text-sm">Running your program…</RunningNote>
          ) : run.error ? (
            <p className="text-sm text-fail">{errorMessage(run.error)}</p>
          ) : result ? (
            <>
              {(result.output || result.status === 'ok') && (
                <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-words font-mono text-sm">{result.output || <span className="text-ink-3">The program ran, but printed nothing.</span>}</pre>
              )}
              {result.errorMessage && <p className="text-sm text-fail">{result.status === 'syntax' ? 'Python couldn’t read the program, so nothing ran.' : 'The program stopped here.'} See below for what to fix.</p>}
              {result.status === 'ok' && result.output && !changed && <p className="mt-2 text-sm text-ink-3">Each print wrote one line, in the same order as the program.</p>}
            </>
          ) : (
            <p className="text-sm text-ink-3">Nothing yet. Press Run to see what the program prints.</p>
          )}
        </div>
      </div>
      {recovery && !run.isPending && <RecoveryCard recovery={recovery} currentLesson={slug} />}
      {result?.errorMessage && !run.isPending && <RawError message={result.errorMessage} />}
      {section.tries.length > 0 && (
        <div>
          <p className="mb-2 font-medium">Now change something</p>
          <ol className="list-decimal space-y-1.5 pl-5 text-ink-2 marker:text-ink-3">
            {section.tries.map((t) => (
              <li key={t}>
                <InlineText text={t} />
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
