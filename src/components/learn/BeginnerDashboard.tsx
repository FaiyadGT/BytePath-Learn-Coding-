import clsx from 'clsx'
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { DashboardData, LearningSummary } from '../../../shared/types'
import { plural } from '../../lib/format'
import { LessonTrack } from '../dashboard/LessonTrack'
import { ButtonLink } from '../ui/Button'
import { Card } from '../ui/Card'
import { InlineText } from '../ui/RichText'

type Next = NonNullable<LearningSummary['next']>

const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString()

export const finishedLessonToday = (activity: DashboardData['activity']) => activity.some((a) => a.type === 'lesson_completed' && isToday(a.createdAt))

function Step({ done, children }: { done: boolean; children: ReactNode }) {
  return (
    <li className={clsx('flex items-start gap-2.5', done ? 'text-ink-3' : 'text-ink')}>
      {done ? <CheckCircle2 size={16} className="mt-[3px] shrink-0 text-pass" aria-label="Done" /> : <Circle size={16} className="mt-[3px] shrink-0 text-ink-3" aria-label="To do" />}
      <span>{children}</span>
    </li>
  )
}

/** One clear task: whatever is left of the next lesson. */
export function TodayCard({ next, first }: { next: Next; first: boolean }) {
  const { checksCorrect, checksTotal, exerciseSolved } = next.progress
  const answered = checksCorrect === checksTotal
  const started = checksCorrect > 0 || exerciseSolved
  const exerciseLeft = answered && !exerciseSolved
  return (
    <section aria-labelledby="today" className="rounded-lg border border-accent/40 bg-panel p-6">
      <p className="text-sm font-medium text-accent">Today’s step</p>
      <h2 id="today" className="mt-2 font-display text-2xl font-semibold tracking-tight">
        {next.title}
      </h2>
      <p className="mt-1 text-sm text-ink-3">
        {next.module}, lesson {next.moduleCompleted + 1} of {next.moduleTotal}. {started ? 'You’re partway through.' : `About ${next.minutes} minutes.`}
      </p>
      <div className="mt-5 grid gap-6 md:grid-cols-2">
        <div>
          <p className="mb-2 text-sm text-ink-3">What to do</p>
          <ul className="space-y-1.5">
            <Step done={answered}>
              Read the lesson and answer {plural(checksTotal, 'question')}
              {checksCorrect > 0 && !answered && ` (${checksCorrect} done)`}
            </Step>
            <Step done={exerciseSolved}>Solve one short exercise</Step>
          </ul>
        </div>
        <div>
          <p className="mb-2 text-sm text-ink-3">What you’ll be able to do</p>
          <ul className="space-y-1.5 text-ink-2">
            {next.objectives.slice(0, 3).map((o) => (
              <li key={o}>
                <InlineText text={o} />
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ButtonLink to={`/learn/${next.slug}${exerciseLeft ? '#exercise' : ''}`} variant="primary" size="lg" className="mt-6">
        {exerciseLeft ? 'Go to the exercise' : started ? 'Pick up where you left off' : first ? 'Start the first lesson' : 'Start this lesson'} <ArrowRight size={16} aria-hidden />
      </ButtonLink>
    </section>
  )
}

/** Where the lessons lead, so the problem library reads as a destination and not a missed task. */
export function PathCard({ learning, onShowAll }: { learning: LearningSummary; onShowAll: () => void }) {
  return (
    <Card title="Where this is going" action={<Link to="/learn" className="text-sm text-ink-3 hover:text-ink">See the course</Link>}>
      <div className="mb-1.5 flex justify-between text-sm text-ink-3">
        <span>Programming foundations</span>
        <span className="tabular-nums">
          {learning.foundations.completed} of {learning.foundations.total} lessons
        </span>
      </div>
      <LessonTrack done={learning.foundations.completed} total={learning.foundations.total} label="Lessons completed" />
      <ol className="mt-5 list-decimal space-y-2 pl-5 text-ink-2 marker:text-ink-3">
        <li>Learn the building blocks: variables, decisions, loops, functions and lists.</li>
        <li>Finish with a short lesson that introduces the problem editor.</li>
        <li>Solve your first library problem.</li>
      </ol>
      <p className="mt-4 text-sm text-ink-3">Problems, practice and statistics join the menu when you finish these lessons.</p>
      <div className="mt-5 border-t border-line pt-4 text-sm text-ink-3">
        Already know how to code?{' '}
        <Link to="/study-plans/first-steps" className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
          Start with easy problems
        </Link>{' '}
        or{' '}
        <button type="button" onClick={onShowAll} className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
          show all features
        </button>
        .
      </div>
    </Card>
  )
}
