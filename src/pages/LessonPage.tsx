import clsx from 'clsx'
import { ArrowRight, CheckCircle2, Circle, Clock, Lock, Target } from 'lucide-react'
import { lazy, Suspense, useEffect } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import type { Achievement, LessonDetail, LessonSection } from '../../shared/types'
import { ApiError } from '../api/client'
import { reportStudyTime, useLesson } from '../api/learn'
import { KnowledgeCheck } from '../components/learn/KnowledgeCheck'
import { ExpressionView, TraceView } from '../components/learn/Visuals'
import { ButtonLink } from '../components/ui/Button'
import { BackLink } from '../components/ui/Card'
import { RichText } from '../components/ui/RichText'
import { EmptyState, ErrorState, PageSpinner, Skeleton } from '../components/ui/States'
import { useToast } from '../components/ui/Toast'
import { useTitle } from '../hooks/useBrowser'

const Playground = lazy(() => import('../components/learn/Playground'))
const LessonExercise = lazy(() => import('../components/learn/LessonExercise'))

const HEARTBEAT_SECONDS = 30

/** Reports reading time while the page is visible. The server never counts more than really passed. */
function useStudyTimer(slug: string, active: boolean) {
  useEffect(() => {
    if (!active) return
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void reportStudyTime(slug, HEARTBEAT_SECONDS)
    }, HEARTBEAT_SECONDS * 1000)
    return () => clearInterval(timer)
  }, [slug, active])
}

export default function LessonPage() {
  const { slug = '' } = useParams()
  const { data, isPending, error, refetch } = useLesson(slug)
  useTitle(data?.title)
  useStudyTimer(slug, !!data && !data.locked)

  if (isPending) return <PageSpinner />
  if (!data) {
    if (error instanceof ApiError && error.status === 404) {
      return <EmptyState title="There’s no lesson at this address" action={<ButtonLink to="/learn">All lessons</ButtonLink>} />
    }
    return <ErrorState error={error} onRetry={() => void refetch()} />
  }
  if (data.locked) {
    return (
      <>
        <BackLink to="/learn">Learn</BackLink>
        <EmptyState
          title={`${data.title} isn’t open yet`}
          action={
            <ButtonLink to={`/learn/${data.locked.slug}`} variant="primary">
              Go to {data.locked.title}
            </ButtonLink>
          }
        >
          Lessons build on each other. Finish “{data.locked.title}” first and this one opens straight away.
        </EmptyState>
      </>
    )
  }
  return <Lesson key={data.slug} lesson={data} />
}

const anchor = (i: number) => `section-${i}`

/** `guest` is for visitors trying the first lesson without an account. */
export function Lesson({ lesson, guest = false }: { lesson: LessonDetail; guest?: boolean }) {
  // The page loads after the address is set, so the browser can't scroll to a section by itself.
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])
  const toast = useToast()
  const onEarned = (earned: Achievement[]) => earned.forEach((a) => toast(`Achievement earned: ${a.title}`))
  const { progress } = lesson
  const done = progress.completedAt !== null

  const outline = [
    ...lesson.sections.flatMap((s, i) => ((s.kind === 'text' || s.kind === 'playground') && s.title ? [{ id: anchor(i), label: s.title }] : [])),
    { id: 'exercise', label: 'Practice exercise' },
    { id: 'summary', label: 'Summary' },
  ]

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_240px]">
      <article className="min-w-0 max-w-3xl">
        {guest ? (
          <p className="text-sm text-ink-3">Your first lesson. No account and no experience needed.</p>
        ) : (
          <>
            <BackLink to="/learn">
              Level {lesson.levelNumber}: {lesson.moduleTitle}
            </BackLink>
            <p className="text-sm text-ink-3">
              Lesson {lesson.position.index} of {lesson.position.total}
            </p>
          </>
        )}
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">{lesson.title}</h1>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-3">
          <Clock size={14} aria-hidden /> About {lesson.minutes} minutes
          {done && (
            <span className="ml-3 inline-flex items-center gap-1.5 text-pass">
              <CheckCircle2 size={14} aria-hidden /> Completed
            </span>
          )}
        </p>

        {guest && (
          <p className="mt-4 max-w-2xl text-lg text-ink-2">
            You’ll run a real program, answer {lesson.progress.checksTotal} short questions, and write two lines of code yourself. Mistakes are free, and you can try as often as you like.
          </p>
        )}

        {/* Visitors get the plain introduction above instead, so the first program is in view. */}
        {!guest && (
          <section className="mt-8 rounded-lg border border-line bg-panel p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <Target size={16} className="text-accent" aria-hidden /> By the end of this lesson, you will be able to
            </h2>
            <ul className="space-y-1.5 text-ink-2">
              {lesson.objectives.map((o) => (
                <li key={o} className="flex gap-2.5">
                  <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-ink-3" aria-hidden />
                  <RichText text={o} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-10 space-y-8">
          {lesson.sections.map((section, i) => (
            <Section key={i} index={i} id={anchor(i)} section={section} slug={lesson.slug} onEarned={onEarned} />
          ))}
        </div>

        <section id="exercise" className="mt-14 scroll-mt-20">
          <p className="text-sm text-ink-3">Practice exercise</p>
          <h2 className="mt-1 font-display text-xl font-semibold tracking-tight">Your turn</h2>
          <div className="mt-4">
            <Suspense fallback={<Skeleton className="h-80" />}>
              <LessonExercise slug={lesson.slug} exercise={lesson.exercise!} onEarned={onEarned} />
            </Suspense>
          </div>
        </section>

        <Completion lesson={lesson} guest={guest} />
      </article>

      <aside className="hidden lg:block">
        <div className="sticky top-24 space-y-6">
          <div>
            <p className="mb-2 text-sm font-medium">Your progress</p>
            <ul className="space-y-2 text-sm">
              <Requirement done={progress.checksCorrect === progress.checksTotal}>
                Questions answered correctly: {progress.checksCorrect} of {progress.checksTotal}
              </Requirement>
              <Requirement done={progress.exerciseSolved}>Exercise solved</Requirement>
            </ul>
          </div>
          <nav aria-label="In this lesson">
            <p className="mb-2 text-sm font-medium">In this lesson</p>
            <ul className="space-y-1 border-l border-line text-sm">
              {outline.map((o) => (
                <li key={o.id}>
                  <a href={`#${o.id}`} className="-ml-px block border-l border-transparent py-1 pl-3 text-ink-3 hover:border-ink-3 hover:text-ink">
                    {o.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </aside>
    </div>
  )
}

function Requirement({ done, children }: { done: boolean; children: React.ReactNode }) {
  return (
    <li className={clsx('flex items-start gap-2', done ? 'text-ink' : 'text-ink-3')}>
      {done ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-pass" aria-label="Done" /> : <Circle size={15} className="mt-0.5 shrink-0" aria-label="Not yet" />}
      <span>{children}</span>
    </li>
  )
}

function Section({ id, index, section, slug, onEarned }: { id: string; index: number; section: LessonSection; slug: string; onEarned: (a: Achievement[]) => void }) {
  switch (section.kind) {
    case 'text':
      return (
        <section id={id} className="scroll-mt-20">
          {section.title && <h2 className="mb-3 font-display text-xl font-semibold tracking-tight">{section.title}</h2>}
          <div className="text-[15px]">
            <RichText text={section.body} />
          </div>
        </section>
      )
    case 'code':
      return (
        <section id={id}>
          {section.title && <h3 className="mb-3 font-semibold">{section.title}</h3>}
          <div className="overflow-hidden rounded-lg border border-line bg-panel">
            <pre className="overflow-x-auto px-4 py-3 font-mono text-sm leading-relaxed">{section.code}</pre>
            <div className="grid border-t border-line sm:grid-cols-2">
              {section.input !== undefined && (
                <div className="border-b border-line px-4 py-3 sm:border-b-0 sm:border-r">
                  <p className="mb-1 text-xs text-ink-3">The user types</p>
                  <pre className="font-mono text-sm">{section.input}</pre>
                </div>
              )}
              <div className={clsx('px-4 py-3', section.input === undefined && 'sm:col-span-2')}>
                <p className="mb-1 text-xs text-ink-3">Output</p>
                <pre className={clsx('whitespace-pre-wrap font-mono text-sm', section.output.includes('Error') && 'text-fail')}>{section.output}</pre>
              </div>
            </div>
          </div>
          <ul className="mt-3 space-y-1.5 text-ink-2">
            {section.notes.map((n) => (
              <li key={n} className="flex gap-2.5">
                <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-ink-3" aria-hidden />
                <RichText text={n} />
              </li>
            ))}
          </ul>
        </section>
      )
    case 'trace':
      return (
        <section id={id}>
          {section.title && <h3 className="mb-3 font-semibold">{section.title}</h3>}
          <TraceView section={section} />
        </section>
      )
    case 'expression':
      return (
        <section id={id}>
          {section.title && <h3 className="mb-3 font-semibold">{section.title}</h3>}
          <ExpressionView section={section} />
        </section>
      )
    case 'playground':
      return (
        <section id={id} className="scroll-mt-20">
          {section.title && <h2 className="mb-3 font-display text-xl font-semibold tracking-tight">{section.title}</h2>}
          <div className="mb-4 text-[15px]">
            <RichText text={section.body} />
          </div>
          <Suspense fallback={<Skeleton className="h-72" />}>
            <Playground slug={slug} section={section} index={index} />
          </Suspense>
        </section>
      )
    case 'check':
      return <KnowledgeCheck slug={slug} check={section.check} result={section.result} onEarned={onEarned} />
  }
}

function Completion({ lesson, guest }: { lesson: LessonDetail; guest: boolean }) {
  const { progress, next } = lesson
  const done = progress.completedAt !== null
  const left = [
    progress.checksCorrect < progress.checksTotal && `answer the remaining ${progress.checksTotal - progress.checksCorrect === 1 ? 'question' : 'questions'} correctly`,
    !progress.exerciseSolved && 'solve the exercise',
  ].filter(Boolean)
  return (
    <section id="summary" className={clsx('mt-14 scroll-mt-20 rounded-lg border p-6', done ? 'border-accent/40 bg-accent/5' : 'border-line bg-panel')}>
      <h2 className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
        {done && <CheckCircle2 size={20} className="text-accent" aria-hidden />}
        {done ? 'Lesson complete' : 'Summary'}
      </h2>
      <p className="mt-4 text-sm font-medium text-ink-2">Key takeaways</p>
      <ul className="mt-2 space-y-1.5 text-ink-2">
        {lesson.takeaways.map((t) => (
          <li key={t} className="flex gap-2.5">
            <CheckCircle2 size={15} className="mt-1 shrink-0 text-ink-3" aria-hidden />
            <RichText text={t} />
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line pt-5">
        {done && guest ? (
          <div className="w-full">
            <p className="font-medium">You’ve written and run your first program.</p>
            <p className="mt-1 text-ink-2">Create a free account to save this lesson{next ? ` and open the next one, “${next.title}”` : ''}.</p>
            <ButtonLink to="/signup" state={{ from: next ? `/learn/${next.slug}` : '/learn' }} variant="primary" size="lg" className="mt-4">
              Save my progress and continue
            </ButtonLink>
          </div>
        ) : done ? (
          next ? (
            <ButtonLink to={`/learn/${next.slug}`} variant="primary">
              Next lesson: {next.title} <ArrowRight size={15} aria-hidden />
            </ButtonLink>
          ) : (
            <>
              <p className="w-full text-ink-2">That’s every lesson written so far. You’re ready for a real problem, and Fizz Buzz uses only what you already know.</p>
              <ButtonLink to="/problems/fizz-buzz" variant="primary">
                Solve your first problem <ArrowRight size={15} aria-hidden />
              </ButtonLink>
              <ButtonLink to="/study-plans/first-steps">See the First steps plan</ButtonLink>
            </>
          )
        ) : (
          <p className="flex items-center gap-2 text-ink-2">
            <Lock size={15} className="text-ink-3" aria-hidden />
            To finish this lesson, {left.join(' and ')}.{guest ? ' Your progress is kept in this browser.' : next ? ` Then “${next.title}” opens.` : ''}
          </p>
        )}
        {done && !guest && (
          <Link to="/learn" className="text-sm text-ink-3 hover:text-ink">
            Back to the course
          </Link>
        )}
      </div>
    </section>
  )
}
