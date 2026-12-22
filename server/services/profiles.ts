import type { Difficulty, PublicProfile } from '../../shared/types.ts'
import type { Queryable } from '../db/client.ts'
import { validTimeZone } from '../lib/dates.ts'
import { notFound } from '../lib/errors.ts'
import type { AchievementService } from './achievements.ts'
import type { StatsService } from './stats.ts'

interface OwnerRow {
  id: string
  username: string
  display_name: string
  bio: string
  created_at: Date
  profile_public: boolean
  time_zone: string
}

/** What anyone may see about a user. Lists every field by name so nothing private slips in. */
export function createProfileService(db: Queryable, stats: StatsService, achievements: AchievementService) {
  return {
    /** A hidden profile gives strangers the same answer as one that doesn't exist. */
    async view(username: string, viewerId: string | null): Promise<PublicProfile> {
      const [owner] = await db.query<OwnerRow>(
        `select id, username, display_name, bio, created_at, profile_public, time_zone from users where lower(username) = lower($1)`,
        [username],
      )
      const isOwner = owner !== undefined && owner.id === viewerId
      if (!owner || !(owner.profile_public || isOwner)) throw notFound('Profile')

      const timeZone = validTimeZone(owner.time_zone)
      const [core, days, earned, solves] = await Promise.all([
        stats.core(owner.id, timeZone),
        stats.days(owner.id, timeZone),
        achievements.all(owner.id, timeZone),
        db.query<{ slug: string; title: string; difficulty: Difficulty; solved_at: Date }>(
          `select p.slug, p.title, p.difficulty, up.solved_at from user_progress up join problems p on p.id = up.problem_id
           where up.user_id = $1 and up.status = 'solved' order by up.solved_at desc, p.id limit 8`,
          [owner.id],
        ),
      ])
      return {
        username: owner.username,
        displayName: owner.display_name,
        bio: owner.bio,
        createdAt: owner.created_at.toISOString(),
        isPublic: owner.profile_public,
        isOwner,
        stats: core,
        days,
        achievements: earned.filter((a) => a.earnedAt),
        recentSolves: solves.map((s) => ({ slug: s.slug, title: s.title, difficulty: s.difficulty, solvedAt: s.solved_at.toISOString() })),
      }
    },
  }
}
export type ProfileService = ReturnType<typeof createProfileService>
