import { type Language, LANGUAGES } from '../../shared/types'
import { storage } from '../hooks/useBrowser'

/** Unsubmitted code, kept locally as a fast fallback and synced to the account. */
const key = (userId: string, slug: string, language: Language) => `bytepath:draft:${userId}:${slug}:${language}`

function read(userId: string, slug: string, language: Language): { code: string; updatedAt: string | null } | null {
  const raw = storage.get(key(userId, slug, language))
  if (raw === null) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (value && typeof value === 'object' && 'code' in value && typeof value.code === 'string') {
      return { code: value.code, updatedAt: 'updatedAt' in value && typeof value.updatedAt === 'string' ? value.updatedAt : null }
    }
  } catch {
    // Older drafts stored the code directly.
  }
  return { code: raw, updatedAt: null }
}

export const drafts = {
  get: (userId: string, slug: string, language: Language) => read(userId, slug, language)?.code ?? null,
  updatedAt: (userId: string, slug: string, language: Language) => read(userId, slug, language)?.updatedAt ?? null,
  set: (userId: string, slug: string, language: Language, code: string) =>
    storage.set(key(userId, slug, language), JSON.stringify({ code, updatedAt: new Date().toISOString() })),
  remove: (userId: string, slug: string, language: Language) => storage.remove(key(userId, slug, language)),
}

export const LANGUAGE_KEY = 'bytepath:language'
export const parseLanguage = (raw: string): Language | null => LANGUAGES.find((l) => l === raw) ?? null
