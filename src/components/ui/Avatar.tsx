import clsx from 'clsx'

/** Muted, so an avatar never competes with the accent colour. */
const COLORS = [
  'bg-[#2c3a5c] text-[#c3d2f7]',
  'bg-[#46305a] text-[#e2c8f5]',
  'bg-[#1f4a45] text-[#b3e6dc]',
  'bg-[#553a25] text-[#f3d0ae]',
  'bg-[#572f3f] text-[#f5c1d1]',
  'bg-[#3d4722] text-[#dcebaf]',
]

/** The person's initial on a colour that always stays the same for their username. */
export function Avatar({ username, displayName, className }: { username: string; displayName: string; className?: string }) {
  let hash = 0
  for (const ch of username.toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return (
    <span aria-hidden className={clsx('grid shrink-0 place-items-center rounded-full font-semibold uppercase', COLORS[hash % COLORS.length], className)}>
      {[...displayName][0]}
    </span>
  )
}
