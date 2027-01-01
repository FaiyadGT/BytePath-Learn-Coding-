import clsx from 'clsx'

/** One mark per lesson. Finished ones fill in from the left, and the next one pulses. */
export function LessonTrack({ done, total, label }: { done: number; total: number; label: string }) {
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} className="flex gap-1">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="relative h-2.5 min-w-0 flex-1 overflow-hidden rounded-sm bg-line">
          {i < done && <span className="absolute inset-0 origin-left animate-grow-across rounded-sm bg-chart" style={{ animationDelay: `${i * 35}ms` }} />}
          {i === done && <span className={clsx('absolute inset-0 animate-pulse rounded-sm bg-accent')} />}
        </span>
      ))}
    </div>
  )
}
