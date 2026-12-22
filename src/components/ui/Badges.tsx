import clsx from 'clsx'
import { AlertCircle, CheckCircle2, Circle, CircleDot, Clock, XCircle } from 'lucide-react'
import type { Difficulty, ProblemStatus, Verdict } from '../../../shared/types'

const DIFFICULTY: Record<Difficulty, string> = { Easy: 'text-easy', Medium: 'text-medium', Hard: 'text-hard' }

export const DifficultyBadge = ({ value, className }: { value: Difficulty; className?: string }) => (
  <span className={clsx('text-sm font-medium', DIFFICULTY[value], className)}>{value}</span>
)

const STATUS = {
  solved: { label: 'Solved', icon: CheckCircle2, color: 'text-pass' },
  attempted: { label: 'Attempted', icon: CircleDot, color: 'text-medium' },
  todo: { label: 'Not started', icon: Circle, color: 'text-line-strong' },
}

export function StatusIcon({ status }: { status: ProblemStatus }) {
  const { label, icon: Icon, color } = STATUS[status]
  return <Icon size={16} role="img" aria-label={label} className={clsx('shrink-0', color)} />
}

export const verdictColor = (verdict: Verdict) => (verdict === 'Accepted' ? 'text-pass' : 'text-fail')

export function VerdictLabel({ verdict, className }: { verdict: Verdict; className?: string }) {
  const Icon =
    verdict === 'Accepted' ? CheckCircle2 : verdict === 'Time Limit Exceeded' ? Clock : verdict === 'Compilation Error' ? AlertCircle : XCircle
  return (
    <span className={clsx('inline-flex items-center gap-1.5 text-sm font-medium', verdictColor(verdict), className)}>
      <Icon size={15} aria-hidden className="shrink-0" />
      {verdict}
    </span>
  )
}
