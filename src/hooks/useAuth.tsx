import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, type ReactNode, useContext, useEffect, useMemo } from 'react'
import type { User } from '../../shared/types'
import { api, setSessionExpiredHandler } from '../api/client'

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
    const enter = (path: string) => async (body: unknown) =>
      become((await api<{ user: User }>(path, { method: 'POST', body })).user)
    return {
      user: data ?? null,
      loading: isPending,
      error,
      retry: () => void refetch(),
      signUp: enter('/auth/signup'),
      logIn: enter('/auth/login'),
      logOut: async () => {
        await api('/auth/logout', { method: 'POST' })
        // A full load drops everything in memory, and starts the next login at the
        // dashboard instead of the page this person happened to be on.
        window.location.assign('/login')
      },
      setUser: (user) => client.setQueryData(['me'], user),
    }
  }, [client, data, isPending, error, refetch])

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
