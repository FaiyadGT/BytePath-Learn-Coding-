import { type FormEvent, useState } from 'react'
import { ApiError, errorMessage } from '../api/client'

/** Text fields, submission state, and errors placed next to the field they concern. */
export function useForm<T extends Record<string, string>>(initial: T, onSubmit: (values: T) => Promise<void>) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  return {
    values,
    formError,
    submitting,
    reset: (next: T = initial) => setValues(next),
    field: (name: keyof T & string) => ({
      name,
      value: values[name],
      error: errors[name],
      onChange: (e: { target: { value: string } }) => {
        const { value } = e.target
        setValues((v) => ({ ...v, [name]: value }))
        setErrors((all) => ({ ...all, [name]: undefined }))
      },
    }),
    submit: async (e: FormEvent) => {
      e.preventDefault()
      if (submitting) return
      setSubmitting(true)
      setErrors({})
      setFormError(null)
      try {
        await onSubmit(values)
      } catch (error) {
        const fields = error instanceof ApiError ? error.fields : {}
        const known = Object.fromEntries(Object.entries(fields).filter(([key]) => key in values))
        setErrors(known as Partial<Record<keyof T, string>>)
        if (!Object.keys(known).length) setFormError(errorMessage(error))
      } finally {
        setSubmitting(false)
      }
    },
  }
}
