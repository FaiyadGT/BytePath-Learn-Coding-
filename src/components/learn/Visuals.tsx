import clsx from 'clsx'
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import type { LessonSection } from '../../../shared/types'
import { Button, IconButton } from '../ui/Button'
import { InlineText } from '../ui/RichText'

type Trace = Extract<LessonSection, { kind: 'trace' }>
type Expression = Extract<LessonSection, { kind: 'expression' }>

/** Previous, next and restart, plus where you are. Arrow keys work while it has focus. */
function Stepper({ step, total, onStep }: { step: number; total: number; onStep: (step: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <IconButton label="Previous step" disabled={step === 0} onClick={() => onStep(step - 1)}>
        <ChevronLeft size={17} />
      </IconButton>
      {step < total - 1 ? (
        <Button size="sm" variant="primary" onClick={() => onStep(step + 1)} icon={<ChevronRight size={14} aria-hidden />}>
          Next step
        </Button>
      ) : (
        <Button size="sm" onClick={() => onStep(0)} icon={<RotateCcw size={14} aria-hidden />}>
          Start again
        </Button>
      )}
      <span className="ml-1 text-sm tabular-nums text-ink-3" aria-live="polite">
        Step {step + 1} of {total}
      </span>
    </div>
  )
}

const keys = (step: number, total: number, onStep: (n: number) => void) => (e: React.KeyboardEvent) => {
  if (e.key === 'ArrowRight' && step < total - 1) onStep(step + 1)
  else if (e.key === 'ArrowLeft' && step > 0) onStep(step - 1)
  else return
  e.preventDefault()
}

/** Runs a program one line at a time, showing output and variables as they change. */
export function TraceView({ section }: { section: Trace }) {
  const [step, setStep] = useState(0)
  const current = section.steps[step]!
  const lines = section.code.split('\n')
  const output = section.steps
    .slice(0, step + 1)
    .flatMap((s) => (s.output ? [s.output] : []))
    .join('\n')
  const vars = Object.entries(current.vars ?? {})
  const showsVars = section.steps.some((s) => s.vars)

  return (
    <figure className="overflow-hidden rounded-lg border border-line bg-panel" tabIndex={0} onKeyDown={keys(step, section.steps.length, setStep)} aria-label="Step-through example">
      <div className={clsx('grid', showsVars ? 'md:grid-cols-[minmax(0,1fr)_220px]' : 'md:grid-cols-[minmax(0,1fr)_260px]')}>
        <pre className="overflow-x-auto py-3 font-mono text-sm leading-7">
          {lines.map((line, i) => (
            <div key={i} className={clsx('flex pr-4 transition-colors', i + 1 === current.line ? 'bg-accent/10' : '')}>
              <span className={clsx('w-10 shrink-0 select-none pr-3 text-right', i + 1 === current.line ? 'text-accent' : 'text-ink-3')} aria-hidden>
                {i + 1 === current.line ? '›' : i + 1}
              </span>
              <span className={i + 1 === current.line ? 'text-ink' : 'text-ink-2'}>{line || ' '}</span>
            </div>
          ))}
        </pre>
        <div className="space-y-4 border-t border-line p-4 md:border-l md:border-t-0">
          {showsVars && (
            <div>
              <p className="mb-2 text-xs text-ink-3">Variables</p>
              {vars.length ? (
                <dl className="space-y-1.5 font-mono text-sm">
                  {vars.map(([name, value]) => (
                    <div key={name} className="flex items-center gap-2">
                      <dt className="text-ink-2">{name}</dt>
                      <dd className="rounded border border-line-strong bg-raised px-2 py-0.5 text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-sm text-ink-3">None yet</p>
              )}
            </div>
          )}
          <div>
            <p className="mb-2 text-xs text-ink-3">Output</p>
            <pre className="min-h-[3.5rem] whitespace-pre-wrap rounded-md border border-line bg-canvas px-3 py-2 font-mono text-sm">{output || <span className="text-ink-3">Nothing printed yet</span>}</pre>
          </div>
        </div>
      </div>
      <figcaption className="space-y-3 border-t border-line p-4">
        <p className="min-h-[1.5rem]">
          <span className="mr-2 font-mono text-sm text-accent">Line {current.line}</span>
          <InlineText text={current.note} />
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Stepper step={step} total={section.steps.length} onStep={setStep} />
          <p className="text-sm text-ink-3">{section.caption}</p>
        </div>
      </figcaption>
    </figure>
  )
}

/** Shows an expression being reduced one operation at a time. */
export function ExpressionView({ section }: { section: Expression }) {
  const [step, setStep] = useState(0)
  return (
    <figure className="overflow-hidden rounded-lg border border-line bg-panel" tabIndex={0} onKeyDown={keys(step, section.steps.length, setStep)} aria-label="Step-through expression">
      <ol className="space-y-2 p-5 font-mono text-lg">
        {section.steps.slice(0, step + 1).map((s, i) => (
          <li key={i} className={clsx('flex items-baseline gap-4 transition-colors', i === step ? 'text-ink' : 'text-ink-3')}>
            <span className="w-4 text-sm" aria-hidden>
              {i === 0 ? '' : '='}
            </span>
            <span className={clsx(i === step && 'rounded bg-accent/10 px-2 py-0.5')}>{s.expression}</span>
          </li>
        ))}
      </ol>
      <figcaption className="space-y-3 border-t border-line p-4">
        <p className="min-h-[1.5rem]">{section.steps[step]!.note}</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Stepper step={step} total={section.steps.length} onStep={setStep} />
          <p className="text-sm text-ink-3">{section.caption}</p>
        </div>
      </figcaption>
    </figure>
  )
}
