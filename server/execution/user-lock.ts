import { ApiError } from '../lib/errors.ts'

/** Runs work for one user at a time, so a single account can't fill the sandbox queue. */
export function createUserLock() {
  const busy = new Set<string>()
  return async function exclusively<T>(userId: string, work: () => Promise<T>): Promise<T> {
    if (busy.has(userId)) throw new ApiError(429, 'busy', 'Your previous run is still in progress.')
    busy.add(userId)
    try {
      return await work()
    } finally {
      busy.delete(userId)
    }
  }
}
export type UserLock = ReturnType<typeof createUserLock>
