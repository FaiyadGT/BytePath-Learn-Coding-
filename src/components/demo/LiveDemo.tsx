import clsx from 'clsx'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { useMediaQuery } from '../../hooks/useBrowser'
import { demoName, greetProgram, lapsProgram, weatherProgram } from '../../lib/demo-programs'
import { ProgramPlayer } from './ProgramPlayer'

const DEMOS = [
  { id: 'greet', label: 'Say hello' },
  { id: 'decide', label: 'Decide' },
  { id: 'repeat', label: 'Repeat' },
] as const

const READING_MS = 3200

/** Three tiny programs a visitor can change. They take turns until someone touches them. */
export function LiveDemo() {
  const id = useId()
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [current, setCurrent] = useState(0)
  const [auto, setAuto] = useState(true)
  const [replay, setReplay] = useState(0)
  const [finished, setFinished] = useState(false)
  const [name, setName] = useState('Ada')
  const [degrees, setDegrees] = useState(8)
  const [laps, setLaps] = useState(3)
  const touring = auto && !still

  const show = (index: number) => {
    setFinished(false)
    setReplay((n) => n + 1)
    setCurrent(index)
  }
  useEffect(() => {
    if (!touring || !finished) return
    const timer = setTimeout(() => show((current + 1) % DEMOS.length), READING_MS)
    return () => clearTimeout(timer)
  }, [touring, finished, current])

  const demo = DEMOS[current]!
  const program = demo.id === 'greet' ? greetProgram(name) : demo.id === 'decide' ? weatherProgram(degrees) : lapsProgram(laps)
  const small = 'flex items-center gap-1.5 rounded px-2 py-1.5 text-sm text-ink-3 transition-colors hover:bg-hover hover:text-ink'

  return (
    <section aria-label="Programs you can change" className="overflow-hidden rounded-lg border border-line-strong bg-panel">
      <div className="flex items-center justify-between gap-2 border-b border-line px-2 py-1.5">
        <div role="group" aria-label="Choose a program" className="flex gap-1">
          {DEMOS.map((d, i) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={i === current}
              onClick={() => {
                setAuto(false)
                show(i)
              }}
              className={clsx('rounded px-2.5 py-1.5 text-sm font-medium transition-colors', i === current ? 'bg-hover text-ink' : 'text-ink-3 hover:text-ink')}
            >
              {d.label}
            </button>
          ))}
        </div>
        <div className="flex">
          {!still && (
            <button type="button" onClick={() => setAuto(!auto)} aria-label={auto ? 'Pause the tour' : 'Play the tour'} title={auto ? 'Pause' : 'Play'} className={small}>
              {auto ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setAuto(false)
              show(current)
            }}
            className={small}
          >
            <RotateCcw size={13} aria-hidden /> Run<span className="hidden sm:inline"> again</span>
          </button>
        </div>
      </div>

      <ProgramPlayer key={`${demo.id}-${replay}`} program={program} minLines={5} minOutput={5} announce={!auto} onFinish={() => setFinished(true)} />

      <div className="flex min-h-[4.25rem] items-center gap-3 border-t border-line bg-raised px-4 py-3" onFocus={() => setAuto(false)} onPointerDown={() => setAuto(false)}>
        {demo.id === 'greet' && (
          <>
            <label htmlFor={`${id}-name`} className="shrink-0 text-sm text-ink-2">
              Your name
            </label>
            <input
              id={`${id}-name`}
              value={name}
              onChange={(e) => setName(demoName(e.target.value))}
              autoComplete="off"
              spellCheck={false}
              className="h-9 w-full min-w-0 rounded-md border border-line-strong bg-canvas px-3 font-mono text-sm hover:border-ink-3 focus:border-accent focus:outline-none"
            />
          </>
        )}
        {demo.id === 'decide' && <Slider id={`${id}-degrees`} label="Temperature" value={degrees} min={-5} max={35} onChange={setDegrees} />}
        {demo.id === 'repeat' && <Slider id={`${id}-laps`} label="Laps" value={laps} min={1} max={4} onChange={setLaps} />}
      </div>
    </section>
  )
}

function Slider({ id, label, value, min, max, onChange }: { id: string; label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <>
      <label htmlFor={id} className="shrink-0 text-sm text-ink-2">
        {label}
      </label>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-9 w-full min-w-0 cursor-pointer accent-accent" />
      <span className="w-7 shrink-0 text-right font-mono text-sm tabular-nums" aria-hidden>
        {value}
      </span>
    </>
  )
}
