import { Copy, SquarePen } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { LANGUAGE_LABELS, type SubmissionDetail } from '../../shared/types'
import { ApiError } from '../api/client'
import { useDraft, useSubmission } from '../api/queries'
import { VerdictLabel } from '../components/ui/Badges'
import { Button, ButtonLink } from '../components/ui/Button'
import { BackLink, Card } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/Dialog'
import { EmptyState, ErrorState, PageSpinner } from '../components/ui/States'
import { useToast } from '../components/ui/Toast'
import { CaseView } from '../components/workspace/CaseView'
import { CodeEditor } from '../components/workspace/CodeEditor'
import { ErrorOutput } from '../components/workspace/ResultsPanel'
import { useUser } from '../hooks/useAuth'
import { storage, useTitle } from '../hooks/useBrowser'
import { drafts, LANGUAGE_KEY } from '../lib/drafts'
import { formatDateTime, formatMemory, formatRuntime } from '../lib/format'

export default function SubmissionPage() {
  const { id = '' } = useParams()
  const { data, isPending, error, refetch } = useSubmission(id)
  useTitle(data && `Submission for ${data.problem.title}`)

  if (isPending) return <PageSpinner />
  if (data) return <Submission submission={data} />
  if (error instanceof ApiError && error.status === 404) {
    return <EmptyState title="There’s no submission at this address" action={<ButtonLink to="/submissions">Submission history</ButtonLink>} />
  }
  return <ErrorState error={error} onRetry={() => void refetch()} />
}

function Submission({ submission: s }: { submission: SubmissionDetail }) {
  const user = useUser()
  const navigate = useNavigate()
  const toast = useToast()
  const [confirming, setConfirming] = useState(false)
  const remoteDraft = useDraft(s.problem.slug, s.language)

  function openInEditor() {
    drafts.set(user.id, s.problem.slug, s.language, s.code)
    storage.set(LANGUAGE_KEY, s.language)
    navigate(`/problems/${s.problem.slug}`)
  }
  function requestOpen() {
    if (remoteDraft.isPending || remoteDraft.isError) {
      toast(remoteDraft.isPending ? 'Your saved draft is still loading. Try again in a moment.' : 'Could not check your saved draft. Try again when you are connected.', 'error')
      return
    }
    const draft = remoteDraft.data?.code ?? drafts.get(user.id, s.problem.slug, s.language)
    if (draft !== null && draft !== s.code) setConfirming(true)
    else openInEditor()
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(s.code)
      toast('Code copied')
    } catch {
      toast('Your browser didn’t allow copying. Select the code and copy it instead.', 'error')
    }
  }

  const facts = [
    ['Test cases', `${s.passed} of ${s.total} passed`],
    ['Runtime', formatRuntime(s.runtimeMs)],
    ['Memory', formatMemory(s.memoryKb)],
    ['Language', LANGUAGE_LABELS[s.language]],
    ['Submitted', formatDateTime(s.createdAt)],
  ]

  return (
    <div className="space-y-6">
      <div>
        <BackLink to="/submissions">Submission history</BackLink>
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          <Link to={`/problems/${s.problem.slug}`} className="hover:underline">
            {s.problem.title}
          </Link>
        </h1>
        <VerdictLabel verdict={s.verdict} className="mt-2 !text-lg" />
      </div>

      <dl className="flex flex-wrap gap-x-10 gap-y-3 border-y border-line py-4">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-ink-3">{label}</dt>
            <dd className="mt-0.5">{value}</dd>
          </div>
        ))}
      </dl>

      {s.errorMessage && <ErrorOutput>{s.errorMessage}</ErrorOutput>}
      {s.failedCase && (
        <Card title={`Case ${s.failedCase.index + 1} of ${s.total}`}>
          <CaseView result={s.failedCase} />
        </Card>
      )}

      <Card
        title="Code"
        flush
        action={
          <span className="flex gap-1">
            <Button size="sm" variant="ghost" icon={<Copy size={14} aria-hidden />} onClick={copy}>
              Copy
            </Button>
            <Button size="sm" variant="ghost" loading={remoteDraft.isPending} icon={<SquarePen size={14} aria-hidden />} onClick={requestOpen}>
              Open in editor
            </Button>
          </span>
        }
      >
        <div style={{ height: Math.min(640, s.code.split('\n').length * 22.4 + 40) }}>
          <CodeEditor language={s.language} value={s.code} fontSize={14} readOnly path={`submission/${s.id}`} />
        </div>
      </Card>

      <ConfirmDialog open={confirming} title="Replace your current draft?" confirmLabel="Replace draft" onConfirm={openInEditor} onClose={() => setConfirming(false)}>
        You have unsubmitted {LANGUAGE_LABELS[s.language]} code saved for this problem. Opening this submission will replace it on this device and in your account.
      </ConfirmDialog>
    </div>
  )
}
