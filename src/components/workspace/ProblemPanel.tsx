import { ChevronRight } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Link } from 'react-router-dom'
import { LANGUAGE_LABELS, type ProblemDetail } from '../../../shared/types'
import { useSubmissions } from '../../api/queries'
import { formatPercent, formatRuntime, plural, timeAgo } from '../../lib/format'
import { SaveButton } from '../problems/SaveDialog'
import { DifficultyBadge, StatusIcon, VerdictLabel } from '../ui/Badges'
import { Button } from '../ui/Button'
import { RichText } from '../ui/RichText'
import { EmptyState, ErrorState, SkeletonRows } from '../ui/States'
import { TabPanel, Tabs } from '../ui/Tabs'

export type ProblemTab = 'description' | 'editorial' | 'submissions'

interface Props {
  problem: ProblemDetail
  /** During a mock interview, anything that gives the solution away is hidden. */
  locked: boolean
  tab: ProblemTab
  onTab: (tab: ProblemTab) => void
}

export function ProblemPanel({ problem, locked, tab, onTab }: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-panel">
      <Tabs
        idBase="problem"
        label="Problem"
        className="h-12 shrink-0 border-b border-line px-3"
        value={tab}
        onChange={onTab}
        tabs={[
          { id: 'description', label: 'Description' },
          { id: 'editorial', label: 'Editorial' },
          { id: 'submissions', label: 'Submissions' },
        ]}
      />
      <TabPanel idBase="problem" value={tab} className="min-h-0 flex-1 overflow-auto">
        {tab === 'description' && <Description problem={problem} locked={locked} />}
        {tab === 'editorial' &&
          (locked ? (
            <EmptyState title="Locked during your interview">The editorial opens when you finish or time runs out.</EmptyState>
          ) : (
            <EditorialView problem={problem} />
          ))}
        {tab === 'submissions' && <Submissions slug={problem.slug} />}
      </TabPanel>
    </div>
  )
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2 className="mb-2 font-semibold">{title}</h2>
    {children}
  </section>
)

function Description({ problem, locked }: { problem: ProblemDetail; locked: boolean }) {
  return (
    <article className="space-y-7 p-5">
      <header>
        <div className="flex items-start justify-between gap-4">
          <h1 className="font-display text-xl font-semibold tracking-tight">
            {problem.number}. {problem.title}
          </h1>
          <SaveButton problem={problem} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-3">
          <DifficultyBadge value={problem.difficulty} />
          {problem.status !== 'todo' && (
            <span className="inline-flex items-center gap-1.5 capitalize">
              <StatusIcon status={problem.status} /> {problem.status}
            </span>
          )}
          {problem.acceptanceRate !== null && (
            <span>
              {formatPercent(problem.acceptanceRate)} accepted of {plural(problem.totalSubmissions, 'submission')}
            </span>
          )}
        </div>
      </header>

      <RichText text={problem.description} />

      <div className="space-y-5">
        {problem.examples.map((example, i) => (
          <section key={i}>
            <h2 className="mb-2 font-semibold">Example {i + 1}</h2>
            <div className="space-y-1.5 border-l-2 border-line-strong pl-4 font-mono text-sm">
              <p className="break-words">
                <span className="text-ink-3">Input: </span>
                {example.input}
              </p>
              <p className="break-words">
                <span className="text-ink-3">Output: </span>
                {example.output}
              </p>
              {example.explanation && <p className="font-sans text-ink-2">{example.explanation}</p>}
            </div>
          </section>
        ))}
      </div>

      <details className="group rounded-md border border-line">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-medium text-ink-2 hover:text-ink">
          <ChevronRight size={15} className="text-ink-3 transition-transform group-open:rotate-90" aria-hidden />
          New to this editor? How your code is run
        </summary>
        <ul className="list-disc space-y-1.5 pb-3 pl-9 pr-3 text-ink-2 marker:text-ink-3">
          <li>Write your code inside the function that’s already there. Keep its name and its parameters.</li>
          <li>The parameters already hold the input, so there is nothing to read in.</li>
          <li>Return your answer. Printed text is shown to you for debugging but isn’t checked.</li>
          <li>Run tries the sample cases. Submit checks every case and records the attempt.</li>
        </ul>
      </details>

      <Section title="Input and output">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-ink-2">
          <dt className="text-ink-3">Input</dt>
          <dd>
            <RichText text={problem.inputFormat} />
          </dd>
          <dt className="text-ink-3">Output</dt>
          <dd>
            <RichText text={problem.outputFormat} />
          </dd>
        </dl>
      </Section>

      <Section title="Constraints">
        <ul className="list-disc space-y-1 pl-5 text-ink-2 marker:text-ink-3">
          {problem.constraints.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </Section>

      {locked ? (
        <p className="text-sm text-ink-3">Topics and hints are hidden during your interview.</p>
      ) : (
        <>
          <Section title="Topics">
            <div className="flex flex-wrap gap-2">
              {problem.topics.map((t) => (
                <Link key={t.slug} to={`/topics/${t.slug}`} className="rounded-md border border-line-strong px-2.5 py-1 text-sm text-ink-2 transition-colors hover:bg-hover hover:text-ink">
                  {t.name}
                </Link>
              ))}
            </div>
          </Section>

          <Section title="Hints">
            <div className="divide-y divide-line rounded-md border border-line">
              {problem.hints.map((hint, i) => (
                <details key={i} className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-medium text-ink-2 hover:text-ink">
                    <ChevronRight size={15} className="text-ink-3 transition-transform group-open:rotate-90" aria-hidden />
                    Hint {i + 1}
                  </summary>
                  <p className="px-3 pb-3 pl-9 text-ink-2">{hint}</p>
                </details>
              ))}
            </div>
          </Section>
        </>
      )}
    </article>
  )
}

function EditorialView({ problem }: { problem: ProblemDetail }) {
  const [revealed, setRevealed] = useState(problem.status === 'solved')
  if (!revealed) {
    return (
      <EmptyState title="The editorial contains the full solution" action={<Button onClick={() => setRevealed(true)}>Show editorial</Button>}>
        You’ll learn more by trying first. If you’re stuck, the hints under Description give less away.
      </EmptyState>
    )
  }
  const { approach, time, space, code } = problem.editorial
  return (
    <article className="space-y-7 p-5">
      <Section title="Approach">
        <RichText text={approach} />
      </Section>
      <Section title="Complexity">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
          <dt className="text-ink-3">Time</dt>
          <dd>{time}</dd>
          <dt className="text-ink-3">Space</dt>
          <dd>{space}</dd>
        </dl>
      </Section>
      <Section title="Solution in Python">
        <pre className="overflow-x-auto rounded-md border border-line bg-canvas p-4 font-mono text-sm leading-relaxed">{code}</pre>
      </Section>
    </article>
  )
}

function Submissions({ slug }: { slug: string }) {
  const { data, isPending, error, refetch } = useSubmissions({ problem: slug, pageSize: 20 })
  if (isPending) return <SkeletonRows count={4} />
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  if (!data.items.length) return <EmptyState title="No submissions yet">Submit your solution and each attempt will be listed here.</EmptyState>
  return (
    <>
      <ul className="divide-y divide-line">
        {data.items.map((s) => (
          <li key={s.id}>
            <Link to={`/submissions/${s.id}`} className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-raised focus-visible:-outline-offset-2">
              <span>
                <VerdictLabel verdict={s.verdict} />
                <span className="mt-0.5 block text-sm text-ink-3">{timeAgo(s.createdAt)}</span>
              </span>
              <span className="text-right text-sm text-ink-2">
                {LANGUAGE_LABELS[s.language]}
                <span className="mt-0.5 block text-ink-3">{formatRuntime(s.runtimeMs)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {data.total > data.items.length && (
        <p className="border-t border-line px-5 py-3 text-sm">
          <Link to={`/submissions?problem=${slug}`} className="text-accent hover:underline">
            View all {data.total} submissions
          </Link>
        </p>
      )}
    </>
  )
}
