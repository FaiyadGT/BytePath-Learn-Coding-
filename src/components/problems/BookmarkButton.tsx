import { Bookmark } from 'lucide-react'
import type { ProblemSummary } from '../../../shared/types'
import { errorMessage } from '../../api/client'
import { useSetBookmark } from '../../api/collections'
import { IconButton } from '../ui/Button'
import { useToast } from '../ui/Toast'

export function BookmarkButton({ problem }: { problem: ProblemSummary }) {
  const toast = useToast()
  const set = useSetBookmark(problem.slug)
  // Shows the new state right away; it falls back by itself if saving fails.
  const saved = set.isPending ? set.variables : problem.bookmarked
  return (
    <IconButton
      label={saved ? `Remove bookmark from ${problem.title}` : `Bookmark ${problem.title}`}
      aria-pressed={saved}
      onClick={() => !set.isPending && set.mutate(!saved, { onError: (error) => toast(errorMessage(error), 'error') })}
    >
      <Bookmark size={16} className={saved ? 'fill-accent text-accent' : undefined} />
    </IconButton>
  )
}
