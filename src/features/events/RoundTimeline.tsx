import { ListOrdered } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { Markdown } from '@/components/Markdown'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime, formatRange } from '@/lib/dates'
import type { Round } from '@/lib/database.types'
import { cn } from '@/lib/utils'
import { ROUND_TYPE_LABEL, roundState } from './rounds'

/** The event's own rounds, in the organizer's order, as a vertical timeline. */
export function RoundTimeline({ rounds }: { rounds: Round[] | undefined }) {
  if (rounds === undefined) return <Skeleton className="h-32 w-full" />
  if (rounds.length === 0) return <EmptyState icon={ListOrdered} title="The organizers haven’t announced the rounds yet." />
  return (
    <ol className="relative flex flex-col gap-6 border-l-2 border-border pl-6">
      {rounds.map((r, i) => {
        const state = roundState(r)
        return (
          <li key={r.id} className="relative">
            <span
              aria-hidden
              className={cn(
                'absolute top-0.5 -left-[33px] flex size-6 items-center justify-center rounded-full border-2 bg-surface text-xs font-semibold',
                state === 'done' && 'border-green-600 text-green-700',
                state === 'live' && 'border-primary bg-primary text-primary-foreground',
                state === 'upcoming' && 'border-border text-muted-foreground',
              )}
            >
              {i + 1}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold">{r.name}</h3>
              <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs">{ROUND_TYPE_LABEL[r.type]}</span>
              {state === 'live' && r.ends_at && (
                <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                  Open until {formatDateTime(r.ends_at)}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">{formatRange(r.starts_at, r.ends_at)}</p>
            {r.cutoff && <p className="text-xs text-muted-foreground">Top {r.cutoff} advance</p>}
            <Markdown className="mt-2">{r.instructions}</Markdown>
          </li>
        )
      })}
    </ol>
  )
}
