import clsx from 'clsx'
import {
  Award,
  BookCheck,
  BookOpen,
  GraduationCap,
  CalendarCheck,
  CalendarDays,
  Check,
  Compass,
  Flame,
  Footprints,
  Languages,
  Layers,
  Library,
  type LucideIcon,
  Mountain,
  Repeat,
  Route,
  Target,
  Timer,
  TrendingUp,
} from 'lucide-react'
import type { Achievement } from '../../../shared/types'
import { formatDate } from '../../lib/format'
import { Meter } from './Progress'

const ICONS: Record<string, LucideIcon> = {
  'first-solve': Check,
  'ten-solved': Footprints,
  'twenty-five-solved': Layers,
  'library-complete': Library,
  'first-medium': TrendingUp,
  'first-hard': Mountain,
  'streak-3': Flame,
  'streak-7': CalendarCheck,
  'streak-30': CalendarDays,
  'first-try': Target,
  persistence: Repeat,
  polyglot: Languages,
  explorer: Compass,
  'topic-complete': BookCheck,
  'plan-complete': Route,
  'interview-passed': Timer,
  'first-lesson': BookOpen,
  'module-complete': GraduationCap,
}

function AchievementIcon({ id, earned }: { id: string; earned: boolean }) {
  const Icon = ICONS[id] ?? Award
  return (
    <span
      aria-hidden
      className={clsx(
        'grid h-10 w-10 shrink-0 place-items-center rounded-lg border',
        earned ? 'border-accent/40 bg-accent/10 text-accent' : 'border-line-strong text-ink-3',
      )}
    >
      <Icon size={19} />
    </span>
  )
}

export const AchievementGrid = ({ items }: { items: Achievement[] }) => (
  <ul className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
    {items.map((a) => (
      <li key={a.id} className="flex gap-3.5">
        <AchievementIcon id={a.id} earned={a.earnedAt !== null} />
        <div className="min-w-0 flex-1">
          <p className={clsx('font-medium', !a.earnedAt && 'text-ink-2')}>{a.title}</p>
          <p className="text-sm text-ink-3">{a.description}</p>
          {a.earnedAt ? (
            <p className="mt-0.5 text-sm text-ink-2">Earned {formatDate(a.earnedAt)}</p>
          ) : (
            a.target > 1 && (
              <div className="mt-2 flex items-center gap-3">
                <div className="flex-1">
                  <Meter value={a.progress} max={a.target} label={`${a.title} progress`} />
                </div>
                <span className="text-sm tabular-nums text-ink-3">
                  {a.progress} / {a.target}
                </span>
              </div>
            )
          )}
        </div>
      </li>
    ))}
  </ul>
)
