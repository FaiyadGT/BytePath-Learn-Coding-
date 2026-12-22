import { Router } from 'express'
import { publicLimit } from '../middleware/rate-limit.ts'
import { sessionToken } from '../middleware/session.ts'
import type { AuthService } from '../services/auth.ts'
import type { ProfileService } from '../services/profiles.ts'

/** Open to everyone. A session only matters for seeing your own hidden profile. */
export function profileRoutes(auth: AuthService, profiles: ProfileService): Router {
  const router = Router()
  router.get('/:username', publicLimit(), async (req, res) => {
    const token = sessionToken(req)
    const viewer = token ? await auth.userForToken(token) : null
    res.json(await profiles.view(String(req.params.username), viewer?.id ?? null))
  })
  return router
}
