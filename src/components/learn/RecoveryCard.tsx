import { LifeBuoy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCurriculum } from '../../api/learn'
import { useAuth } from '../../hooks/useAuth'
import type { Recovery } from '../../lib/recovery'
import { InlineText } from '../ui/RichText'

/** What went wrong, where, and a concrete next step. */
export function RecoveryCard({ recovery, currentLesson }: { recovery: Recovery; currentLesson?: string }) {
  const { user } = useAuth()
  const wantsLesson = recovery.lesson !== null && recovery.lesson !== currentLesson
  const { data } = useCurriculum(!!user && wantsLesson)
  // Only lessons this learner has already reached; a locked one would be a dead end.
  const lesson = wantsLesson
    ? data?.levels.flatMap((l) => l.modules.flatMap((m) => m.lessons)).find((l) => l.slug === recovery.lesson && l.status !== 'locked')
    : undefined

  const body = (
    <>
      {recovery.line !== null && (
        <div className="mb-3 flex items-baseline gap-3 overflow-x-auto rounded-md border border-line bg-canvas px-3 py-2">
          <span className="shrink-0 text-sm text-ink-3">Line {recovery.line}</span>
          {recovery.source && <code className="whitespace-pre font-mono text-sm">{recovery.source}</code>}
        </div>
      )}
      <ol className="list-decimal space-y-1.5 pl-5 text-ink-2 marker:text-ink-3">
        {recovery.steps.map((step) => (
          <li key={step}>
            <InlineText text={step} />
          </li>
        ))}
      </ol>
      {lesson && (
        <p className="mt-3 text-sm text-ink-3">
          Want a refresher?{' '}
          <Link to={`/learn/${lesson.slug}`} className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
            Review “{lesson.title}”
          </Link>
        </p>
      )}
    </>
  )
  const box = 'rounded-md border border-line-strong bg-raised px-4 py-3'
  const heading = (
    <span className="inline-flex items-start gap-2 font-medium">
      <LifeBuoy size={16} className="mt-[3px] shrink-0 text-accent" aria-hidden />
      <span>
        <InlineText text={recovery.title} />
      </span>
    </span>
  )
  return (
    <section aria-label="What went wrong and what to try" className={box}>
      <p className="mb-2">{heading}</p>
      {body}
    </section>
  )
}

/** Python's own words, for anyone who wants them. Learning to read these matters too, but second. */
export function RawError({ message }: { message: string }) {
  return (
    <details className="rounded-md border border-line bg-canvas">
      <summary className="cursor-pointer px-3 py-2 text-sm text-ink-3 hover:text-ink">Show the original error message</summary>
      <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words border-t border-line px-3 py-2.5 font-mono text-sm text-ink-2">{message}</pre>
    </details>
  )
}
