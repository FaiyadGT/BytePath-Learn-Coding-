import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { Logo } from '../components/layout/Logo'
import { ButtonLink } from '../components/ui/Button'
import { useTitle } from '../hooks/useBrowser'

const K = ({ children }: { children: ReactNode }) => <span className="text-[#b9a0ff]">{children}</span>

const CODE: ReactNode[] = [
  <><K>class</K> Solution:</>,
  <>    <K>def</K> twoSum(self, nums, target):</>,
  <>        seen = {'{}'}</>,
  <>        <K>for</K> i, num <K>in</K> enumerate(nums):</>,
  <>            <K>if</K> target - num <K>in</K> seen:</>,
  <>                <K>return</K> [seen[target - num], i]</>,
  <>            seen[num] = i</>,
]

const FEATURES = [
  ['Your code really runs', 'Python, Java, C++ and JavaScript are compiled and executed in an isolated sandbox, with the actual output, runtime and memory for each attempt.'],
  ['Failures you can learn from', 'When a case fails you see its input, your output and what was expected, so you can work out why instead of guessing.'],
  ['Hints before answers', 'Each problem has step-by-step hints and an editorial that explains the idea, its complexity and a full solution.'],
  ['Progress you can trust', 'Streaks, acceptance rate and topic coverage are all calculated from the solutions you submit.'],
]

export default function LandingPage() {
  useTitle(undefined)
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <header className="flex h-16 items-center justify-between">
        <Logo />
        <div className="flex gap-2">
          <ButtonLink to="/login" variant="ghost">
            Log in
          </ButtonLink>
          <ButtonLink to="/signup">Sign up</ButtonLink>
        </div>
      </header>

      <main>
        <section className="grid items-center gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:py-24">
          <div>
            <h1 className="font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">Practice algorithms until they feel familiar</h1>
            <p className="mt-5 max-w-md text-lg text-ink-2">
              Solve coding problems in your browser, see exactly which cases fail, and build the skills technical interviews ask for.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/signup" variant="primary" size="lg">
                Create a free account
              </ButtonLink>
              <ButtonLink to="/try" size="lg">
                Try a sample problem
              </ButtonLink>
            </div>
          </div>

          <figure aria-label="Example of a solved problem in the Bytepath editor" className="overflow-hidden rounded-lg border border-line-strong bg-panel">
            <div className="flex h-11 items-center justify-between border-b border-line px-4 text-sm">
              <span className="font-medium">1. Two Sum</span>
              <span className="text-ink-3">Python</span>
            </div>
            <pre className="overflow-x-auto py-4 font-mono text-[13px] leading-6 sm:text-sm sm:leading-7">
              {CODE.map((line, i) => (
                <div key={i} className="pr-4">
                  <span className="mr-4 inline-block w-10 select-none text-right text-[#565962]">{i + 1}</span>
                  {line}
                </div>
              ))}
            </pre>
            <div className="border-t border-line p-4">
              <p className="flex items-center gap-2 font-medium text-pass">
                <Check size={17} strokeWidth={2.6} aria-hidden /> Accepted
              </p>
              <div className="mt-3 grid gap-3 font-mono text-sm sm:grid-cols-2">
                <p>
                  <span className="mb-1 block font-sans text-xs text-ink-3">Input</span>
                  nums = [2,7,11,15], target = 9
                </p>
                <p>
                  <span className="mb-1 block font-sans text-xs text-ink-3">Your output</span>
                  [0,1]
                </p>
              </div>
            </div>
          </figure>
        </section>

        <section className="border-t border-line py-16">
          <h2 className="sr-only">Features</h2>
          <dl className="grid gap-x-16 gap-y-10 sm:grid-cols-2">
            {FEATURES.map(([title, text]) => (
              <div key={title}>
                <dt className="text-lg font-semibold">{title}</dt>
                <dd className="mt-2 max-w-md text-ink-2">{text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="border-t border-line py-8 text-sm text-ink-3">© {new Date().getFullYear()} Bytepath</footer>
    </div>
  )
}
