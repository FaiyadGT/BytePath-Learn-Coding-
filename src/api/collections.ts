import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ListDetail, ListSummary, ProblemSummary, StudyPlanDetail, StudyPlanSummary, TopicDetail } from '../../shared/types'
import { api, query } from './client'

const path = encodeURIComponent

export const useTopic = (slug: string) =>
  useQuery({ queryKey: ['topic', slug], queryFn: ({ signal }) => api<TopicDetail>(`/topics/${path(slug)}`, { signal }) })

export const useStudyPlans = () =>
  useQuery({ queryKey: ['plans'], queryFn: ({ signal }) => api<StudyPlanSummary[]>('/study-plans', { signal }) })

export const useStudyPlan = (slug: string) =>
  useQuery({ queryKey: ['plan', slug], queryFn: ({ signal }) => api<StudyPlanDetail>(`/study-plans/${path(slug)}`, { signal }) })

export const useBookmarks = () =>
  useQuery({ queryKey: ['bookmarks'], queryFn: ({ signal }) => api<ProblemSummary[]>('/bookmarks', { signal }) })

/** With `problem`, each list also says whether it contains that problem. */
export const useLists = (problem?: string) =>
  useQuery({ queryKey: ['lists', problem], queryFn: ({ signal }) => api<ListSummary[]>(`/lists${query({ problem })}`, { signal }) })

export const useList = (id: string) =>
  useQuery({ queryKey: ['list', id], queryFn: ({ signal }) => api<ListDetail>(`/lists/${path(id)}`, { signal }) })

/** Resolves once visible data is up to date, so buttons don't flicker back. */
const refresh = (client: QueryClient, ...keys: string[]) =>
  Promise.all(keys.map((key) => client.invalidateQueries({ queryKey: [key] }))).then(() => undefined)

/** Every query whose rows show a bookmark. */
const SHOWS_BOOKMARKS = ['problems', 'problem', 'topic', 'plan', 'bookmarks', 'list']

export function useSetBookmark(slug: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (saved: boolean) => api(`/bookmarks/${path(slug)}`, { method: saved ? 'PUT' : 'DELETE' }),
    onSuccess: () => refresh(client, ...SHOWS_BOOKMARKS),
  })
}

export function useSetInList() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ listId, slug, included }: { listId: string; slug: string; included: boolean }) =>
      api(`/lists/${path(listId)}/problems/${path(slug)}`, { method: included ? 'PUT' : 'DELETE' }),
    onSuccess: () => refresh(client, 'lists', 'list'),
  })
}

export interface ListInput extends Record<string, string> {
  name: string
  description: string
}

export function useListActions() {
  const client = useQueryClient()
  return {
    create: async (input: { name: string; description?: string; problem?: string }) => {
      const list = await api<{ id: string }>('/lists', { method: 'POST', body: input })
      await refresh(client, 'lists')
      return list
    },
    update: async (id: string, input: ListInput) => {
      await api(`/lists/${path(id)}`, { method: 'PATCH', body: input })
      await refresh(client, 'lists', 'list')
    },
    remove: async (id: string) => {
      await api(`/lists/${path(id)}`, { method: 'DELETE' })
      client.removeQueries({ queryKey: ['list', id] })
      await refresh(client, 'lists')
    },
  }
}
