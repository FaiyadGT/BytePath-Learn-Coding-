import { useState } from 'react'
import type { AdminUser } from '../../../shared/types'
import { api, errorMessage } from '../../api/client'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Dialog'

/** Gives an admin a one-time link to send to someone who can't log in. */
export function ResetLinkDialog({ user, onClose }: { user: AdminUser | null; onClose: () => void }) {
  return (
    <Modal open={!!user} title="Password reset link" onClose={onClose}>
      {user && <ResetLink key={user.id} user={user} />}
    </Modal>
  )
}

function ResetLink({ user }: { user: AdminUser }) {
  const [link, setLink] = useState<{ url: string; hours: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  async function create() {
    setBusy(true)
    setError(null)
    try {
      setLink(await api(`/admin/users/${user.id}/reset-link`, { method: 'POST' }))
    } catch (e) {
      setError(errorMessage(e))
    }
    setBusy(false)
  }

  if (!link) {
    return (
      <div className="mt-3 space-y-4">
        <p className="text-ink-2">
          This makes a link that lets {user.displayName} choose a new password. Send it only to <strong className="break-all font-semibold text-ink">{user.email}</strong>, because anyone who has it can take over the account.
        </p>
        {error && (
          <p role="alert" className="text-sm text-fail">
            {error}
          </p>
        )}
        <Button variant="primary" loading={busy} onClick={() => void create()}>
          Create link
        </Button>
      </div>
    )
  }
  return (
    <div className="mt-3 space-y-4">
      <p className="text-ink-2">
        Send this to <strong className="break-all font-semibold text-ink">{user.email}</strong>. It works once, for {link.hours} hours, and replaces any earlier link.
      </p>
      <input readOnly aria-label="Reset link" value={link.url} onFocus={(e) => e.target.select()} className="h-10 w-full rounded-md border border-line-strong bg-canvas px-3 font-mono text-sm" />
      <Button
        variant="primary"
        onClick={() =>
          void navigator.clipboard.writeText(link.url).then(
            () => setCopied(true),
            () => setError('Your browser blocked copying. Select the link and copy it yourself.'),
          )
        }
      >
        {copied ? 'Copied' : 'Copy link'}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-fail">
          {error}
        </p>
      )}
    </div>
  )
}
