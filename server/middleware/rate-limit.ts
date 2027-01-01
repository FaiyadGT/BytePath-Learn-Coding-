import type { Request, Response } from 'express'
import { ipKeyGenerator, rateLimit } from 'express-rate-limit'
import { ApiError } from '../lib/errors.ts'
import { currentUser } from './session.ts'

const tooMany = (message: string) => () => {
  throw new ApiError(429, 'rate_limited', message)
}

/** Slows down password guessing and bulk sign-ups. Successful requests don't count. */
export const authLimit = () =>
  rateLimit({
    windowMs: 15 * 60_000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''),
    handler: tooMany('Too many attempts. Please wait a few minutes and try again.'),
  })

export const resetLimit = () =>
  rateLimit({
    windowMs: 60 * 60_000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''),
    handler: tooMany('Too many reset requests. Please try again later.'),
  })

/** For pages anyone can open without an account. */
export const publicLimit = () =>
  rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''),
    handler: tooMany('Too many requests. Please wait a moment and try again.'),
  })

/** Code that runs in the visitor's own browser starts no sandbox, so it has its own, roomier limit. */
const inBrowser = (req: Request) => req.body?.browser !== undefined && (req.body.language ?? 'python') === 'python'

/** Every run is two requests: one for the program and one for its output. */
export const browserRunLimit = (key: (req: Request, res: Response) => string) =>
  rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: (req) => !inBrowser(req),
    keyGenerator: key,
    handler: tooMany('You’re running code very quickly. Please wait a moment.'),
  })

/** Per user, for endpoints that start a sandbox. */
export const executionLimit = () =>
  rateLimit({
    windowMs: 60_000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: inBrowser,
    keyGenerator: (_req, res) => currentUser(res).id,
    handler: tooMany('You’re running code very quickly. Please wait a moment.'),
  })

/** Guests can run code too, with a tighter limit per IP address. */
export const guestExecutionLimit = (limit = 6) =>
  rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: inBrowser,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''),
    handler: tooMany('You’ve run code several times in a row. Please wait a minute and try again.'),
  })
