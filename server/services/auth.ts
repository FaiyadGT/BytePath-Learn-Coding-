import type { User } from '../../shared/types.ts'
import type { Db, Queryable } from '../db/client.ts'
import { hashPassword, hashToken, newToken, verifyPassword } from '../lib/crypto.ts'
import { ApiError, notFound } from '../lib/errors.ts'
import type { SendMail } from '../lib/mailer.ts'

export const SESSION_DAYS = 30
const RESET_MINUTES = 60
/** A link passed on by an admin may take a while to be read. */
const ADMIN_RESET_MINUTES = 24 * 60

interface UserRow {
  id: string
  username: string
  email: string
  display_name: string
  bio: string
  profile_public: boolean
  is_admin: boolean
  show_everything: boolean
  created_at: Date
}
const USER_COLUMNS = 'u.id, u.username, u.email, u.display_name, u.bio, u.profile_public, u.is_admin, u.show_everything, u.created_at'

const toUser = (r: UserRow): User => ({
  id: r.id,
  username: r.username,
  email: r.email,
  displayName: r.display_name,
  bio: r.bio,
  profilePublic: r.profile_public,
  isAdmin: r.is_admin,
  showEverything: r.show_everything,
  createdAt: r.created_at.toISOString(),
})

export function createAuthService(db: Db, sendMail: SendMail, appUrl: string, canEmail = true) {
  // Checked when the email is unknown, so response time doesn't reveal who has an account.
  const decoyHash = hashPassword(newToken())

  async function createSession(q: Queryable, userId: string): Promise<string> {
    const token = newToken()
    await q.query('delete from sessions where user_id = $1 and expires_at < now()', [userId])
    await q.query(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))`, [
      hashToken(token),
      userId,
      SESSION_DAYS,
    ])
    return token
  }

  /** Replaces any earlier link, so only the newest one works. */
  async function createResetLink(userId: string, minutes: number): Promise<string> {
    const token = newToken()
    await db.transaction(async (tx) => {
      await tx.query('delete from password_resets where user_id = $1', [userId])
      await tx.query(`insert into password_resets (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(mins => $3))`, [hashToken(token), userId, minutes])
    })
    return `${appUrl}/reset-password?token=${token}`
  }

  async function passwordMatches(userId: string, password: string) {
    const [row] = await db.query<{ password_hash: string }>('select password_hash from users where id = $1', [userId])
    return row ? verifyPassword(password, row.password_hash) : false
  }

  return {
    async signUp(input: { username: string; email: string; password: string }) {
      const passwordHash = await hashPassword(input.password)
      return db.transaction(async (tx) => {
        const taken = await tx.query<{ email: boolean; username: boolean }>(
          `select lower(email) = lower($1) as email, lower(username) = lower($2) as username
           from users where lower(email) = lower($1) or lower(username) = lower($2)`,
          [input.email, input.username],
        )
        const fields: Record<string, string> = {}
        if (taken.some((t) => t.email)) fields.email = 'An account with this email already exists.'
        if (taken.some((t) => t.username)) fields.username = 'This username is taken.'
        if (Object.keys(fields).length) throw new ApiError(409, 'conflict', Object.values(fields)[0]!, fields)

        const [row] = await tx.query<UserRow>(
          `insert into users as u (username, email, password_hash, display_name) values ($1, $2, $3, $1) returning ${USER_COLUMNS}`,
          [input.username, input.email, passwordHash],
        )
        await tx.query(`insert into user_activity (user_id, type) values ($1, 'account_created')`, [row!.id])
        return { user: toUser(row!), token: await createSession(tx, row!.id) }
      })
    },

    /** Usernames can't contain @, so one can never be mistaken for someone else's email. */
    async logIn(emailOrUsername: string, password: string) {
      const [row] = await db.query<UserRow & { password_hash: string }>(
        `select ${USER_COLUMNS}, u.password_hash from users u where lower(u.email) = lower($1) or lower(u.username) = lower($1)`,
        [emailOrUsername],
      )
      const ok = await verifyPassword(password, row?.password_hash ?? (await decoyHash))
      if (!row || !ok) throw new ApiError(401, 'invalid_credentials', 'Incorrect email, username or password.')
      return { user: toUser(row), token: await createSession(db, row.id) }
    },

    async logOut(token: string) {
      await db.query('delete from sessions where token_hash = $1', [hashToken(token)])
    },

    async userForToken(token: string): Promise<User | null> {
      const [row] = await db.query<UserRow>(
        `select ${USER_COLUMNS} from sessions s join users u on u.id = s.user_id
         where s.token_hash = $1 and s.expires_at > now()`,
        [hashToken(token)],
      )
      return row ? toUser(row) : null
    },

    /** Behaves the same whether or not the account exists. Without email, the request waits for an admin. */
    async requestPasswordReset(email: string) {
      const [user] = await db.query<{ id: string; email: string; username: string }>(
        'select id, email, username from users where lower(email) = lower($1)',
        [email],
      )
      if (!user) return
      await db.query('update users set reset_requested_at = now() where id = $1', [user.id])
      if (!canEmail) return
      const link = await createResetLink(user.id, RESET_MINUTES)
      await sendMail({
        to: user.email,
        subject: 'Reset your Bytepath password',
        text: `Hi ${user.username},\n\nUse this link to choose a new password. It works once and expires in ${RESET_MINUTES} minutes.\n\n${link}\n\nIf you didn't ask for this, you can ignore this email.`,
      })
    },

    /** For an admin to pass on, when email isn't an option. */
    async resetLinkFor(userId: string): Promise<{ url: string; hours: number }> {
      const [user] = await db.query('select id from users where id = $1', [userId])
      if (!user) throw notFound('Account')
      return { url: await createResetLink(userId, ADMIN_RESET_MINUTES), hours: ADMIN_RESET_MINUTES / 60 }
    },

    /** Also signs the account out everywhere, in case someone else had access. */
    async resetPassword(token: string, password: string) {
      const passwordHash = await hashPassword(password)
      await db.transaction(async (tx) => {
        const [reset] = await tx.query<{ user_id: string }>(
          'delete from password_resets where token_hash = $1 and expires_at > now() returning user_id',
          [hashToken(token)],
        )
        if (!reset) throw new ApiError(400, 'invalid_token', 'This reset link is invalid or has expired. Request a new one.')
        await tx.query('update users set password_hash = $2, reset_requested_at = null where id = $1', [reset.user_id, passwordHash])
        await tx.query('delete from sessions where user_id = $1', [reset.user_id])
      })
    },

    async changePassword(userId: string, currentToken: string, current: string, next: string) {
      if (!(await passwordMatches(userId, current))) {
        const message = 'That isn’t your current password.'
        throw new ApiError(400, 'invalid_password', message, { currentPassword: message })
      }
      const passwordHash = await hashPassword(next)
      await db.transaction(async (tx) => {
        await tx.query('update users set password_hash = $2 where id = $1', [userId, passwordHash])
        await tx.query('delete from sessions where user_id = $1 and token_hash <> $2', [userId, hashToken(currentToken)])
      })
    },

    async updateProfile(userId: string, input: { displayName: string; bio: string; profilePublic?: boolean }): Promise<User> {
      const [row] = await db.query<UserRow>(
        `update users u set display_name = $2, bio = $3, profile_public = coalesce($4, profile_public) where u.id = $1 returning ${USER_COLUMNS}`,
        [userId, input.displayName, input.bio, input.profilePublic ?? null],
      )
      return toUser(row!)
    },

    async setShowEverything(userId: string, showEverything: boolean): Promise<User> {
      const [row] = await db.query<UserRow>(`update users u set show_everything = $2 where u.id = $1 returning ${USER_COLUMNS}`, [userId, showEverything])
      return toUser(row!)
    },
  }
}
export type AuthService = ReturnType<typeof createAuthService>
