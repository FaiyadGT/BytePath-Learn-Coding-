import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CheckAnswerResult, CurriculumData, ExerciseSubmitResult, GuestCheckResult, GuestSubmitResult, LessonDetail, PlaygroundResult, RunResult } from '../../shared/types'
import { useAuth } from '../hooks/useAuth'
import { storage } from '../hooks/useBrowser'
import { guestLesson, lessonDraftKey, withGuestProgress } from '../lib/guest-lesson'
import { api } from './client'

const path = encodeURIComponent

export const useCurriculum = (enabled = true) =>
  useQuery({ enabled, queryKey: ['curriculum'], queryFn: ({ signal }) => api<CurriculumData>('/curriculum', { signal }) })

export const useLesson = (slug: string) =>
  useQuery({ queryKey: ['lesson', slug], queryFn: ({ signal }) => api<LessonDetail>(`/lessons/${path(slug)}`, { signal }) })

const GUEST_KEY = ['guest-lesson']

/** The first lesson, for visitors. Their progress is kept in this browser. */
export const useGuestLesson = () =>
  useQuery({ queryKey: GUEST_KEY, queryFn: async ({ signal }) => withGuestProgress(await api<LessonDetail>('/try/lesson', { signal }), guestLesson.read()) })

/** Visitors use a separate address that needs no account and stores nothing. */
function useLessonPath(slug: string) {
  const guest = !useAuth().user
  return { guest, base: guest ? '/try/lesson' : `/lessons/${path(slug)}` }
}

/** Finishing a lesson changes the course overview, the dashboard and achievements. */
const AFTER_PROGRESS = ['curriculum', 'dashboard', 'achievements', 'profile']

function useRefresh(slug: string) {
  const client = useQueryClient()
  return (progress: LessonDetail['progress']) => {
    client.setQueryData<LessonDetail>(['lesson', slug], (old) => old && { ...old, progress })
    if (progress.completedAt) {
      // The next lesson may have just opened.
      void client.invalidateQueries({ queryKey: ['lesson'] })
      for (const key of AFTER_PROGRESS) void client.invalidateQueries({ queryKey: [key] })
    }
  }
}

export function useAnswerCheck(slug: string) {
  const client = useQueryClient()
  const { guest, base } = useLessonPath(slug)
  const refresh = useRefresh(slug)
  return useMutation({
    mutationFn: ({ id, answer }: { id: string; answer: number }) =>
      api<CheckAnswerResult | GuestCheckResult>(`${base}/checks/${path(id)}`, { method: 'POST', body: { answer } }),
    onSuccess: (data, { id }) => {
      if (guest || !('progress' in data)) {
        guestLesson.update(slug, (p) => ({
          ...p,
          checks: { ...p.checks, [id]: data.result },
          correct: data.result.correct && !p.correct.includes(id) ? [...p.correct, id] : p.correct,
        }))
        client.setQueryData<LessonDetail>(GUEST_KEY, (old) => old && withGuestProgress(old, guestLesson.read()))
        return
      }
      client.setQueryData<LessonDetail>(['lesson', slug], (old) =>
        old && {
          ...old,
          sections: old.sections.map((s) => (s.kind === 'check' && s.check.id === id ? { ...s, result: data.result } : s)),
        },
      )
      refresh(data.progress)
    },
  })
}

export function useRunExercise(slug: string) {
  const { base } = useLessonPath(slug)
  return useMutation({ mutationFn: (code: string) => api<RunResult>(`${base}/exercise/run`, { method: 'POST', body: { code } }) })
}

export function usePlayground(slug: string) {
  const { base } = useLessonPath(slug)
  return useMutation({ mutationFn: (body: { code: string; input: string }) => api<PlaygroundResult>(`${base}/playground`, { method: 'POST', body }) })
}

export function useSubmitExercise(slug: string) {
  const client = useQueryClient()
  const { guest, base } = useLessonPath(slug)
  const refresh = useRefresh(slug)
  return useMutation({
    mutationFn: (code: string) => api<ExerciseSubmitResult | GuestSubmitResult>(`${base}/exercise/submit`, { method: 'POST', body: { code } }),
    onSuccess: (data, code) => {
      if (guest || !('progress' in data)) {
        const { solution } = data
        if (solution === null) return
        guestLesson.update(slug, (p) => ({ ...p, solved: { code, solution } }))
        client.setQueryData<LessonDetail>(GUEST_KEY, (old) => old && withGuestProgress(old, guestLesson.read()))
        return
      }
      client.setQueryData<LessonDetail>(['lesson', slug], (old) => (old?.exercise ? { ...old, exercise: { ...old.exercise, solution: data.solution } } : old))
      refresh(data.progress)
    },
  })
}

export const reportStudyTime = (slug: string, seconds: number) =>
  api(`/lessons/${path(slug)}/time`, { method: 'POST', body: { seconds } }).catch(() => {
    /* a missed report only means a little less time is counted */
  })

/**
 * Moves a visitor's first lesson into the account they just created. Everything goes through
 * the normal checks again, so nothing is taken on trust. Returns null if there was nothing to move.
 */
export async function importGuestLesson(userId: string): Promise<'saved' | 'partly' | null> {
  const saved = guestLesson.read()
  const slug = saved?.slug ?? 'what-is-programming'
  const draft = storage.get(lessonDraftKey(null, slug))
  if (draft !== null) {
    // Kept in the editor even if sending it fails.
    storage.set(lessonDraftKey(userId, slug), draft)
    storage.remove(lessonDraftKey(null, slug))
  }
  if (!saved) return null
  guestLesson.clear()
  try {
    for (const id of saved.correct) {
      const answer = saved.checks[id]?.answer
      if (answer !== undefined) await api(`/lessons/${path(slug)}/checks/${path(id)}`, { method: 'POST', body: { answer } })
    }
    if (saved.solved) await api(`/lessons/${path(slug)}/exercise/submit`, { method: 'POST', body: { code: saved.solved.code } })
    return 'saved'
  } catch {
    return 'partly'
  }
}
