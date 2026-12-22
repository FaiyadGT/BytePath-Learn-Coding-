import clsx from 'clsx'
import { Command } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <Link to="/" aria-label="Bytepath home" className={clsx('inline-flex items-center gap-2 rounded-md', className)}>
      <span className="grid h-7 w-7 place-items-center rounded-md bg-accent text-accent-ink">
        <Command size={16} strokeWidth={2.4} aria-hidden />
      </span>
      {!compact && <span className="font-display text-lg font-bold tracking-tight">Bytepath</span>}
    </Link>
  )
}
