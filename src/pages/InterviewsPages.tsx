import { CheckCircle2, Circle, XCircle } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { InterviewDetail } from '../../shared/types'
import { ApiError, errorMessage } from '../api/client'
import { useCountdown, useInterview, useInterviewActions, useInterviews } from '../api/progress'
import { FinishButton } from '../components/interview/InterviewBar'
import { DifficultyBadge } from '../components/ui/Badges'
import { Button, ButtonLink } from '../components/ui/Button'
import { BackLink, Card, PageHeader } from '../components/ui/Card'
import { EmptyState, ErrorState, PageSpinner } from '../components/ui/States'
import { useToast } from '../components/ui/Toast'
import { useTitle } from '../hooks/useBrowser'
import { formatClock, formatDateTime, formatMinutes, plural } from '../lib/format'

export function InterviewsPage() {
  useTitle('Mock interviews')
  const navigate = useNavigate()
  const toast = useToast()
  const { data, isPending, error, refetch } = useInterviews()
  const { start } = useInterviewActions()

  if (isPending) return <PageSpinner />
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  const running = data.items.some((i) => i.remainingMs > 0)

  async function begin(format: string) {
    try {
      const interview = await start.mutateAsync(format)
      navigate(`/problems/${interview.problems[0]!.slug}`)
    } catch (e) {
      toast(errorMessage(e), 'error')
    }
  }

  return (
    <>
      <PageHeader title="Mock interviews">
        Solve problems you haven’t solved before while the clock runs. Hints, topics and editorials stay locked until you’re done.
      </PageHeader>
      <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel">
        {data.formats.map((f) => (
          <li key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-8 gap-y-1 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <div>
              <h2 className="font-semibold">{f.title}</h2>
              <p className="text-sm text-ink-3">{f.summary}</p>
            </div>
            <p className="row-start-2 text-sm tabular-nums text-ink-2 sm:row-start-auto">{f.minutes} minutes</p>
            <Button
              aria-label={`Start ${f.title}`}
              disabled={start.isPending || running}
              loading={start.isPending && start.variables === f.id}
              onClick={() => void begin(f.id)}
            >
              Start
            </Button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-ink-3">
        {running ? 'Finish the interview in progress before starting another.' : 'The clock starts as soon as you press Start.'}
      </p>

      <Card title="Your interviews" flush className="mt-8">
        {data.items.length ? (
          <ul className="divide-y divide-line">
            {data.items.map((i) => (
              <li key={i.id}>
                <Link
                  to={`/interviews/${i.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-raised focus-visible:-outline-offset-2"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{i.title}</span>
                    <span className="block text-sm text-ink-3">{formatDateTime(i.startedAt)}</span>
                  </span>
                  <span className={i.remainingMs > 0 ? 'text-sm text-accent' : 'text-sm tabular-nums text-ink-2'}>
                    {i.remainingMs > 0 ? 'In progress' : `${i.solved} of ${i.total} solved`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No interviews yet">Your results will be kept here so you can compare them later.</EmptyState>
        )}
      </Card>
    </>
  )
}

export function InterviewPage() {
  const { id = '' } = useParams()
  const { data, dataUpdatedAt, isPending, error, refetch } = useInterview(id)
  useTitle(data?.title)
  if (isPending) return <PageSpinner />
  if (!data) {
    if (error instanceof ApiError && error.status === 404) {
      return <EmptyState title="There’s no interview at this address" action={<ButtonLink to="/interviews">Mock interviews</ButtonLink>} />
    }
    return <ErrorState error={error} onRetry={() => void refetch()} />
  }
  return <Interview interview={data} deadline={dataUpdatedAt + data.remainingMs} />
}

function Interview({ interview, deadline }: { interview: InterviewDetail; deadline: number }) {
  const left = useCountdown(deadline)
  const over = left === 0
  const { mutate: finish } = useInterviewActions().finish
  // Seeing the results is what closes an interview that ran out of time.
  useEffect(() => {
    if (over && !interview.finished) finish(interview.id)
  }, [over, interview.finished, interview.id, finish])

  const { problems } = interview
  const solvedAfter = problems.flatMap((p) => p.solvedAfterMs ?? [])
  const solvedFirstTry = problems.filter((p) => p.solvedAfterMs !== null && p.attempts === 1).length
  const totalAttempts = problems.reduce((total, p) => total + p.attempts, 0)
  const summary =
    solvedAfter.length === problems.length
      ? `You solved everything in ${formatMinutes(Math.max(...solvedAfter))}, with ${interview.minutes} minutes available.`
      : `You solved ${solvedAfter.length} of ${problems.length} problems. Review the unsolved ones without the clock, then try the format again.`

  return (
    <>
      <BackLink to="/interviews">Mock interviews</BackLink>
      <PageHeader
        title={interview.title}
        action={over ? <ButtonLink to="/interviews">New interview</ButtonLink> : <FinishButton interview={interview} over={false} />}
      >
        {formatDateTime(interview.startedAt)}
      </PageHeader>
      {over ? (
        <>
          <p className="mb-5 max-w-prose text-lg">{summary}</p>
          <Card title="Interview debrief" className="mb-6">
            <dl className="grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-sm text-ink-3">Problems solved</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums">{solvedAfter.length} of {problems.length}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-3">Solved on first submission</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums">{solvedFirstTry}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-3">Total submissions</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums">{totalAttempts}</dd>
              </div>
            </dl>
            <p className="mt-5 border-t border-line pt-4 text-sm text-ink-2">
              Review each problem below. For a solved problem, explain the approach and its complexity from memory. For an unsolved one, work through the hints and editorial, then solve it again without the timer.
            </p>
          </Card>
        </>
      ) : (
        <p className="mb-6">
          <span className="font-display text-5xl font-semibold tabular-nums tracking-tight" role="timer">
            {formatClock(left)}
          </span>
          <span className="ml-3 text-ink-3">left of {interview.minutes} minutes</span>
        </p>
      )}
      <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel">
        {problems.map((p) => (
          <li key={p.slug} className="flex items-center gap-4 px-5 py-4">
            {p.solvedAfterMs !== null ? (
              <CheckCircle2 size={18} className="shrink-0 text-pass" role="img" aria-label="Solved" />
            ) : over ? (
              <XCircle size={18} className="shrink-0 text-fail" role="img" aria-label="Not solved" />
            ) : (
              <Circle size={18} className="shrink-0 text-ink-3" role="img" aria-label="Not solved yet" />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-medium">{p.title}</p>
              <p className="flex flex-wrap gap-x-3 text-sm text-ink-3">
                <DifficultyBadge value={p.difficulty} />
                <span>
                  {p.solvedAfterMs !== null && `Solved after ${formatMinutes(p.solvedAfterMs)}, `}
                  {plural(p.attempts, 'submission')}
                </span>
              </p>
            </div>
            <ButtonLink to={`/problems/${p.slug}`} size="sm">
              {over ? 'Review' : 'Open'}
            </ButtonLink>
          </li>
        ))}
      </ul>
    </>
  )
}
