import { Sprout } from 'lucide-react'
import { useDashboard } from '../../api/queries'
import { ButtonLink } from '../ui/Button'

/** Points people who are still learning the basics back to their next lesson before they meet the problem library. */
export function NewcomerNotice() {
  const { data } = useDashboard()
  const next = data?.learning.next
  if (!data || !next || data.stats.solved > 0) return null
  return (
    <aside className="mb-6 flex flex-col gap-4 rounded-lg border border-line-strong bg-panel p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-3">
        <Sprout size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden />
        <div>
          <p className="font-medium">New to programming? Take the lessons first</p>
          <p className="mt-1 max-w-xl text-ink-3">These problems expect you to write a function on your own. The course gets you there, and its last lesson introduces this editor. Already comfortable with functions? Go ahead.</p>
        </div>
      </div>
      <ButtonLink to={`/learn/${next.slug}`}>{data.learning.completed ? 'Continue the course' : 'Start the first lesson'}</ButtonLink>
    </aside>
  )
}
