import { lazy, Suspense } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { PublicLayout } from './components/layout/PublicLayout'
import { ButtonLink } from './components/ui/Button'
import { EmptyState, ErrorState, PageSpinner } from './components/ui/States'
import { useAuth } from './hooks/useAuth'
import { useTitle } from './hooks/useBrowser'
import AchievementsPage from './pages/AchievementsPage'
import { ForgotPasswordPage, LoginPage, ResetPasswordPage, SignupPage } from './pages/AuthPages'
import { BookmarksPage, ListPage, ListsPage } from './pages/CollectionsPages'
import DashboardPage from './pages/DashboardPage'
import { InterviewPage, InterviewsPage } from './pages/InterviewsPages'
import LandingPage from './pages/LandingPage'
import LearnPage from './pages/LearnPage'
import PracticePage from './pages/PracticePage'
import ProblemsPage from './pages/ProblemsPage'
import ProfilePage from './pages/ProfilePage'
import SettingsPage from './pages/SettingsPage'
import StatisticsPage from './pages/StatisticsPage'
import { StudyPlanPage, StudyPlansPage } from './pages/StudyPlansPages'
import SubmissionsPage from './pages/SubmissionsPage'
import { TopicPage, TopicsPage } from './pages/TopicsPages'

// Editor routes include Monaco, which is larger than the rest of the app combined.
const ProblemPage = lazy(() => import('./pages/ProblemPage'))
const SubmissionPage = lazy(() => import('./pages/SubmissionPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const LessonPage = lazy(() => import('./pages/LessonPage'))
const StartPage = lazy(() => import('./pages/StartPage'))
const TryPage = lazy(() => import('./pages/TryPage'))

function Members() {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return (
    <Suspense fallback={<PageSpinner />}>
      <Outlet />
    </Suspense>
  )
}

function GuestOnly() {
  const { user } = useAuth()
  const from = (useLocation().state as { from?: string } | null)?.from
  return user ? <Navigate to={from ?? '/dashboard'} replace /> : <Outlet />
}

function NotFound() {
  useTitle('Page not found')
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <EmptyState title="There’s nothing at this address" action={<ButtonLink to="/">Go to Bytepath</ButtonLink>} />
    </div>
  )
}

export function App() {
  const { loading, error, retry } = useAuth()
  if (loading) return <PageSpinner />
  if (error) return <ErrorState error={error} onRetry={retry} />
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route index element={<LandingPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="signup" element={<SignupPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
      </Route>
      <Route path="reset-password" element={<ResetPasswordPage />} />
      <Route element={<PublicLayout />}>
        <Route path="start" element={<Suspense fallback={<PageSpinner />}><StartPage /></Suspense>} />
        <Route path="try" element={<Suspense fallback={<PageSpinner />}><TryPage /></Suspense>} />
        <Route path="u/:username" element={<ProfilePage />} />
      </Route>
      <Route element={<Members />}>
        <Route path="problems/:slug" element={<ProblemPage />} />
        <Route element={<AppLayout />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="learn" element={<LearnPage />} />
          <Route path="learn/:slug" element={<LessonPage />} />
          <Route path="practice" element={<PracticePage />} />
          <Route path="problems" element={<ProblemsPage />} />
          <Route path="topics" element={<TopicsPage />} />
          <Route path="topics/:slug" element={<TopicPage />} />
          <Route path="study-plans" element={<StudyPlansPage />} />
          <Route path="study-plans/:slug" element={<StudyPlanPage />} />
          <Route path="bookmarks" element={<BookmarksPage />} />
          <Route path="lists" element={<ListsPage />} />
          <Route path="lists/:id" element={<ListPage />} />
          <Route path="statistics" element={<StatisticsPage />} />
          <Route path="achievements" element={<AchievementsPage />} />
          <Route path="interviews" element={<InterviewsPage />} />
          <Route path="interviews/:id" element={<InterviewPage />} />
          <Route path="submissions" element={<SubmissionsPage />} />
          <Route path="submissions/:id" element={<SubmissionPage />} />
          <Route path="admin" element={<AdminPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
