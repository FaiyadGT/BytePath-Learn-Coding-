import clsx from 'clsx'
import { BarChart3, Dumbbell, GraduationCap, LayoutDashboard, ListChecks } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useShortMenus } from '../../hooks/useMenus'
import { InterviewBar } from '../interview/InterviewBar'
import { Logo } from './Logo'
import { QuickSwitcher } from './QuickSwitcher'
import { UserMenu } from './UserMenu'

const START = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, also: [] as string[] },
  { to: '/learn', label: 'Learn', icon: GraduationCap, also: [] },
]
const NAV = [
  ...START,
  // Topics, study plans and mock interviews live under Practice.
  { to: '/practice', label: 'Practice', icon: Dumbbell, also: ['/topics', '/study-plans', '/interviews'] },
  { to: '/problems', label: 'Problems', icon: ListChecks, also: [] },
  { to: '/statistics', label: 'Statistics', icon: BarChart3, also: [] },
]

export function AppLayout() {
  const { pathname } = useLocation()
  const nav = useShortMenus() ? START : NAV
  const within = (path: string) => pathname === path || pathname.startsWith(`${path}/`)
  const active = (item: (typeof NAV)[number]) => within(item.to) || item.also.some(within)
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only z-50 rounded-md bg-accent px-3 py-2 text-accent-ink focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-canvas">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-5 px-4 md:gap-8 sm:px-6">
          <Logo />
          <nav aria-label="Main" className="hidden h-full items-stretch sm:flex md:gap-1">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active(item) ? 'page' : undefined}
                className={clsx(
                  '-mb-px flex items-center border-b-2 px-3 text-sm font-medium transition-colors focus-visible:-outline-offset-2',
                  active(item) ? 'border-accent text-ink' : 'border-transparent text-ink-3 hover:text-ink',
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <QuickSwitcher />
            <UserMenu />
          </div>
        </div>
      </header>
      <InterviewBar />

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-8 sm:px-6 sm:pb-16">
        <Outlet />
      </main>

      {/* Thumb-reachable navigation on phones. */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] sm:hidden">
        {nav.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active(item) ? 'page' : undefined}
            className={clsx('flex h-14 flex-col items-center justify-center gap-1 text-[11px]', active(item) ? 'text-accent' : 'text-ink-3')}
          >
            <item.icon size={18} aria-hidden />
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
