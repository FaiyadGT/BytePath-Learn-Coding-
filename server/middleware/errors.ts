import type { ErrorRequestHandler, RequestHandler } from 'express'
import { z } from 'zod'
import type { ApiErrorBody } from '../../shared/types.ts'
import { ExecutionUnavailableError } from '../execution/types.ts'
import { ApiError } from '../lib/errors.ts'

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (error instanceof z.ZodError) {
    const fields: Record<string, string> = {}
    for (const issue of error.issues) fields[issue.path.join('.')] ??= issue.message
    return new ApiError(400, 'invalid_input', error.issues[0]?.message ?? 'Invalid input.', fields)
  }
  if (error instanceof ExecutionUnavailableError) {
    console.error(`Execution unavailable: ${error.message}`, error.cause ?? '')
    return new ApiError(
      503,
      'execution_unavailable',
      'The code runner isn’t responding right now. Your code is safe and nothing was recorded. Try again in a minute, or use Python, which runs in your browser.',
    )
  }
  const { status, type, code } = (error ?? {}) as { status?: number; type?: string; code?: string }
  if (type === 'entity.too.large') return new ApiError(413, 'too_large', 'That request is too large.')
  if (type === 'entity.parse.failed' || status === 400) return new ApiError(400, 'bad_request', 'The request could not be read.')
  // Two sign-ups racing for one name: the unique index has the final say.
  if (code === '23505') return new ApiError(409, 'conflict', 'That value is already in use.')
  console.error(error)
  return new ApiError(500, 'internal', 'Something went wrong on our side. Please try again.')
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error)
  const { status, code, message, fields } = toApiError(error)
  res.status(status).json({ error: { code, message, fields } } satisfies ApiErrorBody)
}

export const apiNotFound: RequestHandler = () => {
  throw new ApiError(404, 'not_found', 'No such endpoint.')
}
