import { ShieldAlert, ShieldCheck } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useEventSimilarity } from './api'
import type { Pair } from './similarity'

const LEVEL: Record<Pair['level'], { label: string; cls: string }> = {
  very_high: { label: 'Very high', cls: 'bg-danger-soft text-danger' },
  high: { label: 'High', cls: 'bg-warning-soft text-warning' },
  some: { label: 'Some overlap', cls: 'bg-sunken text-muted-foreground' },
}

/** Pairs of entries in the same round that share wording or links. A reason to look closer, never a verdict. */
export function SimilarityPanel({ eventId, labelOf, only }: { eventId: string; labelOf: (submissionId: string, registrationId: string) => string; only?: string }) {
  const sim = useEventSimilarity(eventId)
  if (sim.isPending) return <Skeleton className="h-20 w-full" />
  if (sim.isError) return <p className="text-[13px] text-muted-foreground">Could not run the similarity check: {sim.error.message}</p>
  const reg = new Map(sim.data.subs.map((s) => [s.id, s.registration_id]))
  const name = (id: string) => labelOf(id, reg.get(id) ?? '')
  const pairs = sim.data.pairs.filter((p) => !only || p.a === only || p.b === only)
  return (
    <div className="grid gap-3">
      {pairs.length === 0 ? (
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <ShieldCheck className="size-4 text-success" /> No entries in this round share wording or links.
        </p>
      ) : (
        pairs.map((p) => (
          <div key={`${p.a}-${p.b}`} className="grid gap-1 rounded-lg border p-3 text-[13px]">
            <p className="flex flex-wrap items-center gap-2">
              <ShieldAlert className="size-4 text-warning" />
              <span className="font-medium">{only ? name(p.a === only ? p.b : p.a) : `${name(p.a)} and ${name(p.b)}`}</span>
              <span className={cn('rounded-md px-2 py-0.5 text-[12px] font-medium', LEVEL[p.level].cls)}>{LEVEL[p.level].label}</span>
              {p.score > 0 && <span className="tabular-nums text-muted-foreground">{Math.round(p.score * 100)}% of the shorter entry’s phrases match</span>}
            </p>
            {p.sharedLinks.length > 0 && <p className="text-muted-foreground">Same link: {p.sharedLinks.join(', ')}</p>}
            {p.samples.length > 0 && <p className="text-muted-foreground">Shared wording, for example: “{p.samples.join('”, “')}”</p>}
          </div>
        ))
      )}
      <p className="text-[12px] text-muted-foreground">This compares entries in the same round with each other, using their written text and links. It does not search the internet or read attached files. Similar wording can have an innocent cause, so look before you decide.</p>
    </div>
  )
}
