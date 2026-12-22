import type { ListInput } from '../../api/collections'
import { useForm } from '../../hooks/useForm'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Dialog'
import { TextArea, TextField } from '../ui/Field'

interface Props {
  title: string
  submitLabel: string
  initial?: ListInput
  onSubmit: (input: ListInput) => Promise<void>
  onClose: () => void
}

export function ListFormDialog({ open, ...props }: Props & { open: boolean }) {
  return (
    <Modal open={open} title={props.title} onClose={props.onClose}>
      <ListForm {...props} />
    </Modal>
  )
}

function ListForm({ submitLabel, initial = { name: '', description: '' }, onSubmit, onClose }: Props) {
  const form = useForm(initial, async (values) => {
    await onSubmit(values)
    onClose()
  })
  return (
    <form onSubmit={form.submit} noValidate className="mt-4 space-y-5">
      <TextField label="Name" maxLength={60} autoComplete="off" autoFocus {...form.field('name')} />
      <TextArea label="Description" hint="Optional" rows={2} maxLength={200} {...form.field('description')} />
      {form.formError && (
        <p role="alert" className="text-sm text-fail">
          {form.formError}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" loading={form.submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
