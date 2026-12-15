import { Play, Square } from 'lucide-react'
import { ConfirmButton } from '@/components/ConfirmButton'
import { roundState } from '@/features/events/rounds'
import type { Round } from '@/lib/database.types'
import { useSetRoundWindow } from '../rounds'

const STATE = { upcoming: 'Not started', live: 'Running', done: 'Ended' } as const

/** Start a round now or end it now, whatever its scheduled times were. */
export function RoundControls({ round }: { round: Round }) {
  const set = useSetRoundWindow(round.id, round.event_id)
  const state = roundState(round)
  const label = STATE[state]
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-3">
      <p className="text-sm">
        <span className="font-medium">{round.name}</span> <span className="text-muted-foreground">· {label}</span>
      </p>
      <div className="ml-auto flex gap-2">
        {state !== 'live' && (
          <ConfirmButton
            className="bg-primary text-primary-foreground hover:bg-primary-hover"
            disabled={set.isPending}
            title="Start this round now?"
            description="Participants can open it straight away. Its scheduled end is cleared, so end it yourself or edit the time afterwards."
            confirmLabel="Start now"
            onConfirm={() => set.mutate({ starts_at: new Date().toISOString(), ends_at: null })}
          >
            <Play /> Start now
          </ConfirmButton>
        )}
        {state === 'live' && (
          <ConfirmButton
            disabled={set.isPending}
            title="End this round now?"
            description="No one can open it after this. People already inside keep their own timer."
            confirmLabel="End now"
            onConfirm={() => set.mutate({ ends_at: new Date().toISOString() })}
          >
            <Square /> End now
          </ConfirmButton>
        )}
      </div>
    </div>
  )
}
