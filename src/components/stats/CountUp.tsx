import { useEffect, useState } from 'react'
import { useMediaQuery } from '../../hooks/useBrowser'

const DURATION_MS = 700

/** Counts up to a number when it first appears, and from the old value when it changes. */
export function CountUp({ value }: { value: number }) {
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (still) return setShown(value)
    let from: number | null = null
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / DURATION_MS))
      setShown((current) => {
        from ??= current
        return Math.round(from + (value - from) * (1 - (1 - t) ** 3))
      })
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, still])
  return (
    <>
      <span aria-hidden className="tabular-nums">
        {shown.toLocaleString('en')}
      </span>
      <span className="sr-only">{value.toLocaleString('en')}</span>
    </>
  )
}
