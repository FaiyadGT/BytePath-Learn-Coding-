import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { User } from '../../shared/types'
import { api, errorMessage } from '../api/client'
import { Button } from '../components/ui/Button'
import { Card, PageHeader } from '../components/ui/Card'
import { TextArea, TextField } from '../components/ui/Field'
import { useToast } from '../components/ui/Toast'
import { useAuth, useUser } from '../hooks/useAuth'
import { useTitle } from '../hooks/useBrowser'
import { useShowEverything } from '../hooks/useMenus'
import { useForm } from '../hooks/useForm'
import { formatDate } from '../lib/format'

const FormError = ({ message }: { message: string | null }) => message && <p role="alert" className="text-sm text-fail">{message}</p>

export default function SettingsPage() {
  useTitle('Settings')
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Settings" />
      <div className="space-y-6">
        <ProfileForm />
        <MenuPreference />
        <PasswordForm />
      </div>
    </div>
  )
}

function ProfileForm() {
  const user = useUser()
  const { setUser } = useAuth()
  const toast = useToast()
  const client = useQueryClient()
  const [profilePublic, setProfilePublic] = useState(user.profilePublic)
  const form = useForm({ displayName: user.displayName, bio: user.bio }, async (values) => {
    const { user: updated } = await api<{ user: User }>('/auth/profile', { method: 'PATCH', body: { ...values, profilePublic } })
    setUser(updated)
    void client.invalidateQueries({ queryKey: ['profile'] })
    form.reset({ displayName: updated.displayName, bio: updated.bio })
    toast('Profile saved')
  })
  return (
    <Card title="Profile">
      <form onSubmit={form.submit} noValidate className="space-y-5">
        <TextField label="Display name" autoComplete="name" maxLength={50} {...form.field('displayName')} />
        <TextArea label="Bio" rows={3} maxLength={280} hint={`${form.values.bio.length} of 280 characters`} {...form.field('bio')} />
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" checked={profilePublic} onChange={(e) => setProfilePublic(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-accent" />
          <span>
            <span className="block font-medium">Public profile</span>
            <span className="block text-sm text-ink-3">
              Anyone with the link can see your name, bio, statistics and solved problems. Your email and code are never shown.
            </span>
          </span>
        </label>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
          <dt className="text-ink-3">Username</dt>
          <dd>{user.username}</dd>
          <dt className="text-ink-3">Email</dt>
          <dd className="break-all">{user.email}</dd>
          <dt className="text-ink-3">Member since</dt>
          <dd>{formatDate(user.createdAt)}</dd>
        </dl>
        <FormError message={form.formError} />
        <div className="flex items-center gap-4">
          <Button type="submit" variant="primary" loading={form.submitting}>
            Save profile
          </Button>
          <Link to={`/u/${user.username}`} className="text-sm text-ink-3 hover:text-ink">
            View profile
          </Link>
        </div>
      </form>
    </Card>
  )
}

function MenuPreference() {
  const user = useUser()
  const toast = useToast()
  const showEverything = useShowEverything()
  const [saving, setSaving] = useState(false)
  async function change(next: boolean) {
    setSaving(true)
    await showEverything(next).catch((e: unknown) => toast(errorMessage(e), 'error'))
    setSaving(false)
  }
  return (
    <Card title="Menus">
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={user.showEverything} disabled={saving} onChange={(e) => void change(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-accent" />
        <span>
          <span className="block font-medium">Always show all features</span>
          <span className="block text-sm text-ink-3">When this is off, the menus stay short until you finish the beginner lessons or solve 3 problems.</span>
        </span>
      </label>
    </Card>
  )
}

function PasswordForm() {
  const toast = useToast()
  const form = useForm({ currentPassword: '', newPassword: '' }, async (values) => {
    await api('/auth/change-password', { method: 'POST', body: values })
    form.reset()
    toast('Password changed. Other devices have been logged out.')
  })
  return (
    <Card title="Password">
      <form onSubmit={form.submit} noValidate className="space-y-5">
        <TextField type="password" label="Current password" autoComplete="current-password" {...form.field('currentPassword')} />
        <TextField type="password" label="New password" autoComplete="new-password" hint="At least 8 characters" {...form.field('newPassword')} />
        <FormError message={form.formError} />
        <Button type="submit" loading={form.submitting}>
          Change password
        </Button>
      </form>
    </Card>
  )
}
