import { AlertCircle, CheckCircle2, X } from 'lucide-react'
import { createContext, type ReactNode, useCallback, useContext, useRef, useState } from 'react'

type Kind = 'success' | 'error'
interface Toast {
  id: number
  kind: Kind
  message: string
}

const Context = createContext<(message: string, kind?: Kind) => void>(() => {})
export const useToast = () => useContext(Context)

const LIFETIME = { success: 3500, error: 7000 }

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)
  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), [])
  const show = useCallback(
    (message: string, kind: Kind = 'success') => {
      const id = nextId.current++
      // Repeating a message replaces it instead of stacking copies.
      setToasts((all) => [...all.filter((t) => t.message !== message), { id, kind, message }].slice(-3))
      setTimeout(() => dismiss(id), LIFETIME[kind])
    },
    [dismiss],
  )

  return (
    <Context.Provider value={show}>
      {children}
      <div role="status" aria-live="polite" className="fixed bottom-4 right-4 z-50 flex w-[min(360px,calc(100vw-32px))] flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className="flex animate-rise items-start gap-3 rounded-lg border border-line-strong bg-raised p-3 shadow-xl">
            {t.kind === 'success' ? (
              <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-pass" aria-hidden />
            ) : (
              <AlertCircle size={17} className="mt-0.5 shrink-0 text-fail" aria-hidden />
            )}
            <p className="flex-1 text-sm">{t.message}</p>
            <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="rounded text-ink-3 hover:text-ink">
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </Context.Provider>
  )
}
