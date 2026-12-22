import clsx from 'clsx'
import { ChevronDown, Eye, EyeOff } from 'lucide-react'
import { type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes, useId, useState } from 'react'

const control =
  'w-full rounded-md border bg-canvas text-ink placeholder:text-ink-3 transition-colors hover:border-ink-3 focus:border-accent focus:outline-none'
const border = (error?: string) => (error ? 'border-fail' : 'border-line-strong')

interface FieldProps {
  label: string
  hint?: ReactNode
  error?: string
}

function Wrapper({ id, label, hint, error, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-2">
        {label}
      </label>
      {children}
      {(error || hint) && (
        <p id={`${id}-note`} className={clsx('mt-1.5 text-sm', error ? 'text-fail' : 'text-ink-3')}>
          {error ?? hint}
        </p>
      )}
    </div>
  )
}

const describe = (id: string, { hint, error }: Pick<FieldProps, 'hint' | 'error'>) => ({
  id,
  'aria-invalid': error ? true : undefined,
  'aria-describedby': hint || error ? `${id}-note` : undefined,
})

export function TextField({ label, hint, error, type = 'text', ...rest }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const secret = type === 'password'
  return (
    <Wrapper id={id} label={label} hint={hint} error={error}>
      <div className="relative">
        <input
          {...describe(id, { hint, error })}
          type={secret && visible ? 'text' : type}
          className={clsx(control, border(error), 'h-10 px-3', secret && 'pr-11')}
          {...rest}
        />
        {secret && (
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-md text-ink-3 hover:text-ink"
          >
            {visible ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
    </Wrapper>
  )
}

export function TextArea({ label, hint, error, ...rest }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <Wrapper id={id} label={label} hint={hint} error={error}>
      <textarea {...describe(id, { hint, error })} className={clsx(control, border(error), 'resize-y px-3 py-2')} {...rest} />
    </Wrapper>
  )
}

/** Compact native select for toolbars, so keyboard and touch behave as people expect. */
export function Select({
  label,
  className,
  children,
  ...rest
}: { label: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={clsx('relative', className)}>
      <select
        aria-label={label}
        className="h-9 w-full cursor-pointer appearance-none rounded-md border border-line-strong bg-panel pl-3 pr-8 text-sm text-ink transition-colors hover:bg-hover"
        {...rest}
      >
        {children}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
    </div>
  )
}
