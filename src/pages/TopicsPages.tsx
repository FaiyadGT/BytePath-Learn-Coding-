import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useTopic } from '../api/collections'
import { useTopics } from '../api/queries'
import { ProblemRows, ProblemTableHead } from '../components/problems/ProblemTable'
import { DifficultyBreakdown, Meter, SolvedLine } from '../components/stats/Progress'
import { ButtonLink } from '../components/ui/Button'
import { BackLink, Card, PageHeader } from '../components/ui/Card'
import { RichText } from '../components/ui/RichText'
import { EmptyState, ErrorState, PageSpinner, SkeletonRows } from '../components/ui/States'
import { useTitle } from '../hooks/useBrowser'

export function TopicsPage() {
  useTitle('Topics')
  const { data, isPending, error, refetch } = useTopics()
  return (
    <>
      <PageHeader title="Topics">What each idea is for, how it works, and problems to practise it on.</PageHeader>
      {isPending ? (
        <SkeletonRows count={8} className="h-16" />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel">
          {data.map((t) => (
            <li key={t.slug}>
              <Link
                to={`/topics/${t.slug}`}
                className="grid gap-x-8 gap-y-3 px-5 py-4 transition-colors hover:bg-raised focus-visible:-outline-offset-2 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-center"
              >
                <span>
                  <span className="block font-semibold">{t.name}</span>
                  <span className="block text-sm text-ink-3">{t.summary}</span>
                </span>
                <span>
                  <span className="mb-1.5 block text-sm tabular-nums text-ink-2">
                    {t.solved} of {t.total} solved
                  </span>
                  <Meter value={t.solved} max={t.total} label={`${t.name} problems solved`} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export function TopicPage() {
  const { slug = '' } = useParams()
  const { data: topic, isPending, error, refetch } = useTopic(slug)
  useTitle(topic?.name)

  if (isPending) return <PageSpinner />
  if (!topic) {
    if (error instanceof ApiError && error.status === 404) {
      return <EmptyState title="There’s no topic at this address" action={<ButtonLink to="/topics">All topics</ButtonLink>} />
    }
    return <ErrorState error={error} onRetry={() => void refetch()} />
  }
  const solved = topic.problems.filter((p) => p.status === 'solved').length
  const next = topic.problems.find((p) => p.status !== 'solved')

  return (
    <>
      <BackLink to="/topics">Topics</BackLink>
      <PageHeader
        title={topic.name}
        action={
          next && (
            <ButtonLink to={`/problems/${next.slug}`} variant="primary">
              {solved ? 'Continue with' : 'Start with'} {next.title}
            </ButtonLink>
          )
        }
      >
        {topic.summary}
      </PageHeader>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <article className="space-y-6">
          <div className="max-w-prose text-[15px]">
            <RichText text={topic.explanation} />
          </div>
          <section>
            <h2 className="mb-2 font-semibold">{topic.example.title}</h2>
            <pre className="overflow-x-auto rounded-lg border border-line bg-panel p-4 font-mono text-sm leading-relaxed">{topic.example.code}</pre>
          </section>
          <section>
            <h2 className="mb-2 font-semibold">When to think of it</h2>
            <ul className="list-disc space-y-1 pl-5 text-ink-2 marker:text-ink-3">
              {topic.signals.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>
        </article>
        <Card title="Your progress">
          <SolvedLine solved={solved} total={topic.problems.length} label={`${topic.name} problems solved`} />
          <DifficultyBreakdown rows={topic.breakdown} />
        </Card>
      </div>

      <h2 className="mb-3 mt-10 text-lg font-semibold">Problems, easiest first</h2>
      <div className="overflow-hidden rounded-lg border border-line bg-panel">
        <ProblemTableHead />
        <ProblemRows problems={topic.problems} />
      </div>
    </>
  )
}
