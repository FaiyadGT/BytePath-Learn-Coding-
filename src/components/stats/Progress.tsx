import type { ReactNode } from 'react'
import type { Difficulty, SolvedBreakdown } from '../../../shared/types'
import { DifficultyBadge } from '../ui/Badges'
import { CountUp } from './CountUp'

const MARK: Record<Difficulty, string> = { Easy: 'bg-easy-mark', Medium: 'bg-medium-mark', Hard: 'bg-hard-mark' }

export function Meter({ value, max, label, className = 'bg-chart' }: { value: number; max: number; label: string; className?: string }) {
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="h-1.5 overflow-hidden rounded-full bg-line">
      <div className={`h-full rounded-full origin-left animate-grow-across transition-[width] duration-500 ${className}`} style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
    </div>
  )
}

/** "3 of 10 solved" with its bar. */
export const SolvedLine = ({ solved, total, label }: { solved: number; total: number; label: string }) => (
  <div className="mb-5">
    <p className="mb-2 flex items-baseline justify-between text-sm text-ink-3">
      <span>
        <span className="text-2xl font-semibold text-ink">
          <CountUp value={solved} />
        </span>{' '}
        of {total} solved
      </span>
      <span className="tabular-nums">{total ? Math.round((solved / total) * 100) : 0}%</span>
    </p>
    <Meter value={solved} max={total} label={label} />
  </div>
)

export function DifficultyBreakdown({ rows }: { rows: SolvedBreakdown[] }) {
  return (
    <div className="space-y-4">
      {rows.map((r) => (
        <div key={r.difficulty}>
          <div className="mb-1.5 flex justify-between text-sm">
            <DifficultyBadge value={r.difficulty} />
            <span className="tabular-nums text-ink-2">
              {r.solved} <span className="text-ink-3">/ {r.total}</span>
            </span>
          </div>
          <Meter value={r.solved} max={r.total} label={`${r.difficulty} problems solved`} className={MARK[r.difficulty]} />
        </div>
      ))}
    </div>
  )
}

/** Numbers in one divided strip, rather than a row of separate boxes. */
export function StatStrip({ items }: { items: { label: string; value: ReactNode; note?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
      {items.map((s) => (
        <div key={s.label} className="flex flex-col bg-panel px-5 py-4">
          <dt className="text-sm text-ink-3">{s.label}</dt>
          <dd className="mt-1 text-2xl font-semibold">{typeof s.value === 'number' ? <CountUp value={s.value} /> : s.value}</dd>
          {s.note && <dd className="mt-0.5 text-sm text-ink-3">{s.note}</dd>}
        </div>
      ))}
    </dl>
  )
}
