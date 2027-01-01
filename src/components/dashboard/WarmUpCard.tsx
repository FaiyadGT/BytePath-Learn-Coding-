import clsx from 'clsx'
import { ArrowRight, Check, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { pythonAvailable, runPython } from '../../lib/python'
import { warmUpsFor } from '../../lib/warm-ups'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { RunningNote } from '../workspace/RunningNote'

/** Predict what a tiny program prints, then watch it really run. Nothing is recorded. */
export function WarmUpCard({ lessonsDone, experienced }: { lessonsDone: number; experienced: boolean }) {
  const [puzzles] = useState(() => warmUpsFor(lessonsDone, experienced))
  const [index, setIndex] = useState(0)
  const [chosen, setChosen] = useState<number | null>(null)
  const [output, setOutput] = useState<string | null>(null)
  const [inARow, setInARow] = useState(0)
  const turn = useRef(0)
  const puzzle = puzzles[index % puzzles.length]!
  const right = chosen === puzzle.answer

  async function choose(option: number) {
    if (chosen !== null) return
    const mine = ++turn.current
    setChosen(option)
    setInARow(option === puzzle.answer ? inARow + 1 : 0)
    let printed = puzzle.options[puzzle.answer]!
    if (await pythonAvailable()) {
      const ran = await runPython({ source: puzzle.code, stdin: '', timeLimitSec: 5, marker: '' })
      printed = (ran.stdout || ran.stderr).trim()
    }
    // They may have moved on to the next one.
    if (turn.current === mine) setOutput(printed)
  }

  function next() {
    turn.current++
    setIndex(index + 1)
    setChosen(null)
    setOutput(null)
  }

  return (
    <Card title="Today’s warm-up" action={inARow > 1 && <span key={inARow} className="animate-pop text-sm font-medium text-accent">{inARow} in a row</span>}>
      <p className="text-ink-3">What will this program print?</p>
      <div key={index} className="animate-rise">
        <pre className="mt-3 min-h-[8.5rem] overflow-x-auto rounded-md border border-line bg-canvas px-4 py-3 font-mono text-sm leading-relaxed">{puzzle.code}</pre>
        <div className="mt-3 grid gap-2 sm:grid-cols-3" role="group" aria-label="Your answer">
          {puzzle.options.map((option, i) => {
            const isAnswer = chosen !== null && i === puzzle.answer
            const isMiss = chosen === i && !right
            return (
              <button
                key={option}
                type="button"
                disabled={chosen !== null}
                onClick={() => void choose(i)}
                className={clsx(
                  'flex min-h-11 items-center justify-between gap-2 whitespace-pre-line rounded-md border px-3 py-2 text-left font-mono text-sm transition duration-200',
                  isAnswer ? 'border-pass bg-pass/10 text-ink' : isMiss ? 'border-fail bg-fail/10 text-ink' : chosen !== null ? 'border-line text-ink-3' : 'border-line-strong bg-raised hover:-translate-y-0.5 hover:border-accent',
                )}
              >
                {option}
                {isAnswer && <Check size={15} className="shrink-0 animate-pop text-pass" aria-label="Right answer" />}
                {isMiss && <X size={15} className="shrink-0 animate-pop text-fail" aria-label="Your answer" />}
              </button>
            )
          })}
        </div>
      </div>
      <div aria-live="polite" className="mt-4 min-h-[6.5rem]">
        {chosen === null ? (
          <p className="text-sm text-ink-3">Pick an answer, and the program will run right here.</p>
        ) : (
          <div className="animate-rise space-y-3">
            <p>
              <span className={clsx('font-medium', right ? 'text-pass' : 'text-fail')}>{right ? 'Right.' : 'Not quite.'}</span> <span className="text-ink-2">{puzzle.why}</span>
            </p>
            {output === null ? (
              <RunningNote className="text-sm">Running it to check…</RunningNote>
            ) : (
              <p className="animate-rise text-sm text-ink-3">
                Python printed <code className="whitespace-pre-wrap font-mono text-ink">{output.replaceAll('\n', ' ⏎ ')}</code>
              </p>
            )}
            <Button size="sm" onClick={next}>
              Another one <ArrowRight size={14} aria-hidden />
            </Button>
          </div>
        )}
      </div>
    </Card>
  )
}
