import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  DashboardData,
  Language,
  Page,
  ProblemDetail,
  ProblemSummary,
  RunResult,
  StatisticsData,
  SubmissionDetail,
  SubmissionSummary,
  SubmitResult,
  TopicSummary,
} from '../../shared/types'
import { api, query } from './client'

export const useDashboard = () =>
  useQuery({ queryKey: ['dashboard'], queryFn: ({ signal }) => api<DashboardData>('/dashboard', { signal }) })

export const useStatistics = () =>
  useQuery({ queryKey: ['statistics'], queryFn: ({ signal }) => api<StatisticsData>('/statistics', { signal }) })

export const useTopics = () =>
  useQuery({
    queryKey: ['topics'],
    queryFn: ({ signal }) => api<TopicSummary[]>('/topics', { signal }),
  })

export type ListParams = Record<string, string | number | undefined>

export const useProblems = (params: ListParams) =>
  useQuery({
    queryKey: ['problems', params],
    queryFn: ({ signal }) => api<Page<ProblemSummary>>(`/problems${query(params)}`, { signal }),
    placeholderData: keepPreviousData,
  })

export const useProblem = (slug: string) =>
  useQuery({
    queryKey: ['problem', slug],
    queryFn: ({ signal }) => api<ProblemDetail>(`/problems/${encodeURIComponent(slug)}`, { signal }),
  })

export const useSubmissions = (params: ListParams) =>
  useQuery({
    queryKey: ['submissions', params],
    queryFn: ({ signal }) => api<Page<SubmissionSummary>>(`/submissions${query(params)}`, { signal }),
    placeholderData: keepPreviousData,
  })

export const useSubmission = (id: string) =>
  useQuery({
    queryKey: ['submission', id],
    queryFn: ({ signal }) => api<SubmissionDetail>(`/submissions/${encodeURIComponent(id)}`, { signal }),
    staleTime: Infinity, // submissions never change
  })

interface Attempt {
  language: Language
  code: string
}

export const useRunCode = (slug: string) =>
  useMutation({ mutationFn: (body: Attempt) => api<RunResult>(`/problems/${slug}/run`, { method: 'POST', body }) })

/** Everything that shows progress or is derived from submissions. */
const PROGRESS_KEYS = [
  'dashboard', 'statistics', 'problems', 'problem', 'submissions',
  'topics', 'topic', 'plans', 'plan', 'bookmarks', 'lists', 'list',
  'achievements', 'profile', 'interviews', 'interview', 'active-interview',
]

export function useSubmitCode(slug: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: Attempt) => api<SubmitResult>(`/problems/${slug}/submissions`, { method: 'POST', body }),
    onSuccess: ({ submission }) => {
      client.setQueryData(['submission', submission.id], submission)
      for (const key of PROGRESS_KEYS) {
        void client.invalidateQueries({ queryKey: [key] })
      }
    },
  })
}
