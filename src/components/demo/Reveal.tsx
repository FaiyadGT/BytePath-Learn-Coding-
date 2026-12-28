import clsx from 'clsx'
import { type ReactNode, useEffect, useRef, useState } from 'react'

/** Eases content in the first time it is scrolled to. `children` may use whether it has been reached. */
export function Reveal({ delay = 0, className, children }: { delay?: number; className?: string; children: ReactNode | ((seen: boolean) => ReactNode) }) {
  const ref = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    if (seen || !ref.current) return
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && setSeen(true), { rootMargin: '0px 0px -10% 0px' })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [seen])
  return (
    <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={clsx('transition duration-500 ease-out motion-reduce:transition-none', !seen && 'translate-y-4 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100', className)}>
      {typeof children === 'function' ? children(seen) : children}
    </div>
  )
}
