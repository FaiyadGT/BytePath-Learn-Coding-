import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { useMediaQuery } from '../../hooks/useBrowser'
import type { DemoProgram } from '../../lib/demo-programs'

const STEP_MS = 550
const FINISHED = Number.MAX_SAFE_INTEGER

const TOKEN = /("[^"]*"|\b(?:if|elif|else|for|in|def|return)\b|\b\d+\b)/g

function Highlighted({ code }: { code: string }) {
  return code.split(TOKEN).map((part, i) => {
    if (i % 2 === 0) return part
    const color = part.startsWith('"') ? 'text-[#bcdc78]' : /^\d/.test(part) ? 'text-[#edb977]' : 'text-[#b9a0ff]'
    return (
      <span key={i} className={color}>
        {part}
      </span>
    )
  })
}

/**
 * Runs a program one line at a time when it first appears. Changing the program afterwards
 * updates it in place; mount it again with a new key to replay it.
 */
export function ProgramPlayer({ program, minLines, minOutput, announce = false, onFinish }: { program: DemoProgram; minLines: number; minOutput: number; announce?: boolean; onFinish?: () => void }) {
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [played, setPlayed] = useState(0)
  const total = program.steps.length
  const done = still || played >= total
  const finish = useRef(onFinish)
  useEffect(() => {
    finish.current = onFinish
  })

  useEffect(() => {
    if (done) {
      setPlayed(FINISHED)
      finish.current?.()
      return
    }
    const timer = setTimeout(() => setPlayed((n) => n + 1), STEP_MS)
    return () => clearTimeout(timer)
  }, [done, played])

  const shown = done ? total : played
  const active = done ? null : program.steps[played - 1]?.line
  const output = program.steps.slice(0, shown).flatMap((s) => (s.output === undefined ? [] : [s.output]))

  return (
    <>
      <pre className="overflow-x-auto py-4 font-mono text-[13px] leading-7 sm:text-[15px]" style={{ minHeight: `calc(${minLines * 1.75}rem + 2rem)` }}>
        {program.code.map((line, i) => (
          <div key={i} className={clsx('pr-4 transition-colors duration-200', active === i + 1 && 'bg-accent/10')}>
            <span className={clsx('mr-4 inline-block w-10 select-none text-right', active === i + 1 ? 'text-accent' : 'text-[#565962]')} aria-hidden>
              {i + 1}
            </span>
            <Highlighted code={line} />
          </div>
        ))}
      </pre>
      <div className="border-t border-line p-4">
        <p className="mb-2 text-sm text-ink-3">Output</p>
        <div aria-live={announce && done ? 'polite' : 'off'} className="break-words font-mono text-[13px] leading-7 sm:text-[15px]" style={{ minHeight: `${minOutput * 1.75}rem` }}>
          {output.map((line, i) => (
            <p key={i} className="animate-rise">
              {line}
            </p>
          ))}
        </div>
      </div>
    </>
  )
}
