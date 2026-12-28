import { Award, BookOpenCheck, CheckCircle2, Flame, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { type ActivityItem, type CoreStats, type DashboardData, LANGUAGE_LABELS } from '../../shared/types'
import { useDashboard } from '../api/queries'
import { finishedLessonToday, PathCard, TodayCard } from '../components/learn/BeginnerDashboard'
import { DifficultyBreakdown, SolvedLine, StatStrip } from '../components/stats/Progress'
import { DifficultyBadge, StatusIcon, VerdictLabel } from '../components/ui/Badges'
import { ButtonLink } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States'
import { useUser } from '../hooks/useAuth'
import { storage, useTitle } from '../hooks/useBrowser'
import { ContinueCard } from './LearnPage'
import { formatPercent, plural, timeAgo } from '../lib/format'

function greeting(): string {
  const hour = new Date().getHours()
  return hour < 5 ? 'Up late' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
}

function streakMessage(s: CoreStats): string {
  if (!s.solved) return 'Solve your first problem to start a streak.'
  if (!s.currentStreak) return 'Solve a problem today to start a new streak.'
  return s.activeToday ? 'You’ve already kept your streak going today.' : 'Solve a problem today to keep your streak.'
}

/** Problems solved before the dashboard switches from lessons to practice. */
const SETTLED_IN = 3

const ROW = 'flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-raised focus-visible:-outline-offset-2'

export default function DashboardPage() {
  useTitle('Dashboard')
  const user = useUser()
  const { data, isPending, error, refetch } = useDashboard()
  const fullKey = `bytepath:full-dashboard:${user.id}`
  const [full, setFull] = useState(() => storage.get(fullKey) === 'yes')

  if (isPending) return <DashboardSkeleton />
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  const { stats, daily, dueReviews, recommended, recentSubmissions, activity, learning } = data

  // Streaks and acceptance rates mean little before someone has found their feet.
  if (!full && learning.next && stats.solved < SETTLED_IN) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">
            {greeting()}, {user.displayName}
          </h1>
          <p className="mt-1 text-ink-3">
            {finishedLessonToday(activity)
              ? 'You finished a lesson today. The next one is here whenever you want it.'
              : learning.completed
                ? 'One lesson at a time. Here’s your next step.'
                : 'Welcome. Start here, and don’t worry about the rest of the site yet.'}
          </p>
        </div>
        <TodayCard next={learning.next} first={!learning.completed} />
        <DueReviews problems={dueReviews} />
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <PathCard
            learning={learning}
            onShowAll={() => {
              storage.set(fullKey, 'yes')
              setFull(true)
            }}
          />
          <ActivityCard activity={activity} />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">
            {greeting()}, {user.displayName}
          </h1>
          <p className="mt-1 text-ink-3">{streakMessage(stats)}</p>
        </div>
        <div className="flex items-center gap-2.5" title={`Longest streak: ${plural(stats.longestStreak, 'day')}`}>
          <Flame size={20} className={stats.activeToday ? 'text-accent' : 'text-ink-3'} aria-hidden />
          <span className="font-semibold">{plural(stats.currentStreak, 'day')} streak</span>
        </div>
      </div>

      <ContinueCard learning={learning} compact />

      <DueReviews problems={dueReviews} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="flex flex-col [&>div]:flex [&>div]:flex-1 [&>div]:flex-col">
          <p className="text-sm text-ink-3">Daily challenge</p>
          <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight">{daily.title}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-3">
            <DifficultyBadge value={daily.difficulty} />
            <span>{daily.topics.map((t) => t.name).join(', ')}</span>
            {daily.status === 'solved' && (
              <span className="inline-flex items-center gap-1.5 text-pass">
                <CheckCircle2 size={15} aria-hidden /> Solved
              </span>
            )}
          </div>
          <div className="mt-auto pt-8">
            <ButtonLink to={`/problems/${daily.slug}`} variant={daily.status === 'solved' ? 'secondary' : 'primary'}>
              {{ todo: 'Start solving', attempted: 'Continue solving', solved: 'Open problem' }[daily.status]}
            </ButtonLink>
          </div>
        </Card>

        <Card title="Progress">
          <SolvedLine solved={stats.solved} total={stats.totalProblems} label="All problems solved" />
          <DifficultyBreakdown rows={stats.breakdown} />
        </Card>
      </div>

      <StatStrip
        items={[
          { label: 'Problems solved', value: stats.solved },
          { label: 'Submissions', value: stats.submissions.toLocaleString('en') },
          { label: 'Acceptance rate', value: formatPercent(stats.acceptanceRate) },
          { label: 'Longest streak', value: plural(stats.longestStreak, 'day') },
        ]}
      />

      <Card title="Recommended for you" flush action={<Link to="/problems" className="text-sm text-ink-3 hover:text-ink">All problems</Link>}>
        {recommended.length ? (
          <ul className="divide-y divide-line">
            {recommended.map((p) => (
              <li key={p.slug}>
                <Link to={`/problems/${p.slug}`} className={ROW}>
                  <span className="flex min-w-0 items-center gap-3">
                    <StatusIcon status={p.status} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{p.title}</span>
                      <span className="block truncate text-sm text-ink-3">{p.reason}</span>
                    </span>
                  </span>
                  <DifficultyBadge value={p.difficulty} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="You’ve solved every problem">That’s the whole library. Revisit one in another language.</EmptyState>
        )}
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card title="Recent submissions" flush action={recentSubmissions.length > 0 && <Link to="/submissions" className="text-sm text-ink-3 hover:text-ink">View all</Link>}>
          {recentSubmissions.length ? (
            <ul className="divide-y divide-line">
              {recentSubmissions.map((s) => (
                <li key={s.id}>
                  <Link to={`/submissions/${s.id}`} className={ROW}>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{s.problem.title}</span>
                      <span className="block text-sm text-ink-3">
                        {LANGUAGE_LABELS[s.language]}, {timeAgo(s.createdAt)}
                      </span>
                    </span>
                    <VerdictLabel verdict={s.verdict} className="shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No submissions yet">Your latest attempts will be listed here.</EmptyState>
          )}
        </Card>

        <ActivityCard activity={activity} />
      </div>
    </div>
  )
}

function DueReviews({ problems }: { problems: DashboardData['dueReviews'] }) {
  if (!problems.length) return null
  return (
    <Card title="Ready for a quick review" flush>
      <p className="px-5 py-3 text-sm text-ink-3">Solved problems return after a day, then wait longer after each successful review.</p>
      <ul className="divide-y divide-line">
        {problems.map((problem) => (
          <li key={problem.slug}>
            <Link to={`/problems/${problem.slug}`} className={ROW}>
              <span className="min-w-0 truncate font-medium">{problem.title}</span>
              <span className="shrink-0 text-sm text-accent">Review now</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function ActivityCard({ activity }: { activity: ActivityItem[] }) {
  return (
    <Card title="Activity" flush action={<Link to="/achievements" className="text-sm text-ink-3 hover:text-ink">Achievements</Link>}>
      <ul className="divide-y divide-line">
        {activity.map((a) => (
          <ActivityRow key={a.type + a.createdAt + (a.achievement?.id ?? a.lesson?.slug ?? '')} item={a} />
        ))}
      </ul>
    </Card>
  )
}

function ActivityRow({ item }: { item: ActivityItem }) {
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      {item.problem ? (
        <CheckCircle2 size={16} className="shrink-0 text-pass" aria-hidden />
      ) : item.lesson ? (
        <BookOpenCheck size={16} className="shrink-0 text-pass" aria-hidden />
      ) : item.achievement ? (
        <Award size={16} className="shrink-0 text-accent" aria-hidden />
      ) : (
        <UserPlus size={16} className="shrink-0 text-ink-3" aria-hidden />
      )}
      <span className="min-w-0 flex-1 truncate">
        {item.problem ? (
          <>
            Solved{' '}
            <Link to={`/problems/${item.problem.slug}`} className="font-medium hover:underline">
              {item.problem.title}
            </Link>
          </>
        ) : item.lesson ? (
          <>
            Finished the lesson{' '}
            <Link to={`/learn/${item.lesson.slug}`} className="font-medium hover:underline">
              {item.lesson.title}
            </Link>
          </>
        ) : item.achievement ? (
          <>
            Earned <span className="font-medium">{item.achievement.title}</span>
          </>
        ) : (
          'Joined Bytepath'
        )}
      </span>
      <span className="shrink-0 text-sm text-ink-3">{timeAgo(item.createdAt)}</span>
    </li>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard">
      <Skeleton className="h-14 w-72" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
      <Skeleton className="h-24" />
      <Skeleton className="h-64" />
    </div>
  )
}
