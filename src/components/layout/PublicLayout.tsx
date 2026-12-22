import { Outlet } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { ButtonLink } from '../ui/Button'
import { AppLayout } from './AppLayout'
import { Logo } from './Logo'

/** For pages that work with and without an account. */
export function PublicLayout() {
  const { user } = useAuth()
  if (user) return <AppLayout />
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <div className="flex gap-2">
            <ButtonLink to="/login" variant="ghost">
              Log in
            </ButtonLink>
            <ButtonLink to="/signup">Sign up</ButtonLink>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
