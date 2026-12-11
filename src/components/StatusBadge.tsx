import type { EventStatus } from '@/lib/database.types'
import { EVENT_STATUS, FLAG_BADGE, REJECTED_BADGE } from '@/lib/status'
import { cn } from '@/lib/utils'

type BadgeStatus = EventStatus | 'flagged' | 'rejected'

export function StatusBadge({ status, className }: { status: BadgeStatus; className?: string }) {
  const meta = status === 'flagged' ? FLAG_BADGE : status === 'rejected' ? REJECTED_BADGE : EVENT_STATUS[status]
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        meta.className,
        className,
      )}
    >
      {meta.label}
    </span>
  )
}
