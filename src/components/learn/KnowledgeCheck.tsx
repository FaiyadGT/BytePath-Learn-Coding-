import clsx from 'clsx'
import { CheckCircle2, CircleHelp, XCircle } from 'lucide-react'
import { useState } from 'react'
import type { Achievement, CheckResult, CheckView } from '../../../shared/types'
import { errorMessage } from '../../api/client'
import { useAnswerCheck } from '../../api/learn'
import { Button } from '../ui/Button'
import { InlineText } from '../ui/RichText'
import { useToast } from '../ui/Toast'

const LABEL = { choice: 'Quick question', 'true-false': 'True or false?', predict: 'Predict the output' }

export function KnowledgeCheck({ slug, check, result, onEarned }: { slug: string; check: CheckView; result: CheckResult | null; onEarned: (a: Achievement[]) => void }) {
  const toast = useToast()
  const answer = useAnswerCheck(slug)
  // Answering again after a wrong attempt clears the old result from view.
  const [retrying, setRetrying] = useState(false)
  const shown = retrying ? null : result
  const pending = answer.isPending ? answer.variables.answer : null

  function choose(index: number) {
    if (answer.isPending || shown) return
    answer.mutate(
      { id: check.id, answer: index },
      {
        onSuccess: (data) => {
          setRetrying(false)
          if ('earned' in data) onEarned(data.earned)
        },
        onError: (e) => toast(errorMessage(e), 'error'),
      },
    )
  }

  return (
    <section className="rounded-lg border border-line bg-panel p-5" aria-label={LABEL[check.kind]}>
      <p className="mb-2 flex items-center gap-2 text-sm text-ink-3">
        <CircleHelp size={15} aria-hidden /> {LABEL[check.kind]}
      </p>
      <p className="font-medium">
        <InlineText text={check.prompt} />
      </p>
      {check.code && <pre className="mt-3 overflow-x-auto rounded-md border border-line bg-canvas px-4 py-3 font-mono text-sm leading-relaxed">{check.code}</pre>}
      <div className={clsx('mt-4 grid gap-2', check.kind === 'true-false' && 'sm:grid-cols-2')} role="group" aria-label="Answers">
        {check.options.map((option, i) => {
          const isAnswer = shown && i === shown.answer
          const isWrongPick = shown && i === shown.chosen && !shown.correct
          return (
            <button
              key={option}
              type="button"
              disabled={!!shown || answer.isPending}
              aria-pressed={shown ? i === shown.chosen : pending === i}
              onClick={() => choose(i)}
              className={clsx(
                'flex items-center gap-3 rounded-md border px-3.5 py-2.5 text-left transition-colors',
                isAnswer ? 'border-easy-mark/70 bg-easy-mark/10' : isWrongPick ? 'border-hard-mark/70 bg-hard-mark/10' : 'border-line-strong',
                !shown && 'hover:border-ink-3 hover:bg-hover',
                shown && !isAnswer && !isWrongPick && 'opacity-60',
                pending === i && 'border-accent',
              )}
            >
              <span className="w-5 shrink-0 font-mono text-sm text-ink-3">{String.fromCharCode(65 + i)}</span>
              <span className="flex-1">
                <InlineText text={option} />
              </span>
              {isAnswer && <CheckCircle2 size={17} className="shrink-0 text-pass" aria-label="Correct answer" />}
              {isWrongPick && <XCircle size={17} className="shrink-0 text-fail" aria-label="Your answer" />}
            </button>
          )
        })}
      </div>
      {shown && (
        <div className="mt-4 border-t border-line pt-4" role="status">
          <p className={clsx('font-medium', shown.correct ? 'text-pass' : 'text-fail')}>{shown.correct ? 'Correct.' : 'Not quite.'}</p>
          <p className="mt-1 text-ink-2">
            <InlineText text={shown.explanation} />
          </p>
          {!shown.correct && (
            <Button size="sm" className="mt-3" onClick={() => setRetrying(true)}>
              Try again
            </Button>
          )}
        </div>
      )}
    </section>
  )
}
