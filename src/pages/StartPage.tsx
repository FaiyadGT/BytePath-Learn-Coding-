import { Navigate } from 'react-router-dom'
import { useGuestLesson } from '../api/learn'
import { ErrorState, PageSpinner } from '../components/ui/States'
import { useAuth } from '../hooks/useAuth'
import { useTitle } from '../hooks/useBrowser'
import { Lesson } from './LessonPage'

/** The first lesson, open to anyone. Members already have a next step on their dashboard. */
export default function StartPage() {
  const { user } = useAuth()
  return user ? <Navigate to="/dashboard" replace /> : <GuestLesson />
}

function GuestLesson() {
  useTitle('Start learning from zero')
  const { data, isPending, error, refetch } = useGuestLesson()
  if (isPending) return <PageSpinner />
  if (!data) return <ErrorState error={error} onRetry={() => void refetch()} />
  return <Lesson lesson={data} guest />
}
