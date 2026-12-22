import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { Achievement, InterviewDetail, InterviewFormat, InterviewSummary, PublicProfile } from '../../shared/types'
import { api } from './client'

const path = encodeURIComponent

export const useAchievements = () =>
  useQuery({ queryKey: ['achievements'], queryFn: ({ signal }) => api<Achievement[]>('/achievements', { signal }) })

export const useProfile = (username: string) =>
  useQuery({ queryKey: ['profile', username.toLowerCase()], queryFn: ({ signal }) => api<PublicProfile>(`/users/${path(username)}`, { signal }) })

export const useInterviews = () =>
  useQuery({
    queryKey: ['interviews'],
    queryFn: ({ signal }) => api<{ formats: InterviewFormat[]; items: InterviewSummary[] }>('/interviews', { signal }),
  })

export const useInterview = (id: string) =>
  useQuery({ queryKey: ['interview', id], queryFn: ({ signal }) => api<InterviewDetail>(`/interviews/${path(id)}`, { signal }) })

/**
 * The interview in progress, or one that ran out of time and hasn't been closed.
 * `deadline` is in the browser's clock, worked out from the time the server says is left,
 * so a wrong clock on this computer doesn't matter.
 */
export function useActiveInterview() {
  const { data, dataUpdatedAt } = useQuery({
    queryKey: ['active-interview'],
    queryFn: ({ signal }) => api<{ interview: InterviewDetail | null }>('/interviews/active', { signal }).then((r) => r.interview),
  })
  return data ? { interview: data, deadline: dataUpdatedAt + data.remainingMs } : null
}

/** Milliseconds until `deadline`, updated every second until it reaches zero. */
export function useCountdown(deadline: number): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const tick = () => {
      setNow(Date.now())
      if (Date.now() >= deadline) clearInterval(timer)
    }
    const timer = setInterval(tick, 1000)
    tick()
    return () => clearInterval(timer)
  }, [deadline])
  return Math.max(0, deadline - now)
}

/** Whether `slug` belongs to an interview that still has time left. Renders only when that changes. */
export function useInInterview(slug: string): boolean {
  const active = useActiveInterview()
  const deadline = active?.interview.problems.some((p) => p.slug === slug) ? active.deadline : 0
  const [, setExpired] = useState(0)
  useEffect(() => {
    if (!deadline) return
    const timer = setTimeout(() => setExpired(deadline), Math.max(0, deadline - Date.now()) + 50)
    return () => clearTimeout(timer)
  }, [deadline])
  return deadline > Date.now()
}

export function useInterviewActions() {
  const client = useQueryClient()
  const refresh = () =>
    Promise.all(['interviews', 'interview', 'active-interview'].map((key) => client.invalidateQueries({ queryKey: [key] }))).then(() => undefined)
  return {
    /** Resolves with the new interview, ready to open. */
    start: useMutation({
      mutationFn: async (format: string) => {
        const { id } = await api<{ id: string }>('/interviews', { method: 'POST', body: { format } })
        return api<InterviewDetail>(`/interviews/${id}`)
      },
      // Fetched before the first problem opens, so its hints are never shown for a moment.
      // Also after a failure: another tab may have started one.
      onSettled: async () => {
        await client.fetchQuery({
          queryKey: ['active-interview'],
          queryFn: () => api<{ interview: InterviewDetail | null }>('/interviews/active').then((r) => r.interview),
          staleTime: 0,
        })
        await refresh()
      },
    }),
    finish: useMutation({
      mutationFn: (id: string) => api(`/interviews/${path(id)}/finish`, { method: 'POST' }),
      onSuccess: refresh,
    }),
  }
}
