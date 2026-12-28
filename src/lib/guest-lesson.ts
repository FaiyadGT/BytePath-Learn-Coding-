import type { CheckResult, LessonDetail } from '../../shared/types'
import { storage } from '../hooks/useBrowser'

/** Progress a visitor makes in the first lesson before they have an account. */
export interface GuestProgress {
  slug: string
  /** The latest result for each question. */
  checks: Record<string, CheckResult>
  /** Questions answered correctly at least once. */
  correct: string[]
  solved: { code: string; solution: string } | null
}

const KEY = 'bytepath:guest-lesson'

/** Code typed into a lesson exercise, remembered per person. */
export const lessonDraftKey = (userId: string | null, slug: string) => `bytepath:lesson:${userId ?? 'guest'}:${slug}`

export const guestLesson = {
  read(): GuestProgress | null {
    try {
      const value = JSON.parse(storage.get(KEY) ?? 'null') as GuestProgress | null
      return value && typeof value.slug === 'string' && value.checks && Array.isArray(value.correct) ? value : null
    } catch {
      return null
    }
  },
  update(slug: string, change: (progress: GuestProgress) => GuestProgress) {
    const saved = this.read()
    storage.set(KEY, JSON.stringify(change(saved?.slug === slug ? saved : { slug, checks: {}, correct: [], solved: null })))
  },
  clear() {
    storage.remove(KEY)
  },
}

/** Lays saved progress over the lesson, in the shape the server gives members. */
export function withGuestProgress(lesson: LessonDetail, saved: GuestProgress | null): LessonDetail {
  if (!saved || saved.slug !== lesson.slug) return lesson
  const ids = lesson.sections.flatMap((s) => (s.kind === 'check' ? [s.check.id] : []))
  const checksCorrect = ids.filter((id) => saved.correct.includes(id)).length
  const done = checksCorrect === ids.length && saved.solved !== null
  return {
    ...lesson,
    sections: lesson.sections.map((s) => (s.kind === 'check' ? { ...s, result: saved.checks[s.check.id] ?? null } : s)),
    exercise: lesson.exercise && { ...lesson.exercise, solution: saved.solved?.solution ?? null },
    progress: { ...lesson.progress, checksCorrect, exerciseSolved: saved.solved !== null, completedAt: done ? (lesson.progress.completedAt ?? new Date().toISOString()) : null },
  }
}
