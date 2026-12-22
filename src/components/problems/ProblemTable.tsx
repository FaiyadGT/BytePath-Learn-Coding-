import clsx from 'clsx'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ProblemSummary } from '../../../shared/types'
import { formatPercent } from '../../lib/format'
import { DifficultyBadge, StatusIcon } from '../ui/Badges'
import { BookmarkButton } from './BookmarkButton'

const COLUMNS =
  'grid grid-cols-[20px_minmax(0,1fr)_64px_32px] items-center gap-x-3 pl-4 pr-2 md:grid-cols-[20px_minmax(0,1fr)_minmax(0,220px)_72px_88px_32px] md:gap-x-4'

export const ProblemTableHead = () => (
  <div className={clsx(COLUMNS, 'h-10 border-b border-line text-sm text-ink-3')} aria-hidden>
    <span />
    <span>Title</span>
    <span className="hidden md:block">Topics</span>
    <span>Difficulty</span>
    <span className="hidden text-right md:block">Acceptance</span>
    <span />
  </div>
)

/** `action` replaces the bookmark button at the end of each row. */
export function ProblemRows({ problems, action, className }: { problems: ProblemSummary[]; action?: (p: ProblemSummary) => ReactNode; className?: string }) {
  return (
    <ul className={clsx('divide-y divide-line', className)}>
      {problems.map((p) => (
        <li key={p.slug} className={clsx(COLUMNS, 'relative min-h-12 py-2 transition-colors focus-within:bg-raised hover:bg-raised')}>
          <StatusIcon status={p.status} />
          {/* The link covers the whole row; the button at the end sits above it. */}
          <Link to={`/problems/${p.slug}`} className="font-medium after:absolute after:inset-0">
            <span className="mr-2 inline-block tabular-nums text-ink-3">{p.number}.</span>
            {p.title}
          </Link>
          <span className="hidden truncate text-sm text-ink-3 md:block">{p.topics.map((t) => t.name).join(', ')}</span>
          <DifficultyBadge value={p.difficulty} />
          <span className="hidden text-right text-sm tabular-nums text-ink-2 md:block" title={p.acceptanceRate === null ? 'No submissions yet' : undefined}>
            {formatPercent(p.acceptanceRate)}
          </span>
          <span className="relative z-10">{action ? action(p) : <BookmarkButton problem={p} />}</span>
        </li>
      ))}
    </ul>
  )
}
