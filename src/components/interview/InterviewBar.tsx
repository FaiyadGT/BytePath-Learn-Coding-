import clsx from 'clsx'
import { CheckCircle2, Circle, Timer } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { InterviewDetail } from '../../../shared/types'
import { errorMessage } from '../../api/client'
import { useActiveInterview, useCountdown, useInterviewActions } from '../../api/progress'
import { formatClock } from '../../lib/format'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/Dialog'
import { useToast } from '../ui/Toast'

/** Stays under the header, on every page, for as long as an interview is open. */
export function InterviewBar() {
  const active = useActiveInterview()
  const { pathname } = useLocation()
  // The interview's own page already shows all of this.
  if (!active || pathname === `/interviews/${active.interview.id}`) return null
  return <Bar {...active} />
}

function Bar({ interview, deadline }: { interview: InterviewDetail; deadline: number }) {
  const left = useCountdown(deadline)
  const { pathname } = useLocation()
  const over = left === 0
  return (
    <section aria-label="Mock interview" className="shrink-0 border-b border-line bg-raised">
      <div className="flex h-12 items-center gap-3 px-3 sm:gap-5 sm:px-6">
        <p className={clsx('flex shrink-0 items-center gap-2 font-medium tabular-nums', over ? 'text-ink' : left < 5 * 60_000 ? 'text-medium' : 'text-accent')}>
          <Timer size={16} aria-hidden />
          {over ? 'Time’s up' : formatClock(left)}
        </p>
        <nav aria-label="Interview problems" className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {interview.problems.map((p, i) => {
            const current = pathname === `/problems/${p.slug}`
            return (
              <Link
                key={p.slug}
                to={`/problems/${p.slug}`}
                aria-label={`${p.title}, ${p.solvedAfterMs !== null ? 'solved' : 'not solved'}`}
                aria-current={current ? 'page' : undefined}
                className={clsx(
                  'flex shrink-0 items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors hover:bg-hover hover:text-ink focus-visible:-outline-offset-2',
                  current ? 'bg-hover text-ink' : 'text-ink-2',
                )}
              >
                {p.solvedAfterMs !== null ? <CheckCircle2 size={14} className="text-pass" aria-hidden /> : <Circle size={14} className="text-ink-3" aria-hidden />}
                <span className="sm:hidden">{i + 1}</span>
                <span className="hidden sm:inline">{p.title}</span>
              </Link>
            )
          })}
        </nav>
        <FinishButton interview={interview} over={over} size="sm" />
      </div>
    </section>
  )
}

export function FinishButton({ interview, over, size = 'md' }: { interview: InterviewDetail; over: boolean; size?: 'sm' | 'md' }) {
  const toast = useToast()
  const navigate = useNavigate()
  const { finish } = useInterviewActions()
  const [asking, setAsking] = useState(false)
  const open = interview.problems.filter((p) => p.solvedAfterMs === null).length

  async function end() {
    try {
      await finish.mutateAsync(interview.id)
      navigate(`/interviews/${interview.id}`)
    } catch (error) {
      toast(errorMessage(error), 'error')
    }
  }

  return (
    <>
      <Button size={size} loading={finish.isPending} onClick={() => (over || !open ? void end() : setAsking(true))}>
        {over ? 'See results' : 'Finish'}
      </Button>
      <ConfirmDialog open={asking} title="Finish early?" confirmLabel="Finish interview" onConfirm={() => void end()} onClose={() => setAsking(false)}>
        {open === interview.problems.length ? 'You haven’t solved a problem yet.' : 'You still have an unsolved problem.'} Anything you submit
        afterwards won’t count towards this interview.
      </ConfirmDialog>
    </>
  )
}
