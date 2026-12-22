/** Calendar days are handled as YYYY-MM-DD strings in the user's own time zone. */

export function validTimeZone(value: unknown): string {
  if (typeof value !== 'string' || !value) return 'UTC'
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: value }).resolvedOptions().timeZone
  } catch {
    return 'UTC'
  }
}

export const dayIn = (timeZone: string, date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)

export function addDays(day: string, amount: number): string {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + amount)
  return d.toISOString().slice(0, 10)
}

/** `days` are distinct and ascending. A streak stays alive until a full day has been missed. */
export function streaks(days: string[], today: string): { current: number; longest: number; activeToday: boolean } {
  let longest = 0
  let run = 0
  let previous = ''
  for (const day of days) {
    run = previous && addDays(previous, 1) === day ? run + 1 : 1
    longest = Math.max(longest, run)
    previous = day
  }
  const alive = previous === today || previous === addDays(today, -1)
  return { current: alive ? run : 0, longest, activeToday: previous === today }
}
