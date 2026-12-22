import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

export function useTitle(title: string | undefined) {
  useEffect(() => {
    document.title = title ? `${title} · Bytepath` : 'Bytepath'
  }, [title])
}

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', notify)
      return () => media.removeEventListener('change', notify)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}

/** Storage can be unavailable (private mode) or full, which must never break the page. */
export const storage = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value)
    } catch {
      /* the value simply isn't remembered */
    }
  },
  remove(key: string) {
    try {
      localStorage.removeItem(key)
    } catch {
      /* nothing to do */
    }
  },
}

/** A remembered preference. `parse` returns null for anything invalid. */
export function useStored<T extends string | number>(key: string, fallback: T, parse: (raw: string) => T | null) {
  const [value, setValue] = useState<T>(() => parse(storage.get(key) ?? '') ?? fallback)
  const update = (next: T) => {
    setValue(next)
    storage.set(key, String(next))
  }
  return [value, update] as const
}

export function useDebounced<T>(value: T, delay: number): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return settled
}
