import clsx from 'clsx'
import { useState } from 'react'
import type { DayActivity } from '../../../shared/types'
import { formatDay, plural } from '../../lib/format'

const HEIGHT = 140

/** The next "round" axis maximum that leaves whole-number gridlines. */
function axisMax(max: number): number {
  for (const m of [2, 4, 10, 20, 50, 100, 200, 500]) if (max <= m) return m
  return Math.ceil(max / 1000) * 1000
}

const RANGES = { '30 days': 30, '90 days': 90, '12 months': null } as const
type Range = keyof typeof RANGES

/** Calendar weeks, each named after its first day. `days` starts on a Sunday. */
function byWeek(days: DayActivity[]): DayActivity[] {
  const weeks: DayActivity[] = []
  days.forEach((d, i) => {
    if (i % 7 === 0) weeks.push({ ...d })
    else {
      const week = weeks.at(-1)!
      week.solved += d.solved
      week.submissions += d.submissions
    }
  })
  return weeks
}

/** Problems solved per day, or per week over a whole year. */
export function SolvedChart({ days: year }: { days: DayActivity[] }) {
  const [range, setRange] = useState<Range>('30 days')
  const [active, setActive] = useState<number | null>(null)
  const count = RANGES[range]
  const days = count ? year.slice(-count) : byWeek(year)
  const label = (d: DayActivity) => (count ? formatDay(d.date) : `Week of ${formatDay(d.date)}`)
  const top = axisMax(Math.max(...days.map((d) => d.solved)))
  const day = active === null ? null : days[active]!

  return (
    <figure>
      <div className="mb-6 flex w-fit gap-1 rounded-md border border-line p-1" role="group" aria-label="Period">
        {(Object.keys(RANGES) as Range[]).map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={r === range}
            onClick={() => setRange(r)}
            className={clsx('rounded px-2.5 py-1 text-sm transition-colors', r === range ? 'bg-hover text-ink' : 'text-ink-3 hover:text-ink')}
          >
            {r}
          </button>
        ))}
      </div>
      <div className="flex gap-3">
        <div className="relative w-5 shrink-0 text-right text-xs tabular-nums text-ink-3" style={{ height: HEIGHT }} aria-hidden>
          {[top, top / 2, 0].map((tick, i) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: (i * HEIGHT) / 2 }}>
              {tick}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height: HEIGHT }} aria-hidden>
            {[0, 1, 2].map((i) => (
              <div key={i} className="absolute inset-x-0 h-px bg-line" style={{ top: (i * HEIGHT) / 2 }} />
            ))}
          </div>
          <div className="relative flex" style={{ height: HEIGHT }} onPointerLeave={() => setActive(null)} aria-hidden>
            {days.map((d, i) => (
              // The whole column is the hover target, not just the bar.
              <div key={d.date} className="flex h-full flex-1 items-end justify-center px-px hover:bg-raised" onPointerEnter={() => setActive(i)}>
                {d.solved > 0 && <div className="w-full max-w-4 rounded-t bg-chart" style={{ height: `${(d.solved / top) * 100}%` }} />}
              </div>
            ))}
          </div>
          {day && (
            <div
              className="pointer-events-none absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-md border border-line-strong bg-raised px-3 py-2 text-sm shadow-xl"
              style={{
                left: `${((active! + 0.5) / days.length) * 100}%`,
                transform: `translateX(-${(active! / (days.length - 1)) * 100}%)`,
              }}
            >
              <p className="font-medium">{plural(day.solved, 'problem')} solved</p>
              <p className="text-ink-3">
                {label(day)}, {plural(day.submissions, 'submission')}
              </p>
            </div>
          )}
          <div className="mt-2 flex justify-between text-xs text-ink-3" aria-hidden>
            <span>{formatDay(days[0]!.date)}</span>
            <span>{formatDay(days[Math.floor(days.length / 2)]!.date)}</span>
            <span>{count ? 'Today' : 'This week'}</span>
          </div>
        </div>
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-ink-3 hover:text-ink">Show as table</summary>
        <div className="mt-2 max-h-60 overflow-auto">
          <table className="w-full text-left tabular-nums">
            <thead className="text-ink-3">
              <tr>
                <th className="py-1 font-normal">{count ? 'Day' : 'Week of'}</th>
                <th className="py-1 text-right font-normal">Solved</th>
                <th className="py-1 text-right font-normal">Submissions</th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.date} className="border-t border-line">
                  <td className="py-1">{formatDay(d.date)}</td>
                  <td className="py-1 text-right">{d.solved}</td>
                  <td className="py-1 text-right">{d.submissions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}
