/** An error whose message is safe and useful to show to the user. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields?: Record<string, string>

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export const notFound = (what: string) => new ApiError(404, 'not_found', `${what} not found.`)
