import { Link } from 'react-router-dom'
import { type DayActivity, LANGUAGE_LABELS } from '../../shared/types'
import { useStatistics } from '../api/queries'
import { Heatmap } from '../components/stats/Heatmap'
import { DifficultyBreakdown, Meter, StatStrip } from '../components/stats/Progress'
import { SolvedChart } from '../components/stats/SolvedChart'
import { ButtonLink } from '../components/ui/Button'
import { Card, PageHeader } from '../components/ui/Card'
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States'
import { useTitle } from '../hooks/useBrowser'
import { formatPercent, plural } from '../lib/format'

function CountBars({ rows, total }: { rows: { label: string; count: number }[]; total: number }) {
  return (
    <ul className="space-y-4">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="mb-1.5 flex justify-between text-sm">
            <span>{r.label}</span>
            <span className="tabular-nums text-ink-2">{r.count}</span>
          </div>
          <Meter value={r.count} max={total} label={r.label} />
        </li>
      ))}
    </ul>
  )
}

const Fact = ({ value, label }: { value: string | number; label: string }) => (
  <div className="flex flex-col-reverse">
    <dt className="text-sm text-ink-3">{label}</dt>
    <dd className="text-xl font-semibold">{value}</dd>
  </div>
)

/** `days` starts on a Sunday. */
function busiestWeekday(days: DayActivity[]): string {
  const totals = [0, 0, 0, 0, 0, 0, 0]
  days.forEach((d, i) => (totals[i % 7]! += d.submissions))
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][totals.indexOf(Math.max(...totals))]!
}

export default function StatisticsPage() {
  useTitle('Statistics')
  const { data, isPending, error, refetch } = useStatistics()

  if (isPending) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading statistics">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-24" />
        <Skeleton className="h-64" />
      </div>
    )
  }
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  const { stats, days, solving, verdicts, languages, topics } = data

  return (
    <>
      <PageHeader title="Statistics" action={<ButtonLink to="/achievements">Achievements</ButtonLink>} />
      <div className="space-y-6">
        <StatStrip
          items={[
            { label: 'Problems solved', value: stats.solved, note: `of ${stats.totalProblems}` },
            { label: 'Acceptance rate', value: formatPercent(stats.acceptanceRate), note: `${stats.accepted} of ${plural(stats.submissions, 'submission')}` },
            { label: 'Current streak', value: plural(stats.currentStreak, 'day') },
            { label: 'Longest streak', value: plural(stats.longestStreak, 'day') },
          ]}
        />

        {stats.submissions === 0 ? (
          <Card>
            <EmptyState title="Your charts start with your first submission" action={<ButtonLink to="/problems" variant="primary">Find a problem</ButtonLink>}>
              Everything on this page comes from the solutions you submit.
            </EmptyState>
          </Card>
        ) : (
          <>
            <Card title="Activity">
              <Heatmap days={days} />
            </Card>
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
              <Card title="Problems solved" className="!overflow-visible">
                <SolvedChart days={days} />
              </Card>
              <Card title="How you solve">
                {solving ? (
                  <dl className="space-y-5">
                    <Fact value={`${solving.firstTry}%`} label="solved with the first submission" />
                    <Fact value={solving.averageSubmissions} label="submissions per solved problem, on average" />
                    <Fact value={busiestWeekday(days)} label="is when you submit most" />
                  </dl>
                ) : (
                  <p className="text-ink-3">Appears once you’ve solved a problem.</p>
                )}
              </Card>
            </div>
            <div className="grid items-start gap-6 lg:grid-cols-3">
              <Card title="By difficulty">
                <DifficultyBreakdown rows={stats.breakdown} />
              </Card>
              <Card title="Submission results">
                <CountBars rows={verdicts.map((v) => ({ label: v.verdict, count: v.count }))} total={stats.submissions} />
              </Card>
              <Card title="Languages">
                <CountBars rows={languages.map((l) => ({ label: LANGUAGE_LABELS[l.language], count: l.count }))} total={stats.submissions} />
              </Card>
            </div>
          </>
        )}

        <Card title="By topic">
          <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {topics.map((t) => (
              <li key={t.slug}>
                <div className="mb-1.5 flex justify-between gap-3 text-sm">
                  <Link to={`/topics/${t.slug}`} className="hover:underline">
                    {t.name}
                  </Link>
                  <span className="tabular-nums text-ink-2">
                    {t.solved} <span className="text-ink-3">/ {t.total}</span>
                  </span>
                </div>
                <Meter value={t.solved} max={t.total} label={`${t.name} problems solved`} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}
