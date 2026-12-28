import clsx from 'clsx'
import { ArrowDown, ArrowUp, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DIFFICULTIES } from '../../shared/types'
import { useProblems, useTopics } from '../api/queries'
import { NewcomerNotice } from '../components/learn/NewcomerNotice'
import { ProblemRows, ProblemTableHead } from '../components/problems/ProblemTable'
import { Button } from '../components/ui/Button'
import { PageHeader } from '../components/ui/Card'
import { Select } from '../components/ui/Field'
import { Pagination } from '../components/ui/Pagination'
import { EmptyState, ErrorState, SkeletonRows } from '../components/ui/States'
import { useDebounced, useTitle } from '../hooks/useBrowser'

const PAGE_SIZE = 20

type SortKey = 'number' | 'title' | 'difficulty' | 'acceptance'
const SORTS: { value: SortKey; label: string }[] = [
  { value: 'number', label: 'Number' },
  { value: 'title', label: 'Title' },
  { value: 'difficulty', label: 'Difficulty' },
  { value: 'acceptance', label: 'Acceptance' },
]

export default function ProblemsPage() {
  useTitle('Problems')
  // Filters live in the URL, so they survive reloads, the back button and sharing.
  const [params, setParams] = useSearchParams()
  const get = (key: string) => params.get(key) ?? ''
  const update = (changes: Record<string, string>) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (!('page' in changes)) next.delete('page')
        for (const [key, value] of Object.entries(changes)) value ? next.set(key, value) : next.delete(key)
        return next
      },
      { replace: true },
    )

  const [search, setSearch] = useState(get('search'))
  const settled = useDebounced(search.trim(), 250)
  useEffect(() => {
    if (settled !== get('search')) update({ search: settled })
    // Only typing should trigger this, not other changes to the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled])

  const sort = (get('sort') || 'number') as SortKey
  const order = get('order') === 'desc' ? 'desc' : 'asc'
  const page = Math.max(1, Number(get('page')) || 1)
  const topics = useTopics()
  const { data, isPending, isPlaceholderData, error, refetch } = useProblems({
    search: get('search'),
    difficulty: get('difficulty'),
    topic: get('topic'),
    status: get('status'),
    sort,
    order,
    page,
    pageSize: PAGE_SIZE,
  })
  const filtered = ['search', 'difficulty', 'topic', 'status'].some((k) => get(k))
  const clear = () => {
    setSearch('')
    setParams({}, { replace: true })
  }

  return (
    <>
      <PageHeader title="Problems" />
      <NewcomerNotice />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
          <input
            type="search"
            aria-label="Search problems by title or number"
            placeholder="Search title or number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-md border border-line-strong bg-panel pl-9 pr-3 text-sm placeholder:text-ink-3 hover:border-ink-3 focus:border-accent focus:outline-none"
          />
        </div>
        <Select label="Difficulty" value={get('difficulty')} onChange={(e) => update({ difficulty: e.target.value })}>
          <option value="">Any difficulty</option>
          {DIFFICULTIES.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </Select>
        <Select label="Topic" value={get('topic')} onChange={(e) => update({ topic: e.target.value })}>
          <option value="">All topics</option>
          {topics.data?.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.name} ({t.total})
            </option>
          ))}
        </Select>
        <Select label="Status" value={get('status')} onChange={(e) => update({ status: e.target.value })}>
          <option value="">Any status</option>
          <option value="todo">Not started</option>
          <option value="attempted">Attempted</option>
          <option value="solved">Solved</option>
        </Select>
        {filtered && (
          <Button variant="ghost" icon={<X size={14} />} onClick={clear}>
            Clear
          </Button>
        )}
        <div className="flex items-center gap-1 lg:ml-auto">
          <Select label="Sort by" value={sort} onChange={(e) => update({ sort: e.target.value === 'number' ? '' : e.target.value })}>
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                Sort by {s.label.toLowerCase()}
              </option>
            ))}
          </Select>
          <Button
            className="w-9 !px-0"
            aria-label={order === 'asc' ? 'Sorted ascending. Switch to descending' : 'Sorted descending. Switch to ascending'}
            title={order === 'asc' ? 'Ascending' : 'Descending'}
            onClick={() => update({ order: order === 'asc' ? 'desc' : '' })}
          >
            {order === 'asc' ? <ArrowUp size={15} /> : <ArrowDown size={15} />}
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-panel">
        <ProblemTableHead />
        {isPending ? (
          <SkeletonRows count={10} />
        ) : error ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : !data.items.length ? (
          <EmptyState title="No problems match these filters" action={<Button onClick={clear}>Clear filters</Button>} />
        ) : (
          <ProblemRows problems={data.items} className={clsx('transition-opacity', isPlaceholderData && 'opacity-60')} />
        )}
      </div>
      {data && <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={(p) => update({ page: p === 1 ? '' : String(p) })} />}
    </>
  )
}
