import clsx from 'clsx'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** A titled section on the panel surface. `flush` lets rows run edge to edge. */
export function Card({
  title,
  action,
  flush = false,
  className,
  children,
}: {
  title?: string
  action?: ReactNode
  flush?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <section className={clsx('min-w-0 overflow-hidden rounded-lg border border-line bg-panel', className)}>
      {title && (
        <div className={clsx('flex min-h-12 items-center justify-between gap-3 px-5', flush && 'border-b border-line')}>
          <h2 className="font-semibold">{title}</h2>
          {action}
        </div>
      )}
      <div className={clsx(!flush && (title ? 'px-5 pb-5 pt-1' : 'p-5'))}>{children}</div>
    </section>
  )
}

export const BackLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="mb-3 inline-flex items-center gap-1.5 text-sm text-ink-3 hover:text-ink">
    <ArrowLeft size={14} aria-hidden /> {children}
  </Link>
)

export function PageHeader({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-2xl">
        <h1 className="font-display text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{title}</h1>
        {children && <p className="mt-1 text-ink-3">{children}</p>}
      </div>
      {action}
    </div>
  )
}
