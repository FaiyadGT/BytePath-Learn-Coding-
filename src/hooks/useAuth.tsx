import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, type ReactNode, useContext, useEffect, useMemo } from 'react'
import type { User } from '../../shared/types'
import { api, setSessionExpiredHandler } from '../api/client'
import { importGuestLesson } from '../api/learn'
import { useToast } from '../components/ui/Toast'

interface AuthContext {
  user: User | null
  loading: boolean
  error: unknown
  retry: () => void
  signUp: (input: { username: string; email: string; password: string }) => Promise<void>
  logIn: (input: { email: string; password: string }) => Promise<void>
  logOut: () => Promise<void>
  setUser: (user: User) => void
}

const Context = createContext<AuthContext | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient()
  const toast = useToast()
  const me = useQuery({
    queryKey: ['me'],
    queryFn: () => api<{ user: User | null }>('/auth/me').then((r) => r.user),
    staleTime: Infinity,
  })

  useEffect(() => setSessionExpiredHandler(() => client.setQueryData(['me'], null)), [client])

  const { data, isPending, error, refetch } = me
  const value = useMemo<AuthContext>(() => {
    // Cached data belongs to one account, so it is dropped whenever the account changes.
    const become = (user: User) => {
      client.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
      client.setQueryData(['me'], user)
    }
    const enter = async (path: string, body: unknown) => (await api<{ user: User }>(path, { method: 'POST', body })).user
    return {
      user: data ?? null,
      loading: isPending,
      error,
      retry: () => void refetch(),
      signUp: async (input) => {
        const user = await enter('/auth/signup', input)
        // Before anything loads, so the first page already shows what they did as a visitor.
        const moved = await importGuestLesson(user.id)
        become(user)
        if (moved === 'saved') toast('Account created. Your first lesson is saved.')
        else if (moved) toast('Account created, but part of your first lesson couldn’t be saved. Your code is still in the exercise.', 'error')
      },
      logIn: async (input) => become(await enter('/auth/login', input)),
      logOut: async () => {
        await api('/auth/logout', { method: 'POST' })
        // A full load drops everything in memory, and starts the next login at the
        // dashboard instead of the page this person happened to be on.
        window.location.assign('/login')
      },
      setUser: (user) => client.setQueryData(['me'], user),
    }
  }, [client, toast, data, isPending, error, refetch])

  return <Context.Provider value={value}>{children}</Context.Provider>
}

export function useAuth() {
  const value = useContext(Context)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}

/** For components that only render behind the login. */
export function useUser(): User {
  const { user } = useAuth()
  if (!user) throw new Error('useUser needs a signed-in user')
  return user
}
