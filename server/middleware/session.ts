import type { CookieOptions, Request, RequestHandler, Response } from 'express'
import type { User } from '../../shared/types.ts'
import { config } from '../config.ts'
import { ApiError } from '../lib/errors.ts'
import { type AuthService, SESSION_DAYS } from '../services/auth.ts'

const COOKIE = 'bytepath_session'
const options: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: config.APP_URL.startsWith('https:'),
  path: '/',
}

export const setSession = (res: Response, token: string) =>
  res.cookie(COOKIE, token, { ...options, maxAge: SESSION_DAYS * 86_400_000 })

export const clearSession = (res: Response) => res.clearCookie(COOKIE, options)

export function sessionToken(req: Request): string | null {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [name, value] = part.trim().split('=')
    if (name === COOKIE && value) return value
  }
  return null
}

/** Set by `requireUser`; only read it in routes behind that middleware. */
export const currentUser = (res: Response): User => res.locals.user as User

export const requireUser =
  (auth: AuthService): RequestHandler =>
  async (req, res, next) => {
    const token = sessionToken(req)
    const user = token ? await auth.userForToken(token) : null
    if (!user) throw new ApiError(401, 'unauthenticated', 'Please log in to continue.')
    res.locals.user = user
    next()
  }

/**
 * CSRF protection on top of SameSite cookies: browsers send Origin with every
 * state-changing request, so one from another site is refused.
 */
export const sameOrigin: RequestHandler = (req, _res, next) => {
  const { origin, host } = req.headers
  if (origin && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const allowed = origin === new URL(config.APP_URL).origin || (URL.canParse(origin) && new URL(origin).host === host)
    if (!allowed) throw new ApiError(403, 'bad_origin', 'This request came from another site.')
  }
  next()
}
