const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
]

export function timeAgo(iso: string): string {
  const seconds = (Date.parse(iso) - Date.now()) / 1000
  if (seconds < -30 * 86_400) return formatDate(iso)
  for (const [unit, size] of STEPS) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit)
  }
  return 'just now'
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' })

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

/** `day` is YYYY-MM-DD and must not shift with the viewer's time zone. */
export const formatDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })

const pad = (n: number) => String(n).padStart(2, '0')

/** 1:04:09, or 04:09 under an hour. Rounds up so a full 45 minutes starts at 45:00. */
export function formatClock(ms: number): string {
  const s = Math.ceil(ms / 1000)
  const tail = `${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`
  return s >= 3600 ? `${Math.floor(s / 3600)}:${tail}` : tail
}

/** Study time: "12 minutes", "1 h 05 min". */
export function formatStudyTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  if (minutes < 1) return 'under a minute'
  if (minutes < 60) return plural(minutes, 'minute')
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`
}

export const formatMinutes = (ms: number) => (ms < 60_000 ? 'under a minute' : plural(Math.round(ms / 60_000), 'minute'))

export function formatRuntime(ms: number | null): string {
  if (ms === null) return '–'
  if (ms < 1) return `${ms.toFixed(2)} ms`
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`
}

export const formatMemory = (kb: number | null) => (kb === null ? '–' : `${(kb / 1024).toFixed(1)} MB`)

export const formatPercent = (value: number | null) => (value === null ? '–' : `${value}%`)

export const plural = (count: number, one: string, many = `${one}s`) => `${count.toLocaleString('en')} ${count === 1 ? one : many}`
