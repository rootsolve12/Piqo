import { Bookmark, BookmarkCheck } from 'lucide-react'
import { useAuth } from '@/auth/useAuth'
import { cn } from '@/lib/utils'
import { useToggleWatch, useWatchlist } from './api'

/** Round save toggle shown on event banners. */
export function SaveButton({ eventId, title, className }: { eventId: string; title: string; className?: string }) {
  const { session } = useAuth()
  const watchlist = useWatchlist()
  const toggle = useToggleWatch(eventId)
  if (!session) return null
  const saved = Boolean(watchlist.data?.some((w) => w.event_id === eventId))
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${title} from Saved` : `Save ${title}`}
      disabled={toggle.isPending}
      onClick={() => toggle.mutate(saved)}
      className={cn(
        'flex size-8 items-center justify-center rounded-full bg-surface/95 text-foreground shadow-[var(--shadow-1)] outline-none hover:bg-surface focus-visible:shadow-[0_0_0_3px_var(--ring)]',
        saved && 'text-primary-text',
        className,
      )}
    >
      {saved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
    </button>
  )
}
