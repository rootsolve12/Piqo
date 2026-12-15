import { Send } from 'lucide-react'
import { useState } from 'react'
import { ConfirmButton } from '@/components/ConfirmButton'
import { Label, NumberInput } from '@/components/ui/input'
import type { Round } from '@/lib/database.types'
import { useEventRegistrations, useSetOutcomes } from '../api'
import { useSaveThresholds } from '../rounds'
import { type Scored, selectAdvancing } from './advancing'
import { useOutcomesForEvent } from './useOutcomesForEvent'

/**
 * The organizer's last check before a round's results go out. Shows exactly who advances and who is out
 * (people who never took part are out too), then publishes. Later rounds open only to those who advance.
 */
export function PublishResults({ round, entries, earlierRounds, unit }: { round: Round; entries: Scored[]; earlierRounds: string[]; unit: string }) {
  const regs = useEventRegistrations(round.event_id)
  const prior = useOutcomesForEvent(earlierRounds)
  const publish = useSetOutcomes(round.id)
  const thresholds = useSaveThresholds(round.id, round.event_id)
  const [pass, setPass] = useState(round.pass_score?.toString() ?? '')
  const [top, setTop] = useState(round.cutoff?.toString() ?? '')
  const passN = pass.trim() === '' ? null : Number(pass)
  const topN = top.trim() === '' ? null : Math.max(0, Number(top) || 0)

  const advancing = selectAdvancing(entries, passN, topN)
  const inRound = (regs.data ?? []).filter((r) => r.status === 'approved' && !prior.data?.has(r.id))
  const out = Math.max(0, inRound.length - advancing.length)
  const notTaken = Math.max(0, inRound.length - entries.length)
  const ready = regs.data !== undefined && prior.data !== undefined && (passN !== null || topN !== null) && !(passN !== null && Number.isNaN(passN))

  return (
    <div className="grid gap-3 rounded-lg border p-4">
      <h3 className="font-semibold">Results and who goes through</h3>
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1">
          <Label htmlFor={`pm-${round.id}`}>Pass mark ({unit})</Label>
          <NumberInput id={`pm-${round.id}`} min={0} className="w-28" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="None" />
        </div>
        <div className="grid gap-1">
          <Label htmlFor={`top-${round.id}`}>Or only the top</Label>
          <NumberInput id={`top-${round.id}`} min={0} className="w-24" value={top} onChange={(e) => setTop(e.target.value)} placeholder="All" />
        </div>
        <p className="pb-2 text-[13px] text-muted-foreground">
          {ready ? `${advancing.length} advance · ${out} out (${notTaken} did not take part)` : 'Set a pass mark, a top limit, or both.'}
        </p>
      </div>
      {advancing.length > 0 && (
        <p className="text-[13px] text-text-2">
          Advancing: {advancing.slice(0, 12).map((e) => e.name).join(', ')}
          {advancing.length > 12 ? ` and ${advancing.length - 12} more` : ''}
        </p>
      )}
      <div className="flex justify-end">
        <ConfirmButton
          className="bg-primary text-primary-foreground hover:bg-primary-hover"
          disabled={!ready || publish.isPending}
          title="Publish this round’s results?"
          description={`${advancing.length} will advance. ${out} will be marked out, including ${notTaken} who did not take part. Everyone is told, and the next rounds open only to those who advance.`}
          confirmLabel="Publish results"
          onConfirm={() => {
            thresholds.mutate({ pass_score: passN, cutoff: topN })
            publish.mutate({ advanced: advancing.map((e) => e.id) })
          }}
        >
          <Send /> Publish results
        </ConfirmButton>
      </div>
    </div>
  )
}
