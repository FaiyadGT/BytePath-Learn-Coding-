import { LifeBuoy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCurriculum } from '../../api/learn'
import { useAuth } from '../../hooks/useAuth'
import type { Recovery } from '../../lib/recovery'
import { InlineText } from '../ui/RichText'

/** A short, concrete next step after a failed run. */
export function RecoveryCard({ recovery, currentLesson, collapsed = false }: { recovery: Recovery; currentLesson?: string; collapsed?: boolean }) {
  const { user } = useAuth()
  const wantsLesson = recovery.lesson !== null && recovery.lesson !== currentLesson
  const { data } = useCurriculum(!!user && wantsLesson)
  // Only lessons this learner has already reached; a locked one would be a dead end.
  const lesson = wantsLesson
    ? data?.levels.flatMap((l) => l.modules.flatMap((m) => m.lessons)).find((l) => l.slug === recovery.lesson && l.status !== 'locked')
    : undefined

  const body = (
    <>
      <ol className="list-decimal space-y-1.5 pl-5 text-ink-2 marker:text-ink-3">
        {recovery.line !== null && (
          <li>
            Start at <strong className="font-semibold text-ink">line {recovery.line}</strong>. It is marked in the editor.
          </li>
        )}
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
  if (collapsed) {
    return (
      <details className={box}>
        <summary className="cursor-pointer">{heading}</summary>
        <div className="mt-3">{body}</div>
      </details>
    )
  }
  return (
    <section aria-label="What to try next" className={box}>
      <p className="mb-2">{heading}</p>
      {body}
    </section>
  )
}
