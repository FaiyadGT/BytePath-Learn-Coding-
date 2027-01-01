import { useQuery } from '@tanstack/react-query'
import type { AdminLessons } from '../../../shared/types'
import { api } from '../../api/client'
import { plural } from '../../lib/format'
import { EmptyState, ErrorState, SkeletonRows } from '../ui/States'

const NUMBERS = ['Started', 'Finished', 'On it now', 'Stopped here', 'Avg. time', 'Tries to solve']

/** Where learners are in the course, and which lessons they leave at. */
export function LessonFunnel() {
  const { data, isPending, error, refetch } = useQuery({ queryKey: ['admin', 'lessons'], queryFn: ({ signal }) => api<AdminLessons>('/admin/lessons', { signal }) })
  if (isPending) return <SkeletonRows count={8} className="h-12" />
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />

  const reached = data.lessons.filter((l) => l.started || l.here)
  const stopped = data.lessons.reduce((sum, l) => sum + l.stopped, 0)
  const worst = data.lessons.reduce((a, b) => (b.stopped > a.stopped ? b : a), data.lessons[0]!)
  const notReached = data.lessons.length - reached.length
  if (!reached.length) return <EmptyState title="No learners yet">Admin accounts are left out of these numbers.</EmptyState>

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-line bg-panel p-5">
        {stopped ? (
          <>
            <p className="font-medium">
              Look at “{worst.title}” first
            </p>
            <p className="mt-1 max-w-prose text-ink-3">
              {plural(worst.stopped, 'person', 'people')} stopped there, out of {stopped} who stopped anywhere.
            </p>
          </>
        ) : (
          <p className="font-medium">Nobody has gone quiet yet</p>
        )}
        <p className="mt-2 max-w-prose text-sm text-ink-3">
          “Stopped” means no activity for {data.quietDays} days with that lesson still to finish. Admin accounts are left out.
        </p>
      </div>
      <div className="overflow-x-auto rounded-lg border border-line bg-panel" tabIndex={0} role="region" aria-label="Lessons">
        <table className="w-full min-w-[820px] text-left">
          <thead className="border-b border-line text-sm text-ink-3">
            <tr>
              <th scope="col" className="px-4 py-3 font-normal">
                Lesson
              </th>
              {NUMBERS.map((h) => (
                <th key={h} scope="col" className="whitespace-nowrap px-4 py-3 text-right font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line tabular-nums">
            {reached.map((l) => (
              <tr key={l.slug}>
                <td className="px-4 py-3">
                  <p className="font-medium">{l.title}</p>
                  <p className="text-sm text-ink-3">{l.module}</p>
                </td>
                <td className="px-4 py-3 text-right">{l.started}</td>
                <td className="px-4 py-3 text-right">{l.completed}</td>
                <td className="px-4 py-3 text-right">{l.here - l.stopped}</td>
                <td className={l.stopped ? 'px-4 py-3 text-right font-semibold text-medium' : 'px-4 py-3 text-right text-ink-3'}>{l.stopped}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right text-ink-2">{l.averageMinutes === null ? '–' : `${Math.max(1, Math.round(l.averageMinutes))} min`}</td>
                <td className="px-4 py-3 text-right text-ink-2">{l.averageTries === null ? '–' : l.averageTries.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {notReached > 0 && <p className="text-sm text-ink-3">Nobody has reached the other {plural(notReached, 'lesson')} yet.</p>}
    </div>
  )
}
