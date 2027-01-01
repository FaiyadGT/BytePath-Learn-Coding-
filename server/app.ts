import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express, { type Express } from 'express'
import helmet from 'helmet'
import type { Health } from '../shared/types.ts'
import { config, isProduction } from './config.ts'
import type { Db } from './db/client.ts'
import type { Executor } from './execution/types.ts'
import type { SendMail } from './lib/mailer.ts'
import { createUserLock } from './execution/user-lock.ts'
import { apiNotFound, errorHandler } from './middleware/errors.ts'
import { sameOrigin } from './middleware/session.ts'
import { adminRoutes } from './routes/admin.ts'
import { apiRoutes, tryRoutes } from './routes/api.ts'
import { authRoutes } from './routes/auth.ts'
import { profileRoutes } from './routes/profiles.ts'
import { createAchievementService } from './services/achievements.ts'
import { createAdminService } from './services/admin.ts'
import { createAuthService } from './services/auth.ts'
import { createCollectionService } from './services/collections.ts'
import { createDraftService } from './services/drafts.ts'
import { createInterviewService } from './services/interviews.ts'
import { createLessonService } from './services/lessons.ts'
import { createLearningService } from './services/learning.ts'
import { createProblemService } from './services/problems.ts'
import { createProfileService } from './services/profiles.ts'
import { createStatsService } from './services/stats.ts'
import { createSubmissionService } from './services/submissions.ts'

const CLIENT_DIR = fileURLToPath(new URL('../dist', import.meta.url))

export interface Dependencies {
  db: Db
  executor: Executor
  sendMail: SendMail
  /** False when accounts are lost on restart. */
  permanent?: boolean
  adminSecret?: string
  /** False when reset emails can't be delivered, so requests go to an admin instead. */
  canEmail?: boolean
}

export function createApp({ db, executor, sendMail, permanent = true, adminSecret = config.ADMIN_SECRET, canEmail = !!config.SMTP_URL || !isProduction }: Dependencies): Express {
  const auth = createAuthService(db, sendMail, config.APP_URL, canEmail)
  const problems = createProblemService(db)
  const achievements = createAchievementService(db)
  const lock = createUserLock()
  const submissions = createSubmissionService(db, problems, executor, achievements, lock)
  const lessons = createLessonService(db, executor, achievements, lock)
  const stats = createStatsService(db, problems, submissions, achievements)
  const profiles = createProfileService(db, stats, achievements)
  const interviews = createInterviewService(db)
  const learning = createLearningService(problems)
  const collections = createCollectionService(db, problems)
  const drafts = createDraftService(db)

  const app = express()
  app.set('trust proxy', config.TRUST_PROXY)
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          // The in-browser code formatters are WebAssembly.
          scriptSrc: ["'self'", "'wasm-unsafe-eval'"],
          workerSrc: ["'self'", 'blob:'],
          // Monaco positions its text with inline styles.
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:'],
          upgradeInsecureRequests: config.APP_URL.startsWith('https:') ? [] : null,
        },
      },
    }),
  )

  app.get('/api/health', async (_req, res) => {
    await db.query('select 1')
    res.json({ ok: true, executor: executor.name, database: permanent ? 'permanent' : 'temporary', email: canEmail } satisfies Health)
  })
  app.use('/api', sameOrigin, express.json({ limit: '1mb' }))
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  app.use('/api/auth', authRoutes(auth))
  app.use('/api/admin', adminRoutes(auth, createAdminService(db, adminSecret)))
  app.use('/api/users', profileRoutes(auth, profiles))
  app.use('/api/try', tryRoutes({ submissions, lessons }))
  app.use('/api', apiRoutes({ auth, problems, submissions, stats, learning, collections, achievements, interviews, lessons, drafts }), apiNotFound)

  // In production one process serves both; in development Vite serves the client.
  if (existsSync(CLIENT_DIR)) {
    app.use('/assets', express.static(`${CLIENT_DIR}/assets`, { immutable: true, maxAge: '1y', fallthrough: false }))
    app.use('/pyodide', express.static(`${CLIENT_DIR}/pyodide`, { immutable: true, maxAge: '1y', fallthrough: false }))
    app.use(express.static(CLIENT_DIR))
    app.get('/*path', (_req, res) => res.sendFile('index.html', { root: CLIENT_DIR }))
  }

  app.use(errorHandler)
  return app
}
