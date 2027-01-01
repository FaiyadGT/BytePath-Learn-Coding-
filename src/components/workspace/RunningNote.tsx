import clsx from 'clsx'
import { Loader2 } from 'lucide-react'
import type { Language } from '../../../shared/types'
import { usePythonLoading } from '../../lib/python'

/** Shown while code runs. The first run may also have to wait for Python itself. */
export function RunningNote({ children, language = 'python', className }: { children: string; language?: Language; className?: string }) {
  const loading = usePythonLoading() && language === 'python'
  return (
    <p className={clsx('flex items-center gap-2 text-ink-2', className)}>
      <Loader2 size={15} className="shrink-0 animate-spin" aria-hidden />
      {loading ? 'Getting Python ready in your browser. This is slower the first time…' : children}
    </p>
  )
}
