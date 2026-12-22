import clsx from 'clsx'
import { X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { LANGUAGE_LABELS, LANGUAGES } from '../../shared/types'
import { useSubmissions } from '../api/queries'
import { VerdictLabel } from '../components/ui/Badges'
import { Button, ButtonLink } from '../components/ui/Button'
import { PageHeader } from '../components/ui/Card'
import { Select } from '../components/ui/Field'
import { Pagination } from '../components/ui/Pagination'
import { EmptyState, ErrorState, SkeletonRows } from '../components/ui/States'
import { useTitle } from '../hooks/useBrowser'
import { formatDateTime, formatRuntime, timeAgo } from '../lib/format'

const PAGE_SIZE = 20
const VERDICTS = ['Accepted', 'Wrong Answer', 'Runtime Error', 'Compilation Error', 'Time Limit Exceeded']
const COLUMNS = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 md:grid-cols-[minmax(0,1fr)_190px_100px_90px_120px]'

export default function SubmissionsPage() {
  useTitle('Submission history')
  const [params, setParams] = useSearchParams()
  const get = (key: string) => params.get(key) ?? ''
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (key !== 'page') next.delete('page')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const page = Math.max(1, Number(get('page')) || 1)
  const { data, isPending, isPlaceholderData, error, refetch } = useSubmissions({
    problem: get('problem'),
    verdict: get('verdict'),
    language: get('language'),
    page,
    pageSize: PAGE_SIZE,
  })
  const filtered = ['problem', 'verdict', 'language'].some((k) => get(k))
  const problemTitle = get('problem') && (data?.items[0]?.problem.title ?? get('problem'))

  return (
    <>
      <PageHeader title="Submission history">{problemTitle && <>Showing attempts at {problemTitle}</>}</PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <Select label="Result" value={get('verdict')} onChange={(e) => update('verdict', e.target.value)}>
          <option value="">Any result</option>
          {VERDICTS.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </Select>
        <Select label="Language" value={get('language')} onChange={(e) => update('language', e.target.value)}>
          <option value="">Any language</option>
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {LANGUAGE_LABELS[l]}
            </option>
          ))}
        </Select>
        {filtered && (
          <Button variant="ghost" icon={<X size={14} />} onClick={() => setParams({}, { replace: true })}>
            Clear
          </Button>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-panel">
        <div className={clsx(COLUMNS, 'hidden h-10 border-b border-line text-sm text-ink-3 md:grid')} aria-hidden>
          <span>Problem</span>
          <span>Result</span>
          <span>Language</span>
          <span>Runtime</span>
          <span className="text-right">Submitted</span>
        </div>
        {isPending ? (
          <SkeletonRows count={8} />
        ) : error ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : !data.items.length ? (
          filtered ? (
            <EmptyState title="No submissions match these filters" />
          ) : (
            <EmptyState title="No submissions yet" action={<ButtonLink to="/problems" variant="primary">Find a problem</ButtonLink>}>
              Every solution you submit is kept here with its code and result.
            </EmptyState>
          )
        ) : (
          <ul className={clsx('divide-y divide-line transition-opacity', isPlaceholderData && 'opacity-60')}>
            {data.items.map((s) => (
              <li key={s.id}>
                <Link to={`/submissions/${s.id}`} className={clsx(COLUMNS, 'min-h-12 py-2.5 transition-colors hover:bg-raised focus-visible:-outline-offset-2')}>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{s.problem.title}</span>
                    <span className="block text-sm text-ink-3 md:hidden">
                      {LANGUAGE_LABELS[s.language]}, {timeAgo(s.createdAt)}
                    </span>
                  </span>
                  <VerdictLabel verdict={s.verdict} />
                  <span className="hidden text-sm text-ink-2 md:block">{LANGUAGE_LABELS[s.language]}</span>
                  <span className="hidden text-sm tabular-nums text-ink-2 md:block">{formatRuntime(s.runtimeMs)}</span>
                  <time dateTime={s.createdAt} title={formatDateTime(s.createdAt)} className="hidden text-right text-sm text-ink-3 md:block">
                    {timeAgo(s.createdAt)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      {data && <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={(p) => update('page', p === 1 ? '' : String(p))} />}
    </>
  )
}
