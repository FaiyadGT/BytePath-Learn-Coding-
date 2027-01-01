import { Check, Play } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Language } from '../../shared/types'
import { useTryCode } from '../api/queries'
import { CaseView } from '../components/workspace/CaseView'
import { RawError, RecoveryCard } from '../components/learn/RecoveryCard'
import { RunningNote } from '../components/workspace/RunningNote'
import { CodeEditor } from '../components/workspace/CodeEditor'
import { DifficultyBadge } from '../components/ui/Badges'
import { Button, ButtonLink } from '../components/ui/Button'
import { Card, PageHeader } from '../components/ui/Card'
import { ErrorState } from '../components/ui/States'
import { useTitle } from '../hooks/useBrowser'
import { formatMemory, formatRuntime } from '../lib/format'
import { recover } from '../lib/recovery'

const DEMO_CODE = [
  'class Solution:',
  '    def twoSum(self, nums, target):',
  '        seen = {}',
  '        for i, num in enumerate(nums):',
  '            if target - num in seen:',
  '                return [seen[target - num], i]',
  '            seen[num] = i',
  '        return []',
].join('\n')

const LANGUAGE: Language = 'python'

export default function TryPage() {
  useTitle('Try an interview problem')
  const [code, setCode] = useState(DEMO_CODE)
  const run = useTryCode()

  async function runCode() {
    run.reset()
    await run.mutateAsync({ language: LANGUAGE, code }).catch(() => undefined)
  }

  const recovery = run.data && recover({ ...run.data, failed: run.data.cases.find((c) => c.status === 'failed') ?? null, answer: 'return', code: run.variables?.code }, LANGUAGE)

  return (
    <div>
      <PageHeader title="Try an interview problem">
        For people who already know functions, loops and lists. Edit the Python solution and run it against the sample cases.
      </PageHeader>
      <p className="mb-6 rounded-lg border border-line bg-panel px-5 py-3 text-ink-2">
        Never coded before?{' '}
        <Link to="/start" className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
          Start with the first lesson instead
        </Link>
        . It assumes nothing.
      </p>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card title="1. Two Sum">
          <div className="space-y-4 text-ink-2">
            <p>
              Given a list of integers and a target, return the two different indices whose values add up to the target.
              There is exactly one answer.
            </p>
            <div>
              <p className="mb-1 text-sm text-ink-3">Example</p>
              <pre className="rounded-md border border-line bg-canvas p-3 font-mono text-sm">{'nums = [2, 7, 11, 15], target = 9\nReturn [0, 1]'}</pre>
            </div>
            <div className="flex items-center gap-2 text-sm text-ink-3">
              <DifficultyBadge value="Easy" />
              <span>Python only in this preview</span>
            </div>
            <p className="text-sm text-ink-3">
              The full problem includes hints, an editorial, multiple languages and hidden cases after you sign up.
            </p>
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Code editor · Python" flush>
            <div className="h-[380px]">
              <CodeEditor language={LANGUAGE} value={code} onChange={setCode} fontSize={14} path="try/two-sum/python" />
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
              <p className="text-sm text-ink-3">Checks the sample cases, right here in your browser.</p>
              <Button variant="primary" icon={<Play size={14} aria-hidden />} loading={run.isPending} disabled={run.isPending || !code.trim()} onClick={() => void runCode()}>
                Run code
              </Button>
            </div>
          </Card>

          <div aria-live="polite">
            <Card title="Result">
              {run.isPending ? (
                <RunningNote>Running the sample cases…</RunningNote>
              ) : run.error ? (
                <ErrorState error={run.error} onRetry={() => void runCode()} />
              ) : run.data ? (
                <div className="space-y-4">
                  <p className="flex flex-wrap items-center gap-2 text-sm">
                    <span className={run.data.verdict === 'Accepted' ? 'inline-flex items-center gap-1.5 font-semibold text-pass' : 'font-semibold text-fail'}>
                      {run.data.verdict === 'Accepted' && <Check size={15} aria-hidden />}
                      {run.data.verdict}
                    </span>
                    <span className="text-ink-3">{run.data.passed} of {run.data.total} sample cases passed</span>
                    {run.data.runtimeMs !== null && <span className="text-ink-3">{formatRuntime(run.data.runtimeMs)}</span>}
                    {run.data.memoryKb !== null && <span className="text-ink-3">{formatMemory(run.data.memoryKb)}</span>}
                  </p>
                  {recovery && <RecoveryCard recovery={recovery} />}
                  {run.data.errorMessage && <RawError message={run.data.errorMessage} />}
                  <div className="space-y-5">
                    {run.data.cases.map((result) => (
                      <section key={result.index} className="border-t border-line pt-4">
                        <h3 className="mb-3 font-medium">Case {result.index + 1}</h3>
                        <CaseView result={result} />
                      </section>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-ink-3">Edit the code, then run it to see how each sample case turns out.</p>
              )}
            </Card>
          </div>
        </div>
      </div>
      <div className="mt-6 rounded-lg border border-line bg-panel p-5">
        <p className="font-medium">Want the full practice experience?</p>
        <p className="mt-1 text-sm text-ink-3">Save your solutions, unlock lessons and track your progress with a free account.</p>
        <ButtonLink to="/signup" variant="primary" className="mt-4">Create a free account</ButtonLink>
      </div>
    </div>
  )
}

