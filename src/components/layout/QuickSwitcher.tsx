import { ArrowDown, ArrowUp, Search } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Page, ProblemSummary } from '../../../shared/types'
import { api, query } from '../../api/client'
import { useDebounced } from '../../hooks/useBrowser'
import { useShortMenus } from '../../hooks/useMenus'
import { DifficultyBadge } from '../ui/Badges'
import { Modal } from '../ui/Dialog'

const PAGES = [
  { title: 'Dashboard', path: '/dashboard', keywords: 'home progress' },
  { title: 'Learn', path: '/learn', keywords: 'lessons course curriculum' },
  { title: 'Practice', path: '/practice', keywords: 'topics plans interviews' },
  { title: 'Problems', path: '/problems', keywords: 'library solve search' },
  { title: 'Topics', path: '/topics', keywords: 'guides algorithms' },
  { title: 'Study plans', path: '/study-plans', keywords: 'roadmap path' },
  { title: 'Mock interviews', path: '/interviews', keywords: 'timed interview' },
  { title: 'Bookmarks', path: '/bookmarks', keywords: 'saved problems' },
  { title: 'My lists', path: '/lists', keywords: 'collections' },
  { title: 'Statistics', path: '/statistics', keywords: 'analytics activity' },
  { title: 'Achievements', path: '/achievements', keywords: 'badges awards' },
  { title: 'Submission history', path: '/submissions', keywords: 'attempts code' },
  { title: 'Settings', path: '/settings', keywords: 'account preferences' },
]

const FIRST = ['/dashboard', '/learn', '/settings']

export function QuickSwitcher() {
  const navigate = useNavigate()
  const listId = useId()
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)
  const settled = useDebounced(text.trim(), 180)
  const short = useShortMenus()
  // A newcomer sees the same few pages as in the menu, but can still search for the rest.
  const matches = PAGES.filter((page) => (!short || text.trim() !== '' || FIRST.includes(page.path)) && `${page.title} ${page.keywords}`.toLowerCase().includes(text.trim().toLowerCase()))
  const [problems, setProblems] = useState<ProblemSummary[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState(false)
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.key.toLowerCase() !== 'k') return
      if ((event.target as HTMLElement | null)?.closest('.monaco-editor')) return
      event.preventDefault()
      setOpen((value) => !value)
    }
    window.addEventListener('keydown', onShortcut)
    return () => window.removeEventListener('keydown', onShortcut)
  }, [])

  useEffect(() => {
    if (!open) return
    setText('')
    setActive(0)
    requestAnimationFrame(() => input.current?.focus())
  }, [open])

  useEffect(() => {
    if (!open || !settled || text.trim() !== settled) {
      setProblems([])
      setSearching(false)
      setSearchError(false)
      return
    }
    const controller = new AbortController()
    let current = true
    setSearching(true)
    setSearchError(false)
    void api<Page<ProblemSummary>>(`/problems${query({ search: settled, page: 1, pageSize: 6, sort: 'number', order: 'asc' })}`, { signal: controller.signal })
      .then((result) => {
        if (current) setProblems(result.items)
      })
      .catch((error: unknown) => {
        if (current && !(error instanceof DOMException && error.name === 'AbortError')) {
          setProblems([])
          setSearchError(true)
        }
      })
      .finally(() => {
        if (current) setSearching(false)
      })
    return () => {
      current = false
      controller.abort()
    }
  }, [open, settled, text])

  const options = [
    ...matches.map((page) => ({ type: 'page' as const, label: page.title, path: page.path })),
    ...problems.map((problem) => ({ type: 'problem' as const, label: problem.title, path: `/problems/${problem.slug}`, problem })),
  ]

  function choose(path: string) {
    setOpen(false)
    navigate(path)
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' && options.length) {
      event.preventDefault()
      setActive((index) => (index + 1) % options.length)
    } else if (event.key === 'ArrowUp' && options.length) {
      event.preventDefault()
      setActive((index) => (index - 1 + options.length) % options.length)
    } else if (event.key === 'Enter' && options[active]) {
      event.preventDefault()
      choose(options[active]!.path)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Quick switcher"
        className="inline-flex h-8 items-center gap-2 rounded-md border border-line px-2.5 text-sm text-ink-3 transition-colors hover:border-line-strong hover:bg-hover hover:text-ink"
      >
        <Search size={15} aria-hidden />
        <span className="hidden md:inline">Search</span>
        <kbd className="hidden rounded border border-line bg-canvas px-1.5 py-0.5 text-[11px] text-ink-3 sm:inline">{isMac ? '⌘ K' : 'Ctrl K'}</kbd>
      </button>

      <Modal open={open} title="Go to" onClose={() => setOpen(false)}>
        <label className="relative mt-3 block">
          <span className="sr-only">Search pages and problems</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
          <input
            ref={input}
            role="combobox"
            aria-label="Search pages and problems"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={options[active] ? `${listId}-${active}` : undefined}
            autoComplete="off"
            placeholder="Search pages or problems…"
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setActive(0)
            }}
            onKeyDown={onInputKeyDown}
            className="h-11 w-full rounded-md border border-line-strong bg-panel pl-10 pr-3 text-sm placeholder:text-ink-3 focus:border-accent focus:outline-none"
          />
        </label>

        <div id={listId} role="listbox" aria-label="Quick switcher results" className="mt-3 max-h-[min(52vh,360px)] overflow-y-auto">
          {options.map((option, index) => (
            <button
              id={`${listId}-${index}`}
              key={`${option.type}-${option.path}`}
              type="button"
              role="option"
              aria-selected={active === index}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(option.path)}
              className={`flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left text-sm ${active === index ? 'bg-hover text-ink' : 'text-ink-2 hover:bg-hover'}`}
            >
              <span className="min-w-0 truncate">{option.label}</span>
              {option.type === 'problem' ? (
                <span className="flex shrink-0 items-center gap-2 text-xs text-ink-3">
                  <span>#{option.problem.number}</span>
                  <DifficultyBadge value={option.problem.difficulty} />
                </span>
              ) : (
                <span className="text-xs text-ink-3">Open</span>
              )}
            </button>
          ))}
          {searching && <p className="px-3 py-2 text-sm text-ink-3">Searching problems…</p>}
          {searchError && <p className="px-3 py-2 text-sm text-ink-3">Problem search is unavailable right now.</p>}
          {!searching && !searchError && text.trim() && matches.length === 0 && problems.length === 0 && (
            <p className="px-3 py-3 text-sm text-ink-3">No pages or problems found.</p>
          )}
          {!text.trim() && <p className="px-3 py-3 text-xs text-ink-3">Use ↑ and ↓ to move, then Enter to open.</p>}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs text-ink-3">
          <span>Search Bytepath</span>
          <span className="flex items-center gap-1"><ArrowUp size={12} aria-hidden /><ArrowDown size={12} aria-hidden /> navigate</span>
        </div>
      </Modal>
    </>
  )
}
