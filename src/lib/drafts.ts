import { type Language, LANGUAGES } from '../../shared/types'
import { storage } from '../hooks/useBrowser'

/** Unsubmitted code, kept in this browser per account, problem and language. */
const key = (userId: string, slug: string, language: Language) => `bytepath:draft:${userId}:${slug}:${language}`

export const drafts = {
  get: (userId: string, slug: string, language: Language) => storage.get(key(userId, slug, language)),
  set: (userId: string, slug: string, language: Language, code: string) => storage.set(key(userId, slug, language), code),
  remove: (userId: string, slug: string, language: Language) => storage.remove(key(userId, slug, language)),
}

export const LANGUAGE_KEY = 'bytepath:language'
export const parseLanguage = (raw: string): Language | null => LANGUAGES.find((l) => l === raw) ?? null
