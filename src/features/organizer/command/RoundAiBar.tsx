import { useQueryClient } from '@tanstack/react-query'
import { Bot } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useEvent } from '@/features/events/api'
import { aiEvaluate } from '@/features/evaluate/api'
import type { Round } from '@/lib/database.types'
import { AI_MODE_LABEL, useSetAiMode } from '../ai'

type Batch = { total: number; done: number; failed: number; running: boolean; error?: string }

/** Automatic evaluation for one round: the free AI checker marks every entry that has no score yet. */
export function RoundAiBar({ round, pending }: { round: Round; pending: string[] }) {
  const qc = useQueryClient()
  const event = useEvent(round.event_id)
  const setMode = useSetAiMode(round.event_id)
  const [batch, setBatch] = useState<Batch | null>(null)
  const stop = useRef(false)
  const mode = event.data?.ai_grading
  if (!mode) return null

  const run = async () => {
    stop.current = false
    let state: Batch = { total: pending.length, done: 0, failed: 0, running: true }
    setBatch(state)
    for (const id of pending) {
      if (stop.current) break
      try {
        await aiEvaluate(id)
        state = { ...state, done: state.done + 1 }
      } catch (e) {
        state = { ...state, failed: state.failed + 1, error: (e as Error).message }
        // The daily free allowance is shared, so stop instead of failing every remaining entry.
        if (/allowance/i.test(state.error ?? '')) break
      }
      setBatch(state)
      void qc.invalidateQueries({ queryKey: ['organizer', 'round-review', round.id] })
      void qc.invalidateQueries({ queryKey: ['evaluate'] })
    }
    setBatch({ ...state, running: false })
  }

  if (mode === 'off') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Bot className="size-4" /> Automatic evaluation is off for this event
          </p>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Turn it on to let the free AI checker mark this round’s entries against your criteria. You review everything before results go out.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={setMode.isPending} onClick={() => setMode.mutate('suggest')}>
            Turn on: suggest
          </Button>
          <Button disabled={setMode.isPending} onClick={() => setMode.mutate('auto')}>
            Turn on: automatic
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-primary-soft p-4">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Bot className="size-4" /> Automatic evaluation: {AI_MODE_LABEL[mode].title}
        </p>
        <p className="mt-0.5 text-[12px] text-muted-foreground">
          {mode === 'suggest'
            ? 'The checker fills a draft for each entry. Open the evaluator queue to review and submit them, then they count here.'
            : 'The checker’s marks count as an evaluation, labelled AI-assisted. Edit any score before you publish. Then use the pass mark to tick who goes through.'}{' '}
          It follows the criteria and marking instructions you set for this round.
        </p>
        {batch && (
          <p className="mt-1 text-[13px]" aria-live="polite">
            {batch.running ? 'Checking… ' : 'Finished. '}
            {batch.done} of {batch.total} done{batch.failed ? `, ${batch.failed} could not be checked` : ''}.{!batch.running && batch.error ? ` ${batch.error}` : ''}
          </p>
        )}
      </div>
      {batch?.running ? (
        <Button variant="secondary" onClick={() => (stop.current = true)}>
          Stop
        </Button>
      ) : (
        <Button disabled={pending.length === 0} onClick={() => void run()}>
          <Bot /> {pending.length === 0 ? 'Nothing left to check' : `Evaluate ${pending.length} with AI`}
        </Button>
      )}
    </div>
  )
}
