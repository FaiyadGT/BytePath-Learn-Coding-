import clsx from 'clsx'
import { CheckCircle2, Lightbulb, Play, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import type { Achievement, ExerciseView, RunResult } from '../../../shared/types'
import { errorMessage } from '../../api/client'
import { useRunExercise, useSubmitExercise } from '../../api/learn'
import { useAuth } from '../../hooks/useAuth'
import { storage } from '../../hooks/useBrowser'
import { lessonDraftKey } from '../../lib/guest-lesson'
import { lineToMark, recover } from '../../lib/recovery'
import { CaseView } from '../workspace/CaseView'
import { CodeEditor } from '../workspace/CodeEditor'
import { VerdictLabel } from '../ui/Badges'
import { Button } from '../ui/Button'
import { InlineText, RichText } from '../ui/RichText'
import { RunningNote } from '../workspace/RunningNote'
import { RawError, RecoveryCard } from './RecoveryCard'

/** Plain words for verdicts, since this is often someone’s first program. */
const EXPLAIN: Record<string, string> = {
  'Wrong Answer': 'Your program ran, but its output doesn’t match. Compare the two below.',
  'Compilation Error': 'Python couldn’t read your code, so nothing ran.',
  'Runtime Error': 'Your program started but stopped with an error.',
  'Time Limit Exceeded': 'Your program was still going, so it was stopped.',
}

/** Monaco is large, so the page loads this part on demand. */
export default function LessonExercise({ slug, exercise, onEarned }: { slug: string; exercise: ExerciseView; onEarned: (a: Achievement[]) => void }) {
  const key = lessonDraftKey(useAuth().user?.id ?? null, slug)
  const [marked, setMarked] = useState<number | null>(null)
  const [code, setCode] = useState(() => storage.get(key) ?? exercise.starter)
  const [hints, setHints] = useState(0)
  const [outcome, setOutcome] = useState<{ kind: 'run' | 'submit'; result: RunResult; code: string } | { kind: 'error'; message: string } | null>(null)
  const run = useRunExercise(slug)
  const submit = useSubmitExercise(slug)
  const busy = run.isPending || submit.isPending

  const update = (next: string) => {
    setCode(next)
    setMarked(null)
    if (next === exercise.starter) storage.remove(key)
    else storage.set(key, next)
  }

  async function go(kind: 'run' | 'submit') {
    if (busy) return
    setOutcome(null)
    setMarked(null)
    try {
      if (kind === 'run') {
        const result = await run.mutateAsync(code)
        setOutcome({ kind, result, code })
        setMarked(lineToMark(result, code))
      } else {
        const data = await submit.mutateAsync(code)
        setOutcome({ kind, result: data.result, code })
        setMarked(lineToMark(data.result, code))
        if ('earned' in data) onEarned(data.earned)
      }
    } catch (e) {
      setOutcome({ kind: 'error', message: errorMessage(e) })
    }
  }

  const result = outcome && outcome.kind !== 'error' ? outcome.result : null
  const wasRun = outcome?.kind === 'run'
  const answer = exercise.kind === 'function' ? 'return' : 'print'
  const recovery = result && recover({ ...result, failed: result.cases.find((c) => c.status === 'failed') ?? null, answer, code: outcome && outcome.kind !== 'error' ? outcome.code : code }, 'python')
  const shownCases = result ? result.cases.filter((c, i) => c.status !== 'not_run' || i === 0) : []

  return (
    <div className="space-y-5">
      <RichText text={exercise.instructions} />
      {exercise.examples.map((ex, i) => (
        <div key={i} className="grid gap-3 sm:grid-cols-2">
          {ex.input && (
            <div>
              <p className="mb-1 text-xs text-ink-3">Example input</p>
              <pre className="whitespace-pre-wrap rounded-md border border-line bg-canvas px-3 py-2 font-mono text-sm">{ex.input}</pre>
            </div>
          )}
          <div className={clsx(!ex.input && 'sm:col-span-2')}>
            <p className="mb-1 text-xs text-ink-3">Expected output</p>
            <pre className="whitespace-pre-wrap rounded-md border border-line bg-canvas px-3 py-2 font-mono text-sm">{ex.output}</pre>
          </div>
        </div>
      ))}

      <div className="overflow-hidden rounded-lg border border-line-strong">
        <div className="flex h-10 items-center justify-between border-b border-line bg-panel px-3 text-sm text-ink-3">
          <span>main.py</span>
          <button type="button" onClick={() => update(exercise.starter)} disabled={code === exercise.starter} className="flex items-center gap-1.5 rounded px-1.5 py-1 hover:text-ink disabled:opacity-40">
            <RotateCcw size={13} aria-hidden /> Reset
          </button>
        </div>
        <div className="h-64 bg-panel">
          <CodeEditor language="python" value={code} onChange={update} fontSize={14} path={`lesson/${slug}`} errorLine={marked} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button icon={<Play size={14} aria-hidden />} loading={run.isPending} disabled={busy} onClick={() => void go('run')}>
          Run
        </Button>
        <Button variant="primary" loading={submit.isPending} disabled={busy} onClick={() => void go('submit')}>
          Submit
        </Button>
        {hints < exercise.hints.length && (
          <Button variant="ghost" icon={<Lightbulb size={14} aria-hidden />} onClick={() => setHints(hints + 1)}>
            {hints ? 'Another hint' : 'Show a hint'}
          </Button>
        )}
      </div>
      <p className="-mt-2 text-sm text-ink-3">Run checks the example. Submit checks every test, including ones you can’t see.</p>

      {hints > 0 && (
        <ol className="space-y-2">
          {exercise.hints.slice(0, hints).map((hint, i) => (
            <li key={i} className="flex gap-3 rounded-md border border-line bg-panel px-4 py-3 text-ink-2">
              <Lightbulb size={16} className="mt-0.5 shrink-0 text-medium" aria-hidden />
              <span>
                <span className="text-ink-3">Hint {i + 1}. </span>
                <InlineText text={hint} />
              </span>
            </li>
          ))}
        </ol>
      )}

      <div aria-live="polite">
        {busy && <RunningNote>Running your program…</RunningNote>}
        {outcome?.kind === 'error' && <p className="rounded-md border border-hard-mark/50 bg-hard-mark/10 px-4 py-3 text-sm">{outcome.message}</p>}
        {result && (
          <div className="space-y-4 rounded-lg border border-line bg-panel p-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <VerdictLabel verdict={result.verdict} />
                <span className="text-sm text-ink-3">
                  {result.passed} of {result.total} {wasRun ? 'example' : 'test'}
                  {result.total === 1 ? '' : 's'} passed
                </span>
              </div>
              {result.verdict === 'Accepted' ? (
                <p className="mt-1 text-ink-2">{wasRun ? 'The example passes. Submit to check every test.' : 'Every test passes.'}</p>
              ) : (
                <p className="mt-1 text-ink-2">{EXPLAIN[result.verdict]}</p>
              )}
            </div>
            {recovery && <RecoveryCard recovery={recovery} currentLesson={slug} />}
            {result.errorMessage && <RawError message={result.errorMessage} />}
            {result.verdict !== 'Accepted' &&
              shownCases
                .filter((c) => c.status !== 'passed')
                .slice(0, 1)
                .map((c) => <CaseView key={c.index} result={c} />)}
          </div>
        )}
      </div>

      {exercise.solution && (
        <details className="rounded-lg border border-line bg-panel">
          <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm text-ink-2 hover:text-ink">
            <CheckCircle2 size={15} className="text-pass" aria-hidden /> Solved. Compare with a model answer
          </summary>
          <pre className="overflow-x-auto border-t border-line px-4 py-3 font-mono text-sm leading-relaxed">{exercise.solution}</pre>
        </details>
      )}
    </div>
  )
}
