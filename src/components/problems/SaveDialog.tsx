import { Bookmark, Plus } from 'lucide-react'
import { useState } from 'react'
import type { ProblemSummary } from '../../../shared/types'
import { errorMessage } from '../../api/client'
import { useListActions, useLists, useSetBookmark, useSetInList } from '../../api/collections'
import { useForm } from '../../hooks/useForm'
import { plural } from '../../lib/format'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Dialog'
import { TextField } from '../ui/Field'
import { ErrorState, SkeletonRows } from '../ui/States'
import { useToast } from '../ui/Toast'

/** Button on the problem page that opens bookmarks and lists in one place. */
export function SaveButton({ problem }: { problem: ProblemSummary }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size="sm" icon={<Bookmark size={14} className={problem.bookmarked ? 'fill-accent text-accent' : undefined} aria-hidden />} onClick={() => setOpen(true)}>
        Save
      </Button>
      <Modal open={open} title="Save this problem" onClose={() => setOpen(false)}>
        <SaveOptions problem={problem} />
      </Modal>
    </>
  )
}

function Option({ label, note, checked, disabled, onChange }: { label: string; note?: string; checked: boolean; disabled: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 hover:bg-hover">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 shrink-0 accent-accent" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {note && <span className="shrink-0 text-sm text-ink-3">{note}</span>}
    </label>
  )
}

function SaveOptions({ problem }: { problem: ProblemSummary }) {
  const toast = useToast()
  const onError = (error: unknown) => toast(errorMessage(error), 'error')
  const bookmark = useSetBookmark(problem.slug)
  const setInList = useSetInList()
  const { create } = useListActions()
  const { data: lists, isPending, error, refetch } = useLists(problem.slug)
  const form = useForm({ name: '' }, async ({ name }) => {
    await create({ name, problem: problem.slug })
    form.reset()
  })

  return (
    <div className="mt-3">
      <Option
        label="Bookmarks"
        checked={bookmark.isPending ? bookmark.variables : problem.bookmarked}
        disabled={bookmark.isPending}
        onChange={(saved) => bookmark.mutate(saved, { onError })}
      />
      <div className="my-2 border-t border-line" />
      {isPending ? (
        <SkeletonRows count={2} className="h-9" />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        // The form waits for the lists, so its button never moves under the pointer.
        <>
          <div className="max-h-60 overflow-auto">
            {lists.map((l) => {
              const changing = setInList.isPending && setInList.variables.listId === l.id
              return (
                <Option
                  key={l.id}
                  label={l.name}
                  note={plural(l.total, 'problem')}
                  checked={changing ? setInList.variables.included : l.containsProblem}
                  disabled={setInList.isPending}
                  onChange={(included) => setInList.mutate({ listId: l.id, slug: problem.slug, included }, { onError })}
                />
              )
            })}
          </div>
          <form onSubmit={form.submit} noValidate className="mt-4 space-y-3">
            <TextField label="New list" placeholder="For example, Week 1" maxLength={60} autoComplete="off" {...form.field('name')} />
            {form.formError && (
              <p role="alert" className="text-sm text-fail">
                {form.formError}
              </p>
            )}
            <Button type="submit" size="sm" icon={<Plus size={14} aria-hidden />} loading={form.submitting} disabled={!form.values.name.trim()}>
              Create and add
            </Button>
          </form>
        </>
      )}
    </div>
  )
}
