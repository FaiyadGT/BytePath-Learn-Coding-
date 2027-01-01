import { useEffect } from 'react'
import type { User } from '../../shared/types'
import { api } from '../api/client'
import { useCurriculum } from '../api/learn'
import { useAuth, useUser } from './useAuth'
import { storage } from './useBrowser'

/**
 * Whether to show only what a newcomer needs. Ends by itself once they finish the basics or
 * solve a few problems. Every page still works by its address; only the menus are shorter.
 */
export function useShortMenus(): boolean {
  const user = useUser()
  const { data } = useCurriculum(!user.showEverything)
  const key = `bytepath:settled-in:${user.id}`
  const settled = data?.learning.settledIn
  useEffect(() => {
    // Remembered so the menus don't change shape while a page loads.
    if (settled !== undefined) storage.set(key, settled ? 'yes' : 'no')
  }, [key, settled])
  return !user.showEverything && !(settled ?? storage.get(key) === 'yes')
}

export function useShowEverything() {
  const { setUser } = useAuth()
  return async (showEverything: boolean) => {
    const { user } = await api<{ user: User }>('/auth/preferences', { method: 'PATCH', body: { showEverything } })
    setUser(user)
  }
}
