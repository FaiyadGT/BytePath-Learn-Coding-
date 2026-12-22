import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CheckAnswerResult, CurriculumData, ExerciseSubmitResult, LessonDetail, RunResult } from '../../shared/types'
import { api } from './client'

const path = encodeURIComponent

export const useCurriculum = () =>
  useQuery({ queryKey: ['curriculum'], queryFn: ({ signal }) => api<CurriculumData>('/curriculum', { signal }) })

export const useLesson = (slug: string) =>
  useQuery({ queryKey: ['lesson', slug], queryFn: ({ signal }) => api<LessonDetail>(`/lessons/${path(slug)}`, { signal }) })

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
  const refresh = useRefresh(slug)
  return useMutation({
    mutationFn: ({ id, answer }: { id: string; answer: number }) =>
      api<CheckAnswerResult>(`/lessons/${path(slug)}/checks/${path(id)}`, { method: 'POST', body: { answer } }),
    onSuccess: (data, { id }) => {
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

export const useRunExercise = (slug: string) =>
  useMutation({ mutationFn: (code: string) => api<RunResult>(`/lessons/${path(slug)}/exercise/run`, { method: 'POST', body: { code } }) })

export function useSubmitExercise(slug: string) {
  const client = useQueryClient()
  const refresh = useRefresh(slug)
  return useMutation({
    mutationFn: (code: string) => api<ExerciseSubmitResult>(`/lessons/${path(slug)}/exercise/submit`, { method: 'POST', body: { code } }),
    onSuccess: (data) => {
      client.setQueryData<LessonDetail>(['lesson', slug], (old) => (old?.exercise ? { ...old, exercise: { ...old.exercise, solution: data.solution } } : old))
      refresh(data.progress)
    },
  })
}

export const reportStudyTime = (slug: string, seconds: number) =>
  api(`/lessons/${path(slug)}/time`, { method: 'POST', body: { seconds } }).catch(() => {
    /* a missed report only means a little less time is counted */
  })
