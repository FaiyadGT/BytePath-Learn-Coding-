import clsx from 'clsx'
import { ChevronLeft, ChevronRight, List, Play } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { Language, ProblemDetail } from '../../shared/types'
import { ApiError } from '../api/client'
import { useDeleteDraft, useDraft, useProblem, useRunCode, useSaveDraft, useSubmitCode } from '../api/queries'
import { useInInterview } from '../api/progress'
import { InterviewBar } from '../components/interview/InterviewBar'
import { Logo } from '../components/layout/Logo'
import { UserMenu } from '../components/layout/UserMenu'
import { Button, ButtonLink, IconButton } from '../components/ui/Button'
import { EmptyState, ErrorState, PageSpinner } from '../components/ui/States'
import { useToast } from '../components/ui/Toast'
import { CodeEditor } from '../components/workspace/CodeEditor'
import { EditorToolbar, FONT } from '../components/workspace/EditorToolbar'
import { ProblemPanel, type ProblemTab } from '../components/workspace/ProblemPanel'
import { type Outcome, ResultsPanel } from '../components/workspace/ResultsPanel'
import { useUser } from '../hooks/useAuth'
import { useDebounced, useMediaQuery, useStored, useTitle } from '../hooks/useBrowser'
import { drafts, LANGUAGE_KEY, parseLanguage } from '../lib/drafts'
import { formatCode } from '../lib/format-code'
import { lineToMark } from '../lib/recovery'

export default function ProblemPage() {
  const { slug = '' } = useParams()
  const { data, isPending, error, refetch } = useProblem(slug)
  useTitle(data?.title)

  if (isPending) return <PageSpinner />
  if (!data) {
    const missing = error instanceof ApiError && error.status === 404
    return (
      <div className="grid min-h-screen place-items-center">
        {missing ? (
          <EmptyState title="There’s no problem at this address" action={<ButtonLink to="/problems">Browse problems</ButtonLink>} />
        ) : (
          <ErrorState error={error} onRetry={() => void refetch()} />
        )}
      </div>
    )
  }
  // The key gives every problem its own editor, results and tabs.
  return <Workspace key={data.slug} problem={data} />
}

const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent)
const MOD = isMac ? '⌘' : 'Ctrl'

const Handle = ({ direction }: { direction: 'horizontal' | 'vertical' }) => (
  <PanelResizeHandle
    aria-label={direction === 'horizontal' ? 'Resize problem and editor' : 'Resize editor and results'}
    className={clsx(
      'group relative shrink-0 bg-line transition-colors hover:bg-accent focus-visible:bg-accent data-[resize-handle-state=drag]:bg-accent',
      direction === 'horizontal' ? 'w-px' : 'h-px',
    )}
  >
    {/* A larger invisible target than the one-pixel line. */}
    <span className={clsx('absolute z-10', direction === 'horizontal' ? '-inset-x-1.5 inset-y-0' : '-inset-y-1.5 inset-x-0')} />
  </PanelResizeHandle>
)

function Workspace({ problem }: { problem: ProblemDetail }) {
  const user = useUser()
  const toast = useToast()
  const navigate = useNavigate()
  const wide = useMediaQuery('(min-width: 900px)')

  const [language, setLanguage] = useStored<Language>(LANGUAGE_KEY, 'python', parseLanguage)
  const [fontSize, setFontSize] = useStored('bytepath:font-size', FONT.initial, (raw) => {
    const n = Number(raw)
    return n >= FONT.min && n <= FONT.max ? n : null
  })
  const [codes, setCodes] = useState<Partial<Record<Language, string>>>({})
  const remoteDraft = useDraft(problem.slug, language)
  const saveDraft = useSaveDraft(problem.slug, language)
  const deleteDraft = useDeleteDraft(problem.slug, language)
  const dirtyLanguages = useRef(new Set<Language>())
  const attemptedSync = useRef(new Map<Language, string>())
  const starter = problem.starterCode[language]
  const code = codes[language] ?? drafts.get(user.id, problem.slug, language) ?? starter
  const settledCode = useDebounced(code, 750)

  useEffect(() => {
    if (remoteDraft.isPending || remoteDraft.isFetching || dirtyLanguages.current.has(language)) return
    const local = drafts.get(user.id, problem.slug, language)
    const remote = remoteDraft.data
    const localUpdatedAt = drafts.updatedAt(user.id, problem.slug, language)
    const localIsNewer = local !== null && (!localUpdatedAt || !remote?.updatedAt || localUpdatedAt >= remote.updatedAt)
    if (localIsNewer) return
    if (remote?.code !== null && remote?.code !== undefined) {
      drafts.set(user.id, problem.slug, language, remote.code)
      setCodes((all) => ({ ...all, [language]: remote.code! }))
    }
  }, [language, problem.slug, remoteDraft.data, remoteDraft.isFetching, remoteDraft.isPending, user.id])

  useEffect(() => {
    if (remoteDraft.isPending || remoteDraft.isFetching || !remoteDraft.data || settledCode !== code || saveDraft.isPending || deleteDraft.isPending) return
    if (code === starter) {
      if (remoteDraft.data.code !== null && attemptedSync.current.get(language) !== code) {
        attemptedSync.current.set(language, code)
        deleteDraft.mutate()
      }
    } else if (remoteDraft.data.code !== code) {
      if (attemptedSync.current.get(language) !== code) {
        attemptedSync.current.set(language, code)
        saveDraft.mutate(code)
      }
    }
  }, [code, deleteDraft.isPending, deleteDraft.mutate, language, remoteDraft.data, remoteDraft.isFetching, remoteDraft.isPending, saveDraft.isPending, saveDraft.mutate, settledCode, starter])

  const [problemTab, setProblemTab] = useState<ProblemTab>('description')
  const [resultTab, setResultTab] = useState<'cases' | 'result'>('cases')
  const [outcome, setOutcome] = useState<Outcome>({ kind: 'idle' })
  /** Cleared by the next edit, since line numbers move. */
  const [marked, setMarked] = useState<{ line: number; language: Language } | null>(null)
  const [mobileView, setMobileView] = useState<'problem' | 'code'>('problem')

  const setCode = useCallback(
    (next: string) => {
      setMarked(null)
      dirtyLanguages.current.add(language)
      if (attemptedSync.current.get(language) !== next) attemptedSync.current.delete(language)
      setCodes((all) => ({ ...all, [language]: next }))
      if (next === problem.starterCode[language]) drafts.remove(user.id, problem.slug, language)
      else drafts.set(user.id, problem.slug, language, next)
    },
    [language, problem, user.id],
  )

  const run = useRunCode(problem.slug)
  const submit = useSubmitCode(problem.slug)
  const pending = outcome.kind === 'pending'
  const locked = useInInterview(problem.slug)
  const draftSyncStatus = remoteDraft.isPending || remoteDraft.isFetching
    ? 'Loading draft…'
    : remoteDraft.isError
      ? 'Local only'
      : saveDraft.isPending || deleteDraft.isPending
        ? 'Saving…'
        : saveDraft.isError || deleteDraft.isError
          ? 'Sync failed'
          : settledCode !== code
            ? 'Unsaved'
            : 'Synced'

  async function execute(action: 'run' | 'submit') {
    if (pending) return
    setResultTab('result')
    setMobileView('code')
    setOutcome({ kind: 'pending', action, language })
    setMarked(null)
    const mark = (result: Parameters<typeof lineToMark>[0]) => {
      const line = language === 'python' ? lineToMark(result, code) : null
      // Typing during the run may have moved the line.
      if (line !== null && latest.current.code === code) setMarked({ line, language })
    }
    try {
      const attempt = { language, code }
      if (action === 'run') {
        const result = await run.mutateAsync(attempt)
        setOutcome({ kind: 'run', result, language, code })
        mark(result)
      } else {
        const { submission, earned } = await submit.mutateAsync(attempt)
        setOutcome({ kind: 'submit', submission })
        mark(submission)
        for (const a of earned) toast(`Achievement earned: ${a.title}`)
      }
    } catch (error) {
      setOutcome({ kind: 'error', error })
    }
  }

  const latest = useRef({ code, language })
  useEffect(() => {
    latest.current = { code, language }
  })

  async function format() {
    try {
      const formatted = await formatCode(language, code)
      // Loading the formatter takes a moment; never overwrite what was typed meanwhile.
      const now = latest.current
      if (now.code === code && now.language === language) setCode(formatted)
    } catch {
      toast('This code can’t be formatted until its syntax errors are fixed.', 'error')
    }
  }

  // Captured on the window so the shortcuts win over Monaco's own Ctrl+Enter.
  const shortcuts = useRef({ execute, format })
  useEffect(() => {
    shortcuts.current = { execute, format }
  })
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = isMac ? e.metaKey : e.ctrlKey
      let action: (() => void) | null = null
      if (mod && e.key === 'Enter') action = () => shortcuts.current.execute('submit')
      else if (mod && e.key === "'") action = () => shortcuts.current.execute('run')
      else if (e.shiftKey && e.altKey && e.code === 'KeyF') action = () => shortcuts.current.format()
      if (!action) return
      e.preventDefault()
      e.stopPropagation()
      action()
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [])

  const problemPanel = <ProblemPanel problem={problem} locked={locked} tab={problemTab} onTab={setProblemTab} />
  const codePanel = (
    <PanelGroup direction="vertical" autoSaveId="bytepath-code">
      <Panel defaultSize={60} minSize={20}>
        <div className="flex h-full flex-col bg-panel">
          <EditorToolbar
            language={language}
            onLanguage={setLanguage}
            fontSize={fontSize}
            onFontSize={setFontSize}
            syncStatus={draftSyncStatus}
            onFormat={format}
            onReset={() => setCode(starter)}
            canReset={code !== starter}
          />
          <div className="min-h-0 flex-1">
            <CodeEditor language={language} value={code} onChange={setCode} fontSize={fontSize} path={`${problem.slug}/${language}`} errorLine={marked?.language === language ? marked.line : null} />
          </div>
        </div>
      </Panel>
      <Handle direction="vertical" />
      <Panel defaultSize={40} minSize={15}>
        <ResultsPanel problem={problem} outcome={outcome} tab={resultTab} onTab={setResultTab} coached={!locked} />
      </Panel>
    </PanelGroup>
  )

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-center gap-1 border-b border-line px-3">
        <Logo compact className="mr-2" />
        <Link to="/problems" className="flex h-8 items-center gap-2 rounded-md px-2 text-sm text-ink-2 transition-colors hover:bg-hover hover:text-ink">
          <List size={16} aria-hidden />
          <span className="hidden md:inline">Problems</span>
          <span className="sr-only md:hidden">Problems</span>
        </Link>
        <IconButton label="Previous problem" disabled={!problem.prev} onClick={() => navigate(`/problems/${problem.prev}`)}>
          <ChevronLeft size={17} />
        </IconButton>
        <IconButton label="Next problem" disabled={!problem.next} onClick={() => navigate(`/problems/${problem.next}`)}>
          <ChevronRight size={17} />
        </IconButton>
        <div className="ml-auto flex items-center gap-2">
          <Button
            size="sm"
            icon={<Play size={14} aria-hidden />}
            title={`Run the sample cases (${MOD}+')`}
            loading={outcome.kind === 'pending' && outcome.action === 'run'}
            disabled={pending}
            onClick={() => execute('run')}
          >
            <span>
              Run<span className="hidden sm:inline"> code</span>
            </span>
          </Button>
          <Button
            size="sm"
            variant="primary"
            title={`Check every case (${MOD}+Enter)`}
            loading={outcome.kind === 'pending' && outcome.action === 'submit'}
            disabled={pending}
            onClick={() => execute('submit')}
          >
            Submit
          </Button>
          <span className="ml-1.5">
            <UserMenu />
          </span>
        </div>
      </header>
      <InterviewBar />

      {wide ? (
        <PanelGroup direction="horizontal" autoSaveId="bytepath-workspace" className="min-h-0 flex-1">
          <Panel defaultSize={42} minSize={25}>
            {problemPanel}
          </Panel>
          <Handle direction="horizontal" />
          <Panel defaultSize={58} minSize={30}>
            {codePanel}
          </Panel>
        </PanelGroup>
      ) : (
        <>
          <div className="min-h-0 flex-1">{mobileView === 'problem' ? problemPanel : codePanel}</div>
          <div className="grid shrink-0 grid-cols-2 gap-1 border-t border-line bg-panel p-1.5" role="group" aria-label="View">
            {(['problem', 'code'] as const).map((view) => (
              <button
                key={view}
                type="button"
                aria-pressed={mobileView === view}
                onClick={() => setMobileView(view)}
                className={clsx('h-10 rounded-md text-sm font-medium capitalize', mobileView === view ? 'bg-hover text-ink' : 'text-ink-3')}
              >
                {view}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
