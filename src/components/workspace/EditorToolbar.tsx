import { AArrowDown, AArrowUp, Braces, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { type Language, LANGUAGE_LABELS, LANGUAGES } from '../../../shared/types'
import { IconButton } from '../ui/Button'
import { ConfirmDialog } from '../ui/Dialog'
import { Select } from '../ui/Field'

export const FONT = { min: 11, max: 22, initial: 14 }

export function EditorToolbar({
  language,
  onLanguage,
  fontSize,
  onFontSize,
  onFormat,
  onReset,
  canReset,
  syncStatus,
}: {
  language: Language
  onLanguage: (language: Language) => void
  fontSize: number
  onFontSize: (size: number) => void
  onFormat: () => void
  onReset: () => void
  canReset: boolean
  syncStatus: string
}) {
  const [confirming, setConfirming] = useState(false)
  return (
    <div className="flex h-12 shrink-0 items-center gap-1 border-b border-line px-3">
      <Select label="Language" className="w-32" value={language} onChange={(e) => onLanguage(e.target.value as Language)}>
        {LANGUAGES.map((l) => (
          <option key={l} value={l}>
            {LANGUAGE_LABELS[l]}
          </option>
        ))}
      </Select>
      <span className="hidden max-w-28 truncate text-xs text-ink-3 sm:inline" role="status">{syncStatus}</span>
      <div className="ml-auto flex items-center">
        <IconButton label="Smaller text" disabled={fontSize <= FONT.min} onClick={() => onFontSize(fontSize - 1)}>
          <AArrowDown size={17} />
        </IconButton>
        <IconButton label="Larger text" disabled={fontSize >= FONT.max} onClick={() => onFontSize(fontSize + 1)}>
          <AArrowUp size={17} />
        </IconButton>
        <span className="mx-1.5 h-4 w-px bg-line-strong" aria-hidden />
        <IconButton label="Format code (Shift+Alt+F)" onClick={onFormat}>
          <Braces size={16} />
        </IconButton>
        <IconButton label="Reset to starter code" disabled={!canReset} onClick={() => setConfirming(true)}>
          <RotateCcw size={15} />
        </IconButton>
      </div>
      <ConfirmDialog open={confirming} title="Reset your code?" confirmLabel="Reset code" onConfirm={onReset} onClose={() => setConfirming(false)}>
        This replaces your {LANGUAGE_LABELS[language]} code for this problem with the starter code. Past submissions aren’t affected.
      </ConfirmDialog>
    </div>
  )
}
