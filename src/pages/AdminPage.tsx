import { keepPreviousData, useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { Search } from 'lucide-react'
import { useState } from 'react'
import type { AdminOverview, AdminUser, Page, User } from '../../shared/types'
import { api, query } from '../api/client'
import { LessonFunnel } from '../components/admin/LessonFunnel'
import { ResetLinkDialog } from '../components/admin/ResetLinkDialog'
import { StatStrip } from '../components/stats/Progress'
import { Avatar } from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import { Card, PageHeader } from '../components/ui/Card'
import { Select, TextField } from '../components/ui/Field'
import { Pagination } from '../components/ui/Pagination'
import { EmptyState, ErrorState, Skeleton, SkeletonRows } from '../components/ui/States'
import { TabPanel, Tabs } from '../components/ui/Tabs'
import { useAuth, useUser } from '../hooks/useAuth'
import { useDebounced, useTitle } from '../hooks/useBrowser'
import { useForm } from '../hooks/useForm'
import { formatDate, timeAgo } from '../lib/format'

const PAGE_SIZE = 25

export default function AdminPage() {
  useTitle('Admin')
  return useUser().isAdmin ? <Admin /> : <ClaimForm />
}

function ClaimForm() {
  const { setUser } = useAuth()
  const form = useForm({ code: '' }, async (values) => {
    const { user } = await api<{ user: User }>('/admin/claim', { method: 'POST', body: values })
    setUser(user)
  })
  return (
    <div className="mx-auto max-w-md">
      <PageHeader title="Admin access">For the site owner. Enter the admin code once to unlock this page for your account.</PageHeader>
      <Card>
        <form onSubmit={form.submit} noValidate className="space-y-5">
          <TextField type="password" label="Admin code" autoComplete="off" hint="The ADMIN_SECRET from the server’s settings" {...form.field('code')} />
          {form.formError && (
            <p role="alert" className="text-sm text-fail">
              {form.formError}
            </p>
          )}
          <Button type="submit" variant="primary" loading={form.submitting}>
            Unlock admin page
          </Button>
        </form>
      </Card>
    </div>
  )
}

function Admin() {
  const [tab, setTab] = useState<'accounts' | 'lessons'>('accounts')
  const overview = useQuery({ queryKey: ['admin', 'overview'], queryFn: ({ signal }) => api<AdminOverview>('/admin/overview', { signal }) })
  const stats = overview.data

  return (
    <>
      <PageHeader title="Admin">Who has an account, and how they are getting on. Only admins can see this page.</PageHeader>
      {overview.error ? (
        <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />
      ) : stats ? (
        <StatStrip
          items={[
            { label: 'Accounts', value: stats.users },
            { label: 'Joined in the last 7 days', value: stats.newThisWeek },
            { label: 'Active in the last 7 days', value: stats.activeThisWeek },
            { label: 'Lessons completed', value: stats.lessonsCompleted },
          ]}
        />
      ) : (
        <Skeleton className="h-24" />
      )}

      <Tabs
        idBase="admin"
        label="Admin sections"
        className="mb-5 mt-8 h-10 border-b border-line"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'accounts', label: 'Accounts' },
          { id: 'lessons', label: 'Where people stop' },
        ]}
      />
      <TabPanel idBase="admin" value={tab}>
        {tab === 'accounts' ? <Accounts /> : <LessonFunnel />}
      </TabPanel>
    </>
  )
}

function Accounts() {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<'joined' | 'active'>('joined')
  const [page, setPage] = useState(1)
  const settled = useDebounced(search.trim(), 250)
  const [resetting, setResetting] = useState<AdminUser | null>(null)
  const params = { search: settled, sort, page, pageSize: PAGE_SIZE }
  const users = useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: ({ signal }) => api<Page<AdminUser>>(`/admin/users${query(params)}`, { signal }),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
          <input
            type="search"
            aria-label="Search accounts by name, username or email"
            placeholder="Search name, username or email"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="h-9 w-full rounded-md border border-line-strong bg-panel pl-9 pr-3 text-sm placeholder:text-ink-3 hover:border-ink-3 focus:border-accent focus:outline-none"
          />
        </div>
        <Select
          label="Sort accounts"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value === 'active' ? 'active' : 'joined')
            setPage(1)
          }}
        >
          <option value="joined">Newest first</option>
          <option value="active">Recently active first</option>
        </Select>
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-panel">
        {users.isPending ? (
          <SkeletonRows count={6} className="h-14" />
        ) : users.error ? (
          <ErrorState error={users.error} onRetry={() => void users.refetch()} />
        ) : !users.data.items.length ? (
          <EmptyState title={settled ? 'No accounts match your search' : 'No accounts yet'} />
        ) : (
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Accounts">
            <table className={clsx('w-full min-w-[1000px] text-left transition-opacity', users.isPlaceholderData && 'opacity-60')}>
              <thead className="border-b border-line text-sm text-ink-3">
                <tr>
                  {['Account', 'Email', 'Joined', 'Last active', 'Next lesson'].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-normal">
                      {h}
                    </th>
                  ))}
                  {['Lessons', 'Solved'].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 text-right font-normal">
                      {h}
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-3 text-right font-normal">
                    Password
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.data.items.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar username={u.username} displayName={u.displayName} className="h-8 w-8 text-sm" />
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 font-medium">
                            <span className="max-w-[12rem] truncate">{u.displayName}</span>
                            {u.isAdmin && <span className="rounded border border-line-strong px-1.5 text-xs text-ink-2">Admin</span>}
                          </p>
                          <p className="text-sm text-ink-3">{u.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-2 [overflow-wrap:anywhere]">{u.email}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-2">{formatDate(u.createdAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-2">{timeAgo(u.lastActiveAt)}</td>
                    <td className="px-4 py-3 text-sm text-ink-2">{u.currentLesson ?? 'Finished them all'}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{u.lessonsCompleted}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{u.problemsSolved}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      {u.resetRequestedAt && <span className="mb-1 block text-sm text-medium">Asked {timeAgo(u.resetRequestedAt)}</span>}
                      <Button size="sm" onClick={() => setResetting(u)}>
                        Reset link
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {users.data && <Pagination page={page} pageSize={PAGE_SIZE} total={users.data.total} onChange={setPage} />}
      <ResetLinkDialog user={resetting} onClose={() => setResetting(null)} />
    </>
  )
}
