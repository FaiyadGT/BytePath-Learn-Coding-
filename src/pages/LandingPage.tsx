import clsx from 'clsx'
import { ArrowRight } from 'lucide-react'
import { LiveDemo } from '../components/demo/LiveDemo'
import { Reveal } from '../components/demo/Reveal'
import { Logo } from '../components/layout/Logo'
import { ButtonLink } from '../components/ui/Button'
import { useTitle } from '../hooks/useBrowser'
import { guestLesson } from '../lib/guest-lesson'

const STEPS = [
  ['Run a program', 'Your first lesson opens with a working program. Run it, change it, and see what happens.'],
  ['Learn the building blocks', 'Short Python lessons cover variables, decisions, loops, functions and lists, each with an exercise.'],
  ['Meet the problem editor', 'One lesson shows how what you know carries over to the way interview problems are written.'],
  ['Solve real problems', 'Follow a study plan from easy to hard, with hints, editorials and mock interviews.'],
]

const FEATURES = [
  ['Your code really runs', 'Python, Java, C++ and JavaScript are compiled and executed in an isolated sandbox, with the actual output, runtime and memory for each attempt.'],
  ['Failures you can learn from', 'When a case fails you see its input, your output and what was expected, with a suggestion for what to check next.'],
  ['Hints before answers', 'Each problem has step-by-step hints and an editorial that explains the idea, its complexity and a full solution.'],
  ['Progress you can trust', 'Streaks, acceptance rate and topic coverage are all calculated from the solutions you submit.'],
]

export default function LandingPage() {
  useTitle(undefined)
  const returning = guestLesson.read() !== null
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
            <h1 className="font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">Learn to code from zero, then solve real problems</h1>
            <p className="mt-5 max-w-md text-lg text-ink-2">
              Start with a three-line Python program in your browser. Work up to the problems technical interviews ask, one short lesson at a time.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/start" variant="primary" size="lg">
                {returning ? 'Continue your first lesson' : 'Start learning from zero'} <ArrowRight size={16} aria-hidden />
              </ButtonLink>
              <ButtonLink to="/try" size="lg">
                Try an interview problem
              </ButtonLink>
            </div>
            <p className="mt-4 max-w-md text-ink-3">
              The first lesson takes about 15 minutes. You’ll run a program, answer three quick questions and write two lines of your own. No account, nothing to install.
            </p>
          </div>

          <div className="min-w-0">
            <LiveDemo />
            <p className="mt-3 text-sm text-ink-3">Go on, change something. The program answers straight away.</p>
          </div>
        </section>

        <section className="border-t border-line py-16">
          <h2 className="font-display text-2xl font-semibold tracking-tight">From your first line to interview problems</h2>
          <ol className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title}>
                <Reveal delay={i * 120}>
                  {(seen) => (
                    <>
                      <div className="h-0.5 bg-line-strong" aria-hidden>
                        <div style={{ transitionDelay: `${i * 250}ms` }} className={clsx('h-full origin-left bg-accent transition-transform duration-500 motion-reduce:transition-none', seen ? 'scale-x-100' : 'scale-x-0')} />
                      </div>
                      <p className="mt-4 font-semibold">
                        <span className="mr-2 text-accent">{i + 1}</span>
                        {title}
                      </p>
                      <p className="mt-2 text-ink-2">{text}</p>
                    </>
                  )}
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t border-line py-16">
          <h2 className="sr-only">Features</h2>
          <dl className="grid gap-x-16 gap-y-10 sm:grid-cols-2">
            {FEATURES.map(([title, text]) => (
              <div key={title}>
                <dt className="text-lg font-semibold">
                  <Reveal>{title}</Reveal>
                </dt>
                <dd className="mt-2 max-w-md text-ink-2">
                  <Reveal delay={80}>{text}</Reveal>
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="border-t border-line py-16">
          <Reveal className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight">Your first program is one click away</h2>
              <p className="mt-2 text-ink-2">Create an account later, if you want to keep your progress.</p>
            </div>
            <ButtonLink to="/start" variant="primary" size="lg">
              {returning ? 'Continue your first lesson' : 'Start the first lesson'} <ArrowRight size={16} aria-hidden />
            </ButtonLink>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-line py-8 text-sm text-ink-3">© {new Date().getFullYear()} Bytepath</footer>
    </div>
  )
}
