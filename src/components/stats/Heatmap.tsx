import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import type { DayActivity } from '../../../shared/types'
import { formatDay, plural } from '../../lib/format'

/** One hue, evenly stepped in lightness; checked against the panel colour. */
const LEVELS = ['bg-line', 'bg-[#3d5019]', 'bg-[#5f7d26]', 'bg-[#8fb83a]', 'bg-accent']
const level = (n: number) => (n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4)

/** A year of submissions, one column per week. `days` starts on a Sunday. */
export function Heatmap({ days }: { days: DayActivity[] }) {
  const [active, setActive] = useState<DayActivity | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  // On small screens the year doesn't fit, and the recent end is the interesting one.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth
  }, [])

  const busy = days.filter((d) => d.submissions > 0)
  const total = busy.reduce((sum, d) => sum + d.submissions, 0)
  const weeks = Math.ceil(days.length / 7)
  const columns = { gridTemplateColumns: `repeat(${weeks}, minmax(11px, 1fr))` }
  // A month is named above the week that contains its first day.
  const months = days.flatMap((d, i) => {
    const week = Math.floor(i / 7)
    return d.date.endsWith('-01') && week < weeks - 1 ? [{ date: d.date, week }] : []
  })

  return (
    <figure>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm">
        <p className="text-ink-2">
          {active
            ? `${formatDay(active.date)}: ${plural(active.submissions, 'submission')}${active.solved ? `, ${plural(active.solved, 'problem')} solved` : ''}`
            : `${plural(total, 'submission')} on ${plural(busy.length, 'day')} in the past year`}
        </p>
        <p className="flex items-center gap-1 text-xs text-ink-3" aria-hidden>
          <span className="mr-1">Fewer</span>
          {LEVELS.map((color) => (
            <span key={color} className={clsx('h-2.5 w-2.5 rounded-sm', color)} />
          ))}
          <span className="ml-1">More</span>
        </p>
      </div>
      <div ref={scroller} className="overflow-x-auto pb-1" aria-hidden>
        <div className="grid min-w-fit grid-cols-[28px_minmax(0,1fr)] text-xs text-ink-3">
          <span />
          <div className="grid h-5 gap-[3px]" style={columns}>
            {months.map((m) => (
              <span key={m.date} className="row-start-1 w-0 whitespace-nowrap" style={{ gridColumnStart: m.week + 1 }}>
                {formatDay(m.date).split(' ')[0]}
              </span>
            ))}
          </div>
          <div className="grid grid-rows-7 gap-[3px]">
            {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((name, i) => (
              <span key={i} className="flex h-0 items-center self-center">
                {name}
              </span>
            ))}
          </div>
          <div className="grid grid-flow-col grid-rows-7 gap-[3px] py-px" style={columns} onPointerLeave={() => setActive(null)}>
            {days.map((d) => (
              <span
                key={d.date}
                onPointerEnter={() => setActive(d)}
                className={clsx('aspect-square rounded-sm', LEVELS[level(d.submissions)], active === d && 'ring-1 ring-ink')}
              />
            ))}
          </div>
        </div>
      </div>
      {busy.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-ink-3 hover:text-ink">Show as table</summary>
          <div className="mt-2 max-h-60 overflow-auto">
            <table className="w-full text-left tabular-nums">
              <thead className="text-ink-3">
                <tr>
                  <th className="py-1 font-normal">Day</th>
                  <th className="py-1 text-right font-normal">Submissions</th>
                  <th className="py-1 text-right font-normal">Solved</th>
                </tr>
              </thead>
              <tbody>
                {[...busy].reverse().map((d) => (
                  <tr key={d.date} className="border-t border-line">
                    <td className="py-1">{formatDay(d.date)}</td>
                    <td className="py-1 text-right">{d.submissions}</td>
                    <td className="py-1 text-right">{d.solved}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  )
}
