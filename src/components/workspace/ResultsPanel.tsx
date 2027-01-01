import clsx from 'clsx'
import { Check, Minus, X } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import type { CaseStatus, Language, ProblemDetail, RunResult, SubmissionDetail } from '../../../shared/types'
import { errorMessage } from '../../api/client'
import { formatMemory, formatRuntime } from '../../lib/format'
import { recover } from '../../lib/recovery'
import { RawError, RecoveryCard } from '../learn/RecoveryCard'
import { ButtonLink } from '../ui/Button'
import { VerdictLabel } from '../ui/Badges'
import { TabPanel, Tabs } from '../ui/Tabs'
import { CaseView, InputBlock, ValueBlock } from './CaseView'
import { RunningNote } from './RunningNote'

export type Outcome =
  | { kind: 'idle' }
  | { kind: 'pending'; action: 'run' | 'submit'; language: Language }
  | { kind: 'run'; result: RunResult; language: Language; code: string }
  | { kind: 'submit'; submission: SubmissionDetail }
  | { kind: 'error'; error: unknown }

const CASE_ICON: Record<CaseStatus, ReactNode> = {
  passed: <Check size={13} strokeWidth={3} className="text-pass" aria-label="passed" />,
  failed: <X size={13} strokeWidth={3} className="text-fail" aria-label="failed" />,
  error: <X size={13} strokeWidth={3} className="text-fail" aria-label="stopped" />,
  not_run: <Minus size={13} strokeWidth={3} className="text-ink-3" aria-label="not run" />,
}

function CasePicker({ count, active, onPick, status }: { count: number; active: number; onPick: (i: number) => void; status?: (i: number) => CaseStatus }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Test cases">
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          aria-pressed={i === active}
          onClick={() => onPick(i)}
          className={clsx(
            'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors',
            i === active ? 'bg-hover text-ink' : 'text-ink-3 hover:bg-raised hover:text-ink-2',
          )}
        >
          {status && CASE_ICON[status(i)]}
          Case {i + 1}
        </button>
      ))}
    </div>
  )
}

function Summary({ children, result }: { children: ReactNode; result: Pick<RunResult, 'passed' | 'total' | 'runtimeMs' | 'memoryKb'> }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-3">
      {children}
      <span className="tabular-nums">
        {result.passed} of {result.total} cases passed
      </span>
      {result.runtimeMs !== null && <span title="CPU time for all cases, including start-up">Runtime {formatRuntime(result.runtimeMs)}</span>}
      {result.memoryKb !== null && <span>Memory {formatMemory(result.memoryKb)}</span>}
    </div>
  )
}

export const ErrorOutput = ({ children }: { children: string }) => (
  <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-md border border-hard-mark/50 bg-canvas px-3 py-2.5 font-mono text-sm text-ink-2">
    {children}
  </pre>
)

function RunView({ result, language, code, coached }: { result: RunResult; language: Language; code: string; coached: boolean }) {
  // Open on the case that needs attention.
  const [active, setActive] = useState(() => Math.max(0, result.cases.findIndex((c) => c.status !== 'passed')))
  const recovery = coached ? recover({ ...result, failed: result.cases.find((c) => c.status === 'failed') ?? null, answer: 'return', code }, language) : null
  const compiled = result.verdict !== 'Compilation Error'
  return (
    <div className="space-y-4">
      <Summary result={result}>
        <VerdictLabel verdict={result.verdict} className="!text-lg" />
      </Summary>
      {recovery && <RecoveryCard recovery={recovery} />}
      {result.errorMessage && (recovery && language === 'python' ? <RawError message={result.errorMessage} /> : <ErrorOutput>{result.errorMessage}</ErrorOutput>)}
      {compiled && (
        <>
          <CasePicker count={result.cases.length} active={active} onPick={setActive} status={(i) => result.cases[i]!.status} />
          <CaseView result={result.cases[active]!} />
        </>
      )}
    </div>
  )
}

function SubmitView({ submission, next, coached }: { submission: SubmissionDetail; next: string | null; coached: boolean }) {
  const { failedCase, errorMessage: message, verdict } = submission
  const recovery = coached ? recover({ verdict, errorMessage: message, failed: failedCase, answer: 'return', code: submission.code }, submission.language) : null
  return (
    <div className="space-y-4">
      <Summary result={submission}>
        <VerdictLabel verdict={verdict} className="!text-lg" />
      </Summary>
      {recovery && <RecoveryCard recovery={recovery} />}
      {message && (recovery && submission.language === 'python' ? <RawError message={message} /> : <ErrorOutput>{message}</ErrorOutput>)}
      {verdict === 'Accepted' && (
        <div className="rounded-md border border-line bg-raised px-3 py-2.5 text-sm text-ink-2">
          <p className="font-medium text-ink">Quick review</p>
          <p className="mt-1">Before moving on, explain why your approach works and its time and space complexity.</p>
          <p className="mt-1 text-ink-3">This problem will return to your dashboard tomorrow, then at longer intervals as you solve it again.</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {verdict === 'Accepted' && next && (
          <ButtonLink to={`/problems/${next}`} size="sm">
            Next problem
          </ButtonLink>
        )}
        <ButtonLink to={`/submissions/${submission.id}`} size="sm" variant={verdict === 'Accepted' ? 'ghost' : 'secondary'}>
          View submission
        </ButtonLink>
      </div>
      {failedCase && (
        <div className="space-y-3 border-t border-line pt-4">
          <h3 className="font-medium">
            Case {failedCase.index + 1} of {submission.total}
          </h3>
          <CaseView result={failedCase} />
        </div>
      )}
    </div>
  )
}

export function ResultsPanel({
  problem,
  outcome,
  tab,
  onTab,
  coached,
}: {
  problem: ProblemDetail
  outcome: Outcome
  tab: 'cases' | 'result'
  onTab: (tab: 'cases' | 'result') => void
  /** Whether to suggest next steps after a failure. Off during a mock interview. */
  coached: boolean
}) {
  const [sample, setSample] = useState(0)
  const current = problem.sampleCases[sample]
  return (
    <div className="flex h-full min-h-0 flex-col bg-panel">
      <Tabs
        idBase="results"
        label="Test results"
        className="h-10 shrink-0 border-b border-line px-2"
        value={tab}
        onChange={onTab}
        tabs={[
          { id: 'cases', label: 'Sample cases' },
          { id: 'result', label: 'Result' },
        ]}
      />
      <TabPanel idBase="results" value={tab} className="min-h-0 flex-1 overflow-auto p-4">
        {tab === 'cases' && current && (
          <div className="space-y-4">
            <CasePicker count={problem.sampleCases.length} active={sample} onPick={setSample} />
            <div className="space-y-3">
              <InputBlock input={current.input} />
              <ValueBlock label="Expected output">{current.expected}</ValueBlock>
            </div>
          </div>
        )}
        {tab === 'result' && (
          <div aria-live="polite">
            {outcome.kind === 'idle' && (
              <p className="text-ink-3">
                Run your code to test it against the sample cases, or submit it to check all {problem.totalCases} cases.
              </p>
            )}
            {outcome.kind === 'pending' && (
              <RunningNote language={outcome.language}>{outcome.action === 'run' ? 'Running the sample cases…' : `Checking all ${problem.totalCases} cases…`}</RunningNote>
            )}
            {outcome.kind === 'error' && (
              <div role="alert">
                <p className="font-medium">Your code didn’t run</p>
                <p className="mt-1 max-w-prose text-ink-2">{errorMessage(outcome.error)}</p>
              </div>
            )}
            {outcome.kind === 'run' && <RunView result={outcome.result} language={outcome.language} code={outcome.code} coached={coached} />}
            {outcome.kind === 'submit' && <SubmitView submission={outcome.submission} next={problem.next} coached={coached} />}
          </div>
        )}
      </TabPanel>
    </div>
  )
}
