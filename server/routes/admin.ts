import { type RequestHandler, Router } from 'express'
import { z } from 'zod'
import { ApiError, notFound } from '../lib/errors.ts'
import { authLimit } from '../middleware/rate-limit.ts'
import { currentUser, requireUser } from '../middleware/session.ts'
import type { AdminService } from '../services/admin.ts'
import type { AuthService } from '../services/auth.ts'

const usersQuery = z.object({
  search: z.string().trim().max(100).optional(),
  sort: z.enum(['joined', 'active']).default('joined'),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
})

/** The session lookup reads the account each time, so losing admin rights takes effect at once. */
const requireAdmin: RequestHandler = (_req, res, next) => {
  if (!currentUser(res).isAdmin) throw new ApiError(403, 'forbidden', 'Only admins can see this.')
  next()
}

export function adminRoutes(auth: AuthService, admin: AdminService): Router {
  const router = Router()
  router.use(requireUser(auth))
  // Limited like passwords, so the code can't be guessed.
  router.post('/claim', authLimit(), async (req, res) => {
    const { code } = z.object({ code: z.string().trim().min(1, 'Enter the admin code.').max(200) }).parse(req.body)
    await admin.claim(currentUser(res).id, code)
    res.json({ user: { ...currentUser(res), isAdmin: true } })
  })
  router.use(requireAdmin)
  router.get('/overview', async (_req, res) => {
    res.json(await admin.overview())
  })
  router.get('/users', async (req, res) => {
    res.json(await admin.users(usersQuery.parse(req.query)))
  })
  router.get('/lessons', async (_req, res) => {
    res.json(await admin.lessons())
  })
  router.post('/users/:id/reset-link', async (req, res) => {
    const id = z.uuid().safeParse(req.params.id)
    if (!id.success) throw notFound('Account')
    res.status(201).json(await auth.resetLinkFor(id.data))
  })
  return router
}
