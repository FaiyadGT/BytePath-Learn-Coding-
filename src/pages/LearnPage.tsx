import clsx from 'clsx'
import { ArrowRight, CheckCircle2, Circle, Lock } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { CurriculumData, LearningSummary, LessonStatus } from '../../shared/types'
import { useCurriculum } from '../api/learn'
import { Meter } from '../components/stats/Progress'
import { ButtonLink } from '../components/ui/Button'
import { PageHeader } from '../components/ui/Card'
import { ErrorState, Skeleton } from '../components/ui/States'
import { useTitle } from '../hooks/useBrowser'
import { formatStudyTime } from '../lib/format'

export default function LearnPage() {
  useTitle('Learn')
  const { data, isPending, error, refetch } = useCurriculum()
  if (isPending) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading the course">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-40" />
        <Skeleton className="h-72" />
      </div>
    )
  }
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  return (
    <>
      <PageHeader title="Learn">A course in data structures and algorithms that starts from zero. Each lesson opens when you finish the one before it.</PageHeader>
      <ContinueCard learning={data.learning} />
      <div className="mt-10 space-y-12">
        {data.levels.map((level) => (
          <Level key={level.number} level={level} />
        ))}
      </div>
    </>
  )
}

export function ContinueCard({ learning, compact = false }: { learning: LearningSummary; compact?: boolean }) {
  const { next } = learning
  if (!next) {
    return (
      <section className="rounded-lg border border-line bg-panel p-5">
        <p className="text-sm text-ink-3">Continue learning</p>
        <p className="mt-2 font-medium">You’ve finished every lesson written so far.</p>
        <p className="mt-1 text-ink-3">New modules are on their way. Meanwhile, practise with problems from the library.</p>
      </section>
    )
  }
  return (
    <section className="flex flex-col gap-5 rounded-lg border border-line bg-panel p-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink-3">{learning.completed ? 'Continue learning' : 'Start learning'}</p>
        <p className="mt-2 text-sm text-ink-2">
          Level {next.level}: {next.levelTitle}
        </p>
        <h2 className={clsx('mt-1 font-display font-semibold tracking-tight', compact ? 'text-xl' : 'text-2xl')}>{next.title}</h2>
        <p className="mt-1 text-sm text-ink-3">
          {next.module}, lesson {next.moduleCompleted + 1} of {next.moduleTotal}. About {next.minutes} minutes.
        </p>
        <div className="mt-4 max-w-sm">
          <div className="mb-1.5 flex justify-between text-sm text-ink-3">
            <span>Module progress</span>
            <span className="tabular-nums">
              {next.moduleCompleted} / {next.moduleTotal}
            </span>
          </div>
          <Meter value={next.moduleCompleted} max={next.moduleTotal} label={`${next.module} progress`} />
        </div>
      </div>
      <div className="flex flex-col items-start gap-2 sm:items-end">
        <ButtonLink to={`/learn/${next.slug}`} variant="primary" size="lg">
          {learning.completed ? 'Continue' : 'Start the first lesson'} <ArrowRight size={16} aria-hidden />
        </ButtonLink>
        {learning.studySeconds > 0 && <p className="text-sm text-ink-3">{formatStudyTime(learning.studySeconds)} studied so far</p>}
      </div>
    </section>
  )
}

const STATUS_ICON: Record<LessonStatus, React.ReactNode> = {
  completed: <CheckCircle2 size={16} className="shrink-0 text-pass" role="img" aria-label="Completed" />,
  available: <Circle size={16} className="shrink-0 text-accent" role="img" aria-label="Open" />,
  locked: <Lock size={15} className="shrink-0 text-ink-3" role="img" aria-label="Locked" />,
}

function Level({ level }: { level: CurriculumData['levels'][number] }) {
  const lessons = level.modules.flatMap((m) => m.lessons)
  const done = lessons.filter((l) => l.status === 'completed').length
  return (
    <section aria-labelledby={`level-${level.number}`}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div>
          <p className="text-sm text-ink-3">Level {level.number}</p>
          <h2 id={`level-${level.number}`} className="font-display text-xl font-semibold tracking-tight">
            {level.title}
          </h2>
          <p className="text-ink-3">{level.summary}</p>
        </div>
        {lessons.length > 0 && (
          <p className="text-sm tabular-nums text-ink-2">
            {done} of {lessons.length} lessons done
          </p>
        )}
      </div>
      <ol className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {level.modules.map((m, i) => {
          const written = m.lessons.length > 0
          const finished = m.lessons.filter((l) => l.status === 'completed').length
          return (
            <li key={m.slug} className={clsx('flex flex-col rounded-lg border p-5', written ? 'border-line bg-panel' : 'border-dashed border-line')}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm text-ink-3">Module {i + 1}</p>
                  <h3 className={clsx('font-semibold', !written && 'text-ink-2')}>{m.title}</h3>
                </div>
                {written ? (
                  <span className="shrink-0 text-sm tabular-nums text-ink-3">
                    {finished} / {m.lessons.length}
                  </span>
                ) : (
                  <span className="shrink-0 rounded border border-line px-1.5 py-0.5 text-xs text-ink-3">In preparation</span>
                )}
              </div>
              <p className="mt-1 text-sm text-ink-3">{m.summary}</p>
              {written ? (
                <ul className="mt-4 space-y-1 border-t border-line pt-3">
                  {m.lessons.map((l) =>
                    l.status === 'locked' ? (
                      <li key={l.slug} className="flex items-center gap-3 py-1.5 text-ink-3">
                        {STATUS_ICON[l.status]}
                        <span className="flex-1">{l.title}</span>
                        <span className="text-sm tabular-nums">{l.minutes} min</span>
                      </li>
                    ) : (
                      <li key={l.slug}>
                        <Link to={`/learn/${l.slug}`} className="-mx-2 flex items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-hover">
                          {STATUS_ICON[l.status]}
                          <span className={clsx('flex-1', l.status === 'available' && 'font-medium')}>{l.title}</span>
                          <span className="text-sm tabular-nums text-ink-3">{l.minutes} min</span>
                        </Link>
                      </li>
                    ),
                  )}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-ink-3">Will cover: {m.topics.join(', ')}.</p>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
