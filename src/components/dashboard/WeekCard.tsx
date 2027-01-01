import clsx from 'clsx'
import type { DashboardData } from '../../../shared/types'
import { plural } from '../../lib/format'
import { Card } from '../ui/Card'

/** The day names are for calendar days, so the time zone must not move them. */
const dayName = (date: string, weekday: 'narrow' | 'long') => new Intl.DateTimeFormat('en', { weekday, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))

/** The last seven days of study, with a bar for each day's time. */
export function WeekCard({ week }: { week: DashboardData['week'] }) {
  const minutes = week.reduce((sum, d) => sum + d.minutes, 0)
  const finished = week.reduce((sum, d) => sum + d.finished, 0)
  const activeDays = week.filter((d) => d.minutes || d.finished).length
  const most = Math.max(15, ...week.map((d) => d.minutes))
  const today = week.at(-1)!
  return (
    <Card title="Your last 7 days" className="flex flex-col [&>div:last-child]:flex [&>div:last-child]:flex-1 [&>div:last-child]:flex-col" action={activeDays > 0 && <span className="text-sm text-ink-3">{plural(activeDays, 'active day')}</span>}>
      <ol className="flex min-h-36 flex-1 items-stretch gap-2">
        {week.map((d, i) => {
          const active = d.minutes > 0 || d.finished > 0
          return (
            <li key={d.date} className="group flex flex-1 flex-col items-center gap-2" title={`${dayName(d.date, 'long')}: ${plural(d.minutes, 'minute')}, ${d.finished} finished`}>
              <span className="sr-only">
                {dayName(d.date, 'long')}: {plural(d.minutes, 'minute')} studied, {plural(d.finished, 'lesson or problem', 'lessons or problems')} finished
              </span>
              <span className="flex w-full flex-1 items-end rounded-md bg-raised" aria-hidden>
                <span
                  className={clsx('w-full origin-bottom animate-grow-up rounded-md transition-[filter] group-hover:brightness-125', active ? (d === today ? 'bg-accent' : 'bg-chart') : 'bg-transparent')}
                  style={{ height: active ? `${Math.max(8, (d.minutes / most) * 100)}%` : 0, animationDelay: `${i * 60}ms` }}
                />
              </span>
              <span className={clsx('text-sm', d === today ? 'font-semibold text-ink' : 'text-ink-3')} aria-hidden>
                {dayName(d.date, 'narrow')}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="mt-4 text-sm text-ink-3">
        {activeDays ? `${plural(minutes, 'minute')} in lessons, and ${plural(finished, 'lesson or problem', 'lessons or problems')} finished.` : 'Nothing yet. Open a lesson and today’s bar starts to grow.'}
      </p>
    </Card>
  )
}
