import clsx from 'clsx'
import { type FormEventHandler, type ReactNode, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import type { Health } from '../../shared/types'
import { api } from '../api/client'
import { ProgramPlayer } from '../components/demo/ProgramPlayer'
import { Logo } from '../components/layout/Logo'
import { Button, ButtonLink } from '../components/ui/Button'
import { TextField } from '../components/ui/Field'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../hooks/useAuth'
import { useTitle } from '../hooks/useBrowser'
import { useForm } from '../hooks/useForm'
import { type DemoProgram, greetProgram, welcomeProgram } from '../lib/demo-programs'
import { guestLesson } from '../lib/guest-lesson'

/** Beside the form on wide screens. Decoration, so it is hidden from screen readers. */
function SideProgram({ program, caption }: { program: DemoProgram; caption: string }) {
  return (
    <div aria-hidden className="hidden w-full max-w-lg lg:block">
      <div className="overflow-hidden rounded-lg border border-line-strong bg-panel">
        <p className="flex h-10 items-center border-b border-line px-4 text-sm text-ink-3">welcome.py</p>
        <ProgramPlayer program={program} minLines={program.code.length} minOutput={2} />
      </div>
      <p className="mt-3 text-sm text-ink-3">{caption}</p>
    </div>
  )
}

function AuthShell({ title, intro, footer, aside, children }: { title: string; intro?: ReactNode; footer?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  useTitle(title)
  return (
    <div className="flex min-h-screen flex-col px-4">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center">
        <Logo />
      </header>
      <main className={clsx('mx-auto w-full flex-1 pb-16 pt-[8vh]', aside ? 'grid max-w-sm content-start items-center gap-20 lg:max-w-6xl lg:grid-cols-[24rem_minmax(0,1fr)]' : 'max-w-sm')}>
        <div className="animate-rise">
          <h1 className="font-display text-2xl font-semibold tracking-tight">{title}</h1>
          {intro && <p className="mt-2 text-ink-3">{intro}</p>}
          <div className="mt-8">{children}</div>
          {footer && <p className="mt-6 text-sm text-ink-3">{footer}</p>}
        </div>
        {aside}
      </main>
    </div>
  )
}

/** Says so plainly when the site has nowhere permanent to keep accounts. */
const useHealth = () => useQuery({ queryKey: ['health'], queryFn: () => api<Health>('/health'), staleTime: Infinity })

function TemporaryAccountsNotice() {
  const { data } = useHealth()
  if (data?.database !== 'temporary') return null
  return (
    <p role="status" className="mb-5 rounded-md border border-medium/50 bg-medium/10 px-3 py-2.5 text-sm">
      Accounts aren’t being saved permanently right now, so one you made earlier may be gone and a new one may not last.
    </p>
  )
}

function AuthForm({ onSubmit, error, submitting, label, children }: { onSubmit: FormEventHandler; error: string | null; submitting: boolean; label: string; children: ReactNode }) {
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error && (
        <p role="alert" className="rounded-md border border-hard-mark/60 bg-hard-mark/10 px-3 py-2.5 text-sm">
          {error}
        </p>
      )}
      {children}
      <Button type="submit" variant="primary" size="lg" className="w-full" loading={submitting}>
        {label}
      </Button>
    </form>
  )
}

const LINK = 'font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink'

// After these succeed, GuestOnly sees the new user and moves on to the right page.
export function SignupPage() {
  const { signUp } = useAuth()
  // Where to go afterwards survives a detour through the login page.
  const { state } = useLocation()
  const [hasProgress] = useState(() => guestLesson.read() !== null)
  const form = useForm({ username: '', email: '', password: '' }, signUp)
  return (
    <AuthShell
      title="Create your account"
      aside={<SideProgram program={greetProgram(form.values.username || 'you', 'Ready when you are.')} caption={form.values.username ? 'That’s you, in your first line of Python.' : 'Type a username and watch the first line.'} />}
      intro={hasProgress ? 'What you’ve done in the first lesson will be saved to this account.' : undefined}
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" state={state} className={LINK}>
            Log in
          </Link>
        </>
      }
    >
      <TemporaryAccountsNotice />
      <AuthForm onSubmit={form.submit} error={form.formError} submitting={form.submitting} label="Create account">
        <TextField label="Username" autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus maxLength={20} hint="Letters, numbers and underscores" {...form.field('username')} />
        <TextField label="Email" type="email" autoComplete="email" {...form.field('email')} />
        <TextField label="Password" type="password" autoComplete="new-password" hint="At least 8 characters" {...form.field('password')} />
      </AuthForm>
    </AuthShell>
  )
}

export function LoginPage() {
  const { logIn } = useAuth()
  const { state } = useLocation()
  const [hour] = useState(() => new Date().getHours())
  const form = useForm({ email: '', password: '' }, logIn)
  return (
    <AuthShell
      title="Welcome back"
      aside={<SideProgram program={welcomeProgram(hour)} caption="It checked the time on your computer to pick the greeting." />}
      footer={
        <>
          New here?{' '}
          <Link to="/signup" state={state} className={LINK}>
            Create an account
          </Link>
        </>
      }
    >
      <TemporaryAccountsNotice />
      <AuthForm onSubmit={form.submit} error={form.formError} submitting={form.submitting} label="Log in">
        <TextField label="Email or username" autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus {...form.field('email')} />
        <TextField label="Password" type="password" autoComplete="current-password" {...form.field('password')} />
        <p className="!mt-3 text-sm">
          <Link to="/forgot-password" className="text-ink-3 hover:text-ink">
            Forgot your password?
          </Link>
        </p>
      </AuthForm>
    </AuthShell>
  )
}

export function ForgotPasswordPage() {
  // Without email, the request goes to an admin, who sends the link by hand.
  const byHand = useHealth().data?.email === false
  const [sentTo, setSentTo] = useState<string | null>(null)
  const form = useForm({ email: '' }, async ({ email }) => {
    await api('/auth/forgot-password', { method: 'POST', body: { email } })
    setSentTo(email)
  })
  if (sentTo && byHand) {
    return (
      <AuthShell title="Request sent" intro={<>If an account exists for {sentTo}, the site owner can now see that you need a new password. They’ll send a link to that address, so it may take a while.</>}>
        <ButtonLink to="/login" size="lg" className="w-full">
          Back to login
        </ButtonLink>
      </AuthShell>
    )
  }
  if (sentTo) {
    return (
      <AuthShell title="Check your email" intro={<>If an account exists for {sentTo}, we’ve sent it a link to choose a new password. The link expires in an hour.</>}>
        <ButtonLink to="/login" size="lg" className="w-full">
          Back to login
        </ButtonLink>
      </AuthShell>
    )
  }
  return (
    <AuthShell
      title="Reset your password"
      intro={byHand ? 'Enter your email. This site sends reset links by hand, so the site owner will get your request and email you a link.' : 'Enter your email and we’ll send you a link to choose a new one.'}
      footer={
        <Link to="/login" className={LINK}>
          Back to login
        </Link>
      }
    >
      <AuthForm onSubmit={form.submit} error={form.formError} submitting={form.submitting} label={byHand ? 'Ask for a reset link' : 'Send reset link'}>
        <TextField label="Email" type="email" autoComplete="email" autoFocus {...form.field('email')} />
      </AuthForm>
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const token = params.get('token') ?? ''
  const form = useForm({ password: '' }, async ({ password }) => {
    await api('/auth/reset-password', { method: 'POST', body: { token, password } })
    toast('Password changed. Log in with your new password.')
    navigate('/login', { replace: true })
  })
  if (!token) {
    return (
      <AuthShell title="This link is incomplete" intro="Open the link from your email again, or request a new one.">
        <ButtonLink to="/forgot-password" size="lg" className="w-full">
          Request a new link
        </ButtonLink>
      </AuthShell>
    )
  }
  return (
    <AuthShell
      title="Choose a new password"
      footer={
        <Link to="/forgot-password" className={LINK}>
          Request a new link
        </Link>
      }
    >
      <AuthForm onSubmit={form.submit} error={form.formError} submitting={form.submitting} label="Change password">
        <TextField label="New password" type="password" autoComplete="new-password" autoFocus hint="At least 8 characters" {...form.field('password')} />
      </AuthForm>
    </AuthShell>
  )
}
