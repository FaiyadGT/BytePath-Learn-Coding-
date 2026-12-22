import clsx from 'clsx'
import { Loader2, RotateCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { errorMessage } from '../../api/client'
import { Button } from './Button'

export const Skeleton = ({ className }: { className?: string }) => (
  <div className={clsx('animate-pulse rounded-md bg-raised', className)} aria-hidden />
)

export function SkeletonRows({ count, className = 'h-12' }: { count: number; className?: string }) {
  return (
    <div className="space-y-px" role="status" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={clsx('rounded-none', className)} />
      ))}
    </div>
  )
}

export const PageSpinner = () => (
  <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="Loading">
    <Loader2 className="animate-spin text-ink-3" />
  </div>
)

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-ink-3">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert">
      <EmptyState
        title="This didn’t load"
        action={
          onRetry && (
            <Button onClick={onRetry} icon={<RotateCw size={14} />}>
              Try again
            </Button>
          )
        }
      >
        {errorMessage(error)}
      </EmptyState>
    </div>
  )
}
