import { EyeOff, Link2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useProfile } from '../api/progress'
import { AchievementGrid } from '../components/stats/Achievements'
import { Heatmap } from '../components/stats/Heatmap'
import { DifficultyBreakdown, StatStrip } from '../components/stats/Progress'
import { Avatar } from '../components/ui/Avatar'
import { DifficultyBadge } from '../components/ui/Badges'
import { Button, ButtonLink } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState, ErrorState, PageSpinner } from '../components/ui/States'
import { useToast } from '../components/ui/Toast'
import { useTitle } from '../hooks/useBrowser'
import { formatDate, formatPercent, plural, timeAgo } from '../lib/format'

export default function ProfilePage() {
  const { username = '' } = useParams()
  const toast = useToast()
  const { data: profile, isPending, error, refetch } = useProfile(username)
  useTitle(profile?.displayName)

  if (isPending) return <PageSpinner />
  if (!profile) {
    if (error instanceof ApiError && error.status === 404) {
      return <EmptyState title="There’s no public profile at this address">The username may be wrong, or its owner keeps the profile hidden.</EmptyState>
    }
    return <ErrorState error={error} onRetry={() => void refetch()} />
  }
  const { stats, isOwner, isPublic } = profile
  const link = `${window.location.origin}/u/${profile.username}`

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      toast('Link copied')
    } catch {
      toast('Your browser didn’t allow copying. Copy the address from the address bar instead.', 'error')
    }
  }

  return (
    <div className="space-y-6">
      {!isPublic && (
        <p className="flex items-center gap-2.5 rounded-lg border border-line-strong bg-raised px-4 py-3 text-sm text-ink-2">
          <EyeOff size={16} className="shrink-0 text-ink-3" aria-hidden />
          <span>
            Only you can see this page. You can make it public in{' '}
            <Link to="/settings" className="text-ink underline underline-offset-2">
              Settings
            </Link>
            .
          </span>
        </p>
      )}
      <header className="flex flex-wrap items-start gap-x-5 gap-y-4">
        <Avatar username={profile.username} displayName={profile.displayName} className="h-16 w-16 text-2xl" />
        <div className="min-w-0 flex-1 basis-52">
          <h1 className="font-display text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{profile.displayName}</h1>
          <p className="text-ink-3">
            @{profile.username}, joined {formatDate(profile.createdAt)}
          </p>
          {profile.bio && <p className="mt-3 max-w-prose whitespace-pre-line text-ink-2 [overflow-wrap:anywhere]">{profile.bio}</p>}
        </div>
        {isOwner && (
          <div className="flex gap-2">
            {isPublic && (
              <Button icon={<Link2 size={15} aria-hidden />} onClick={() => void copyLink()}>
                Copy link
              </Button>
            )}
            <ButtonLink to="/settings">Edit profile</ButtonLink>
          </div>
        )}
      </header>

      <StatStrip
        items={[
          { label: 'Problems solved', value: stats.solved, note: `of ${stats.totalProblems}` },
          { label: 'Acceptance rate', value: formatPercent(stats.acceptanceRate), note: `of ${plural(stats.submissions, 'submission')}` },
          { label: 'Current streak', value: plural(stats.currentStreak, 'day') },
          { label: 'Longest streak', value: plural(stats.longestStreak, 'day') },
        ]}
      />
      <Card title="Activity">
        <Heatmap days={profile.days} />
      </Card>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card title="Recently solved" flush>
          {profile.recentSolves.length ? (
            <ul className="divide-y divide-line">
              {profile.recentSolves.map((p) => (
                <li key={p.slug}>
                  <Link to={`/problems/${p.slug}`} className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-raised focus-visible:-outline-offset-2">
                    <span className="min-w-0 flex-1 truncate font-medium">{p.title}</span>
                    <DifficultyBadge value={p.difficulty} />
                    <span className="w-24 shrink-0 text-right text-sm text-ink-3">{timeAgo(p.solvedAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nothing solved yet" />
          )}
        </Card>
        <Card title="By difficulty">
          <DifficultyBreakdown rows={stats.breakdown} />
        </Card>
      </div>
      <Card
        title="Achievements"
        action={
          isOwner && (
            <Link to="/achievements" className="text-sm text-ink-3 hover:text-ink">
              View all
            </Link>
          )
        }
      >
        {profile.achievements.length ? (
          <div className="pt-2">
            <AchievementGrid items={profile.achievements} />
          </div>
        ) : (
          <p className="text-ink-3">None earned yet.</p>
        )}
      </Card>
    </div>
  )
}
