import { Bot, ClipboardCheck } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { useEvent } from '@/features/events/api'
import { Button } from '@/components/ui/button'
import { SimilarityPanel } from '@/features/evaluate/SimilarityPanel'
import { aiEvaluate, useQueue } from '@/features/evaluate/api'
import { AI_MODE_LABEL } from '@/features/organizer/ai'
import { useQueryClient } from '@tanstack/react-query'
import { cn } from '@/lib/utils'

const STATUS = { todo: 'To review', draft: 'Draft', done: 'Evaluated', conflict: 'Conflict' } as const
type Filter = 'all' | keyof typeof STATUS

type Batch = { total: number; done: number; failed: number; running: boolean; error?: string }

/** Checking mode for this event: score by hand, or let the free model go through the pending entries. */
function AiBar({ mode, pending }: { mode: 'suggest' | 'auto'; pending: string[] }) {
  const qc = useQueryClient()
  const [batch, setBatch] = useState<Batch | null>(null)
  const stop = useRef(false)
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
      void qc.invalidateQueries({ queryKey: ['evaluate'] })
    }
    setBatch({ ...state, running: false })
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-primary-soft p-4">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Bot className="size-4" /> AI checking is on: {AI_MODE_LABEL[mode].title}
        </p>
        <p className="mt-0.5 text-[12px] text-muted-foreground">
          {mode === 'suggest' ? 'The model fills a draft for each entry. You review and submit.' : 'The model’s marks are submitted as your evaluation, labelled AI-assisted. You can edit them afterwards.'} You can always mark an entry by hand instead.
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
          <Bot /> {pending.length === 0 ? 'Nothing left to check' : `Check ${pending.length} pending with AI`}
        </Button>
      )}
    </div>
  )
}

/** The blind review queue for one event (atlas EVA-03W, EVA-12W, EVA-13W). */
export function ReviewQueue() {
  const { eventId } = useParams()
  const event = useEvent(eventId)
  const queue = useQueue(eventId)
  const [filter, setFilter] = useState<Filter>('all')
  const rows = (queue.data ?? []).filter((q) => filter === 'all' || q.status === filter)

  return (
    <div className="grid gap-5">
      <PageHeader overline="Evaluate" title={event.data ? `${event.data.title} · Review queue` : 'Review queue'} description="Entries are anonymous. Declare a conflict if you know the team." />
      {event.data && event.data.ai_grading !== 'off' && (
        <AiBar mode={event.data.ai_grading} pending={(queue.data ?? []).filter((r) => r.status === 'todo').map((r) => r.submission_id)} />
      )}
      {(queue.data?.length ?? 0) > 1 && (
        <details className="rounded-lg border bg-card p-4">
          <summary className="cursor-pointer text-sm font-semibold">Similarity check</summary>
          <div className="mt-3">
            <SimilarityPanel eventId={eventId!} labelOf={(id) => queue.data?.find((q) => q.submission_id === id)?.label ?? 'Entry'} />
          </div>
        </details>
      )}
      <Segmented
        label="Filter"
        value={filter}
        onChange={setFilter}
        options={[{ value: 'all', label: 'All' }, ...(Object.keys(STATUS) as (keyof typeof STATUS)[]).map((k) => ({ value: k, label: STATUS[k] }))]}
        className="self-start"
      />
      {queue.isPending ? (
        <Skeleton className="h-48 w-full" />
      ) : queue.isError ? (
        <EmptyState icon={ClipboardCheck} title="Can’t open this queue" body={queue.error.message} />
      ) : rows.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="Nothing here" body="Entries appear once teams submit." />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          {rows.map((q) => (
            <Link key={q.submission_id} to={`/evaluate/${eventId}/${q.submission_id}`} className="flex items-center gap-4 border-b px-4 py-3 text-[13px] last:border-b-0 hover:bg-sunken">
              <span className="w-24 font-mono font-semibold">{q.label}</span>
              <span className="flex-1 text-muted-foreground">{q.round_name}</span>
              {q.my_total !== null && <span className="tabular-nums">{q.my_total}</span>}
              <span className={cn('rounded-md bg-sunken px-2 py-0.5 text-[12px] font-medium', q.status === 'done' && 'bg-success-soft text-success', q.status === 'conflict' && 'bg-warning-soft text-warning')}>
                {STATUS[q.status]}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
