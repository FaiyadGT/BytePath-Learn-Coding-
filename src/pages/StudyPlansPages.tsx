import { CheckCircle2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useStudyPlan, useStudyPlans } from '../api/collections'
import { ProblemRows } from '../components/problems/ProblemTable'
import { Meter, SolvedLine } from '../components/stats/Progress'
import { ButtonLink } from '../components/ui/Button'
import { BackLink, PageHeader } from '../components/ui/Card'
import { EmptyState, ErrorState, PageSpinner, Skeleton } from '../components/ui/States'
import { useTitle } from '../hooks/useBrowser'
import { plural } from '../lib/format'

export function StudyPlansPage() {
  useTitle('Study plans')
  const { data, isPending, error, refetch } = useStudyPlans()
  return (
    <>
      <PageHeader title="Study plans" action={<ButtonLink to="/interviews">Mock interviews</ButtonLink>}>Problems in an order that builds up. Anything you’ve already solved counts.</PageHeader>
      {isPending ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2" role="status" aria-label="Loading study plans">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-52" />
          ))}
        </div>
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.map((plan) => (
            <li key={plan.slug} className="relative flex flex-col rounded-lg border border-line bg-panel p-5 transition-colors focus-within:border-line-strong hover:border-line-strong">
              <p className="text-sm text-ink-3">
                {plan.level}, {plural(plan.stageCount, 'stage')}
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold tracking-tight">
                <Link to={`/study-plans/${plan.slug}`} className="after:absolute after:inset-0 after:rounded-lg">
                  {plan.title}
                </Link>
              </h2>
              <p className="mt-2 text-ink-2">{plan.summary}</p>
              <div className="mt-auto pt-6">
                <p className="mb-2 flex justify-between gap-4 text-sm">
                  <span className="shrink-0 tabular-nums text-ink-2">
                    {plan.solved} of {plan.total} solved
                  </span>
                  <span className="truncate text-ink-3">{plan.next ? `Next: ${plan.next.title}` : 'Complete'}</span>
                </p>
                <Meter value={plan.solved} max={plan.total} label={`${plan.title} progress`} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export function StudyPlanPage() {
  const { slug = '' } = useParams()
  const { data: plan, isPending, error, refetch } = useStudyPlan(slug)
  useTitle(plan?.title)

  if (isPending) return <PageSpinner />
  if (!plan) {
    if (error instanceof ApiError && error.status === 404) {
      return <EmptyState title="There’s no study plan at this address" action={<ButtonLink to="/study-plans">All study plans</ButtonLink>} />
    }
    return <ErrorState error={error} onRetry={() => void refetch()} />
  }

  return (
    <>
      <BackLink to="/study-plans">Study plans</BackLink>
      <PageHeader
        title={plan.title}
        action={
          plan.next && (
            <ButtonLink to={`/problems/${plan.next.slug}`} variant="primary">
              {plan.solved ? 'Continue with' : 'Start with'} {plan.next.title}
            </ButtonLink>
          )
        }
      >
        {plan.summary}
      </PageHeader>
      <div className="max-w-sm">
        <SolvedLine solved={plan.solved} total={plan.total} label={`${plan.title} progress`} />
      </div>

      <ol className="mt-4 space-y-8">
        {plan.stages.map((stage, i) => {
          const solved = stage.problems.filter((p) => p.status === 'solved').length
          const done = solved === stage.problems.length
          return (
            <li key={stage.title}>
              <div className="mb-3 flex items-end justify-between gap-6">
                <div>
                  <h2 className="text-lg font-semibold">
                    {i + 1}. {stage.title}
                  </h2>
                  <p className="text-ink-3">{stage.goal}</p>
                </div>
                <p className="flex shrink-0 items-center gap-1.5 text-sm tabular-nums text-ink-2">
                  {done && <CheckCircle2 size={15} className="text-pass" aria-hidden />}
                  {solved} / {stage.problems.length}
                  <span className="sr-only"> solved</span>
                </p>
              </div>
              <div className="overflow-hidden rounded-lg border border-line bg-panel">
                <ProblemRows problems={stage.problems} />
              </div>
            </li>
          )
        })}
      </ol>
    </>
  )
}
