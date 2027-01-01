import { waitUntil } from '@vercel/functions'
import { Router } from 'express'
import { z } from 'zod'
import { authLimit, resetLimit } from '../middleware/rate-limit.ts'
import { clearSession, currentUser, requireUser, sessionToken, setSession } from '../middleware/session.ts'
import type { AuthService } from '../services/auth.ts'

const email = z.string().trim().max(254).pipe(z.email('Enter a valid email address.'))
const password = z.string().min(8, 'Use at least 8 characters.').max(200, 'Use at most 200 characters.')

const signUpBody = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Use at least 3 characters.')
    .max(20, 'Use at most 20 characters.')
    .regex(/^[a-zA-Z0-9_]+$/, 'Use only letters, numbers and underscores.'),
  email,
  password,
})
const logInBody = z.object({ email: z.string().trim().max(254), password: z.string().max(200) })
const resetBody = z.object({ token: z.string().max(200), password })
const profileBody = z.object({
  displayName: z.string().trim().min(1, 'Enter a display name.').max(50, 'Use at most 50 characters.'),
  bio: z.string().trim().max(280, 'Use at most 280 characters.'),
  profilePublic: z.boolean().optional(),
})
const passwordBody = z.object({ currentPassword: z.string().max(200), newPassword: password })

export function authRoutes(auth: AuthService): Router {
  const router = Router()
  const signedIn = requireUser(auth)

  router.post('/signup', authLimit(), async (req, res) => {
    const { user, token } = await auth.signUp(signUpBody.parse(req.body))
    setSession(res, token)
    res.status(201).json({ user })
  })

  router.post('/login', authLimit(), async (req, res) => {
    const body = logInBody.parse(req.body)
    const { user, token } = await auth.logIn(body.email, body.password)
    setSession(res, token)
    res.json({ user })
  })

  router.post('/logout', async (req, res) => {
    const token = sessionToken(req)
    if (token) await auth.logOut(token)
    clearSession(res)
    res.status(204).end()
  })

  /** Answers 200 with null rather than 401, because "not logged in" is a normal state here. */
  router.get('/me', async (req, res) => {
    const token = sessionToken(req)
    res.json({ user: token ? await auth.userForToken(token) : null })
  })

  router.post('/forgot-password', resetLimit(), (req, res) => {
    const body = z.object({ email }).parse(req.body)
    // Not awaited: the response must not reveal, by content or timing, whether the account exists.
    // On Vercel, waitUntil keeps the function alive until the email has gone; elsewhere it does nothing.
    waitUntil(auth.requestPasswordReset(body.email).catch((error) => console.error('Password reset failed:', error)))
    res.status(202).json({ ok: true })
  })

  router.post('/reset-password', resetLimit(), async (req, res) => {
    const body = resetBody.parse(req.body)
    await auth.resetPassword(body.token, body.password)
    clearSession(res)
    res.json({ ok: true })
  })

  router.patch('/profile', signedIn, async (req, res) => {
    res.json({ user: await auth.updateProfile(currentUser(res).id, profileBody.parse(req.body)) })
  })

  router.patch('/preferences', signedIn, async (req, res) => {
    const { showEverything } = z.object({ showEverything: z.boolean() }).parse(req.body)
    res.json({ user: await auth.setShowEverything(currentUser(res).id, showEverything) })
  })

  router.post('/change-password', authLimit(), signedIn, async (req, res) => {
    const body = passwordBody.parse(req.body)
    await auth.changePassword(currentUser(res).id, sessionToken(req)!, body.currentPassword, body.newPassword)
    res.json({ ok: true })
  })

  return router
}
