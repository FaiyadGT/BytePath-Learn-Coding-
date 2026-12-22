import { useAchievements } from '../api/progress'
import { AchievementGrid } from '../components/stats/Achievements'
import { ButtonLink } from '../components/ui/Button'
import { Card, PageHeader } from '../components/ui/Card'
import { ErrorState, PageSpinner } from '../components/ui/States'
import { useUser } from '../hooks/useAuth'
import { useTitle } from '../hooks/useBrowser'

export default function AchievementsPage() {
  useTitle('Achievements')
  const user = useUser()
  const { data, isPending, error, refetch } = useAchievements()
  if (isPending) return <PageSpinner />
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  const earned = data.filter((a) => a.earnedAt).sort((a, b) => b.earnedAt!.localeCompare(a.earnedAt!))
  // Closest to done first.
  const open = data.filter((a) => !a.earnedAt).sort((a, b) => b.progress / b.target - a.progress / a.target)
  return (
    <>
      <PageHeader title="Achievements" action={<ButtonLink to={`/u/${user.username}`}>My profile</ButtonLink>}>
        {earned.length} of {data.length} earned
      </PageHeader>
      <div className="space-y-6">
        {earned.length > 0 && (
          <Card title="Earned">
            <div className="pt-2">
              <AchievementGrid items={earned} />
            </div>
          </Card>
        )}
        {open.length > 0 && (
          <Card title="Still to earn">
            <div className="pt-2">
              <AchievementGrid items={open} />
            </div>
          </Card>
        )}
      </div>
    </>
  )
}
