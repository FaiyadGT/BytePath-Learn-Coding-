/** Renders the small markup used in problem and lesson text: paragraphs, `code`, **bold**, and lists of lines starting with "- ". */
export function RichText({ text }: { text: string }) {
  return (
    <div className="space-y-3 leading-relaxed text-ink-2">
      {text.split('\n\n').map((block, i) => {
        const lines = block.split('\n')
        const intro = lines.filter((l) => !l.startsWith('- '))
        const items = lines.filter((l) => l.startsWith('- '))
        if (!items.length) {
          return (
            <p key={i}>
              <InlineText text={block} />
            </p>
          )
        }
        return (
          <div key={i} className="space-y-2">
            {intro.length > 0 && (
              <p>
                <InlineText text={intro.join('\n')} />
              </p>
            )}
            <ul className="list-disc space-y-1.5 pl-5 marker:text-ink-3">
              {items.map((item, j) => (
                <li key={j}>
                  <InlineText text={item.slice(2)} />
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}

export function InlineText({ text }: { text: string }) {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith('`')) {
      return (
        <code key={i} className="rounded border border-line bg-raised px-1 py-px font-mono text-[0.92em] text-ink">
          {part.slice(1, -1)}
        </code>
      )
    }
    if (part.startsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      )
    }
    return part
  })
}
