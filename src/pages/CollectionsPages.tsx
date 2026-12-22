import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { ListDetail, ProblemSummary } from '../../shared/types'
import { ApiError, errorMessage } from '../api/client'
import { useBookmarks, useList, useListActions, useLists, useSetInList } from '../api/collections'
import { ListFormDialog } from '../components/problems/ListFormDialog'
import { ProblemRows, ProblemTableHead } from '../components/problems/ProblemTable'
import { Meter, SolvedLine } from '../components/stats/Progress'
import { Button, ButtonLink, IconButton } from '../components/ui/Button'
import { BackLink, PageHeader } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/Dialog'
import { EmptyState, ErrorState, PageSpinner, SkeletonRows } from '../components/ui/States'
import { useToast } from '../components/ui/Toast'
import { useTitle } from '../hooks/useBrowser'
import { plural } from '../lib/format'

const PANEL = 'overflow-hidden rounded-lg border border-line bg-panel'

const Progress = ({ problems, label }: { problems: ProblemSummary[]; label: string }) =>
  problems.length > 0 && (
    <div className="max-w-sm">
      <SolvedLine solved={problems.filter((p) => p.status === 'solved').length} total={problems.length} label={label} />
    </div>
  )

export function BookmarksPage() {
  useTitle('Bookmarks')
  const { data, isPending, error, refetch } = useBookmarks()
  return (
    <>
      <PageHeader title="Bookmarks" action={<ButtonLink to="/lists">My lists</ButtonLink>} />
      {data && <Progress problems={data} label="Bookmarked problems solved" />}
      <div className={PANEL}>
        {isPending ? (
          <SkeletonRows count={5} />
        ) : error ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : data.length ? (
          <>
            <ProblemTableHead />
            <ProblemRows problems={data} />
          </>
        ) : (
          <EmptyState title="Nothing bookmarked yet" action={<ButtonLink to="/problems">Browse problems</ButtonLink>}>
            Use the bookmark icon next to any problem to save it for later.
          </EmptyState>
        )}
      </div>
    </>
  )
}

export function ListsPage() {
  useTitle('My lists')
  const navigate = useNavigate()
  const { data, isPending, error, refetch } = useLists()
  const { create } = useListActions()
  const [creating, setCreating] = useState(false)
  const newList = (
    <Button variant="primary" icon={<Plus size={15} aria-hidden />} onClick={() => setCreating(true)}>
      New list
    </Button>
  )
  return (
    <>
      <PageHeader title="My lists" action={data?.length ? newList : undefined}>
        Group problems your own way, for example by week or by company.
      </PageHeader>
      <div className={PANEL}>
        {isPending ? (
          <SkeletonRows count={4} className="h-16" />
        ) : error ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : data.length ? (
          <ul className="divide-y divide-line">
            {data.map((l) => (
              <li key={l.id}>
                <Link
                  to={`/lists/${l.id}`}
                  className="grid gap-x-8 gap-y-3 px-5 py-4 transition-colors hover:bg-raised focus-visible:-outline-offset-2 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-center"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{l.name}</span>
                    <span className="block truncate text-sm text-ink-3">{l.description || plural(l.total, 'problem')}</span>
                  </span>
                  <span>
                    <span className="mb-1.5 block text-sm tabular-nums text-ink-2">{l.total ? `${l.solved} of ${l.total} solved` : 'Empty'}</span>
                    <Meter value={l.solved} max={l.total} label={`${l.name} progress`} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="You haven’t made any lists" action={newList}>
            Create one here, or use Save on a problem page.
          </EmptyState>
        )}
      </div>
      <ListFormDialog
        open={creating}
        title="New list"
        submitLabel="Create list"
        onClose={() => setCreating(false)}
        onSubmit={async (input) => {
          const { id } = await create(input)
          navigate(`/lists/${id}`)
        }}
      />
    </>
  )
}

export function ListPage() {
  const { id = '' } = useParams()
  const { data, isPending, error, refetch } = useList(id)
  useTitle(data?.name)
  if (isPending) return <PageSpinner />
  if (data) return <List list={data} />
  if (error instanceof ApiError && error.status === 404) {
    return <EmptyState title="There’s no list at this address" action={<ButtonLink to="/lists">My lists</ButtonLink>} />
  }
  return <ErrorState error={error} onRetry={() => void refetch()} />
}

function List({ list }: { list: ListDetail }) {
  const navigate = useNavigate()
  const toast = useToast()
  const { update, remove } = useListActions()
  const setInList = useSetInList()
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)

  async function deleteList() {
    try {
      await remove(list.id)
      navigate('/lists', { replace: true })
      toast(`Deleted ${list.name}`)
    } catch (error) {
      toast(errorMessage(error), 'error')
    }
  }

  return (
    <>
      <BackLink to="/lists">My lists</BackLink>
      <PageHeader
        title={list.name}
        action={
          <div className="flex gap-2">
            <Button icon={<Pencil size={14} aria-hidden />} onClick={() => setDialog('edit')}>
              Edit
            </Button>
            <Button icon={<Trash2 size={14} aria-hidden />} onClick={() => setDialog('delete')}>
              Delete
            </Button>
          </div>
        }
      >
        {list.description}
      </PageHeader>
      <Progress problems={list.problems} label={`${list.name} progress`} />
      <div className={PANEL}>
        {list.problems.length ? (
          <>
            <ProblemTableHead />
            <ProblemRows
              problems={list.problems}
              action={(p) => (
                <IconButton
                  label={`Remove ${p.title} from this list`}
                  disabled={setInList.isPending}
                  onClick={() => setInList.mutate({ listId: list.id, slug: p.slug, included: false }, { onError: (e) => toast(errorMessage(e), 'error') })}
                >
                  <X size={16} />
                </IconButton>
              )}
            />
          </>
        ) : (
          <EmptyState title="This list is empty" action={<ButtonLink to="/problems">Browse problems</ButtonLink>}>
            Open a problem and choose Save to add it here.
          </EmptyState>
        )}
      </div>

      <ListFormDialog
        open={dialog === 'edit'}
        title="Edit list"
        submitLabel="Save changes"
        initial={{ name: list.name, description: list.description }}
        onSubmit={(input) => update(list.id, input)}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog open={dialog === 'delete'} title={`Delete ${list.name}?`} confirmLabel="Delete list" onConfirm={() => void deleteList()} onClose={() => setDialog(null)}>
        This removes the list for good. The problems and your progress on them stay as they are.
      </ConfirmDialog>
    </>
  )
}
