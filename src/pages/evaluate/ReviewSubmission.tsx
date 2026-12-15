import { ArrowLeft, Bot, ExternalLink, Paperclip } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ConfirmButton } from '@/components/ConfirmButton'
import { EmptyState } from '@/components/EmptyState'
import { Markdown } from '@/components/Markdown'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input, Label, Textarea } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { SimilarityPanel } from '@/features/evaluate/SimilarityPanel'
import { useAiEvaluate, useEventSimilarity, useDeclareConflict, useQueue, useSaveDraft, useSubmission, useSubmitEvaluation } from '@/features/evaluate/api'
import { useEvent, useRounds } from '@/features/events/api'
import { DEFAULT_RUBRIC, rubricMax } from '@/features/organizer/rubric'
import { toast } from 'sonner'
import { openSubmittedFile } from '@/features/workspace/files'

/** Review one entry: its work, the rubric, draft and final evaluation, conflict declaration (atlas EVA-04W to EVA-11W). */
export function ReviewSubmission() {
  const { eventId, submissionId = '' } = useParams()
  const data = useSubmission(submissionId)
  const queue = useQueue(eventId)
  const rounds = useRounds(eventId)
  const event = useEvent(eventId)
  const ai = useAiEvaluate(submissionId)
  const declare = useDeclareConflict(submissionId)
  const [conflictOpen, setConflictOpen] = useState(false)
  const [reason, setReason] = useState('')

  const entry = queue.data?.find((q) => q.submission_id === submissionId)
  const round = rounds.data?.find((r) => r.id === entry?.round_id)
  const rubric = round?.rubric.length ? round.rubric : DEFAULT_RUBRIC

  if (data.isPending || queue.isPending) return <Skeleton className="h-64 w-full" />
  if (!data.data || !entry) return <EmptyState icon={ArrowLeft} title="Entry not available" body="You may not be an evaluator for this event." />

  const { submission, conflict, score, draft } = data.data
  const locked = Boolean(conflict)

  return (
    <div className="grid gap-5">
      <Link to={`/evaluate/${eventId}`} className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Review queue
      </Link>
      <div>
        <p className="t-over">{entry.round_name}</p>
        <h1 className="text-[26px] leading-8 font-semibold tracking-[-.02em]">{entry.label}</h1>
      </div>
      <SimilarNote eventId={eventId!} submissionId={submissionId} labelOf={(id) => queue.data?.find((q) => q.submission_id === id)?.label ?? 'Another entry'} />
      {conflict && <p className="rounded-lg bg-warning-soft p-3 text-[13px] text-warning">You declared a conflict of interest: {conflict.reason}. This entry is closed to you.</p>}
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <section className="grid content-start gap-4 rounded-lg border bg-card p-5">
          <Markdown>{submission.content || '_No description._'}</Markdown>
          {submission.files.length > 0 && (
            <ul className="grid gap-1">
              {submission.files.map((f) => (
                <li key={f.path}>
                  <button type="button" onClick={() => void openSubmittedFile(f).catch((e: Error) => toast.error(e.message))} className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                    <Paperclip className="size-3.5" /> {f.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {submission.links.length > 0 && (
            <ul className="grid gap-1">
              {submission.links.map((l) => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                    <ExternalLink className="size-3.5" /> {l.label || l.url}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
        <ScorePanel ai={ai} key={`${submissionId}-${draft?.updated_at ?? ''}-${score?.created_at ?? ''}-${score?.total ?? ''}`} aiMode={event.data?.ai_grading ?? 'off'} submissionId={submissionId} rubric={rubric} initial={score ?? draft ?? null} locked={locked} hasFinal={Boolean(score)} onConflict={() => setConflictOpen(true)} />
      </div>
      <Dialog open={conflictOpen} onOpenChange={setConflictOpen}>
        <DialogContent title="Declare a conflict of interest" description="You will not be able to score this entry. The organizers are told why.">
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              declare.mutate(reason, { onSuccess: () => setConflictOpen(false) })
            }}
          >
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: I mentored this team" required minLength={3} maxLength={500} />
            <Button type="submit" disabled={declare.isPending}>
              Declare conflict
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ScorePanel({
  ai,
  aiMode,
  submissionId,
  rubric,
  initial,
  locked,
  hasFinal,
  onConflict,
}: {
  ai: ReturnType<typeof useAiEvaluate>
  aiMode: 'off' | 'suggest' | 'auto'
  submissionId: string
  rubric: { name: string; max: number }[]
  initial: { criteria: Record<string, number>; comment: string | null; ai_assisted?: boolean } | null
  locked: boolean
  hasFinal: boolean
  onConflict: () => void
}) {
  const saveDraft = useSaveDraft(submissionId)
  const submit = useSubmitEvaluation(submissionId)
  const [values, setValues] = useState<Record<string, number>>(() => ({ ...(initial?.criteria ?? {}) }))
  const [comment, setComment] = useState(initial?.comment ?? '')
  const complete = rubric.every((c) => values[c.name] !== undefined)
  const total = rubric.reduce((s, c) => s + (values[c.name] ?? 0), 0)
  const score = hasFinal
  return (
        <section className="grid content-start gap-4 rounded-lg border bg-card p-5">
          <h2 className="font-semibold">Rubric</h2>
          {initial?.ai_assisted && <p className="rounded-md bg-primary-soft px-3 py-2 text-[12px]">These marks came from the AI checker. Read them, change anything you disagree with, then {hasFinal ? 'update' : 'submit'}.</p>}
          {aiMode !== 'off' && !locked && (
            <div className="grid gap-2 rounded-md border border-dashed p-3">
              <Button variant="secondary" className="self-start" disabled={ai.isPending} onClick={() => ai.mutate()}>
                <Bot /> {ai.isPending ? 'Checking…' : 'Check with AI'}
              </Button>
              <p className="text-[12px] text-muted-foreground">
                {aiMode === 'auto' ? 'Marks the entry and submits it, labelled AI-assisted.' : 'Fills the marks below as a draft for you to review.'} Reads the written text and attached slides, documents and text files. It can’t open links, images or video.
              </p>
              {ai.data?.verification && <p className="text-[12px]"><span className="font-medium">Verification:</span> {ai.data.verification}</p>}
              {ai.data?.files && ai.data.files.length > 0 && (
                <p className="text-[12px] text-muted-foreground">
                  Files read: {ai.data.files.filter((f) => f.read).map((f) => f.name).join(', ') || 'none'}
                  {ai.data.files.some((f) => !f.read) && `. Could not read: ${ai.data.files.filter((f) => !f.read).map((f) => f.name).join(', ')}`}
                </p>
              )}
              {ai.data && (
                <ul className="grid gap-1 text-[12px]">
                  {Object.entries(ai.data.reasons).map(([k, v]) => v && (
                    <li key={k}><span className="font-medium">{k}:</span> {v}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {rubric.map((c) => (
            <div key={c.name} className="flex items-center justify-between gap-3">
              <Label htmlFor={`c-${c.name}`}>{c.name}</Label>
              <div className="flex items-center gap-1">
                <Input
                  id={`c-${c.name}`}
                  type="number"
                  min={0}
                  max={c.max}
                  disabled={locked}
                  className="w-20"
                  value={values[c.name] ?? ''}
                  onChange={(e) => setValues({ ...values, [c.name]: Math.max(0, Math.min(c.max, Number(e.target.value) || 0)) })}
                />
                <span className="text-xs text-muted-foreground">/ {c.max}</span>
              </div>
            </div>
          ))}
          <div className="grid gap-1.5">
            <Label htmlFor="fb">Feedback for the team (shown anonymously once results are published)</Label>
            <Textarea id="fb" rows={4} disabled={locked} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} />
          </div>
          <p className="text-sm font-semibold">
            Total {total} / {rubricMax(rubric)}
          </p>
          {!locked && (
            <div className="flex flex-wrap gap-2">
              {!score && (
                <Button variant="secondary" disabled={saveDraft.isPending} onClick={() => saveDraft.mutate({ criteria: values, comment })}>
                  Save draft
                </Button>
              )}
              <ConfirmButton
                className="bg-primary text-primary-foreground hover:bg-primary-hover"
                disabled={!complete || submit.isPending}
                title={score ? 'Update your evaluation?' : 'Submit final evaluation?'}
                description="Organizers see this score. Scores can be updated until results are published."
                confirmLabel={score ? 'Update' : 'Submit'}
                onConfirm={() => submit.mutate({ criteria: values, comment })}
              >
                {score ? 'Update evaluation' : 'Submit evaluation'}
              </ConfirmButton>
              {!score && (
                <Button variant="ghost" onClick={onConflict}>
                  Declare conflict
                </Button>
              )}
            </div>
          )}
          {!locked && !complete && <p className="text-[12px] text-muted-foreground">Score every criterion to submit.</p>}
        </section>
  )
}

function SimilarNote({ eventId, submissionId, labelOf }: { eventId: string; submissionId: string; labelOf: (id: string) => string }) {
  const sim = useEventSimilarity(eventId)
  if (!sim.data?.pairs.some((p) => p.a === submissionId || p.b === submissionId)) return null
  return (
    <details className="rounded-lg border border-warning bg-warning-soft p-3 text-[13px]" open>
      <summary className="cursor-pointer font-medium text-warning">This entry is similar to another entry</summary>
      <div className="mt-2">
        <SimilarityPanel eventId={eventId} only={submissionId} labelOf={(id) => labelOf(id)} />
      </div>
    </details>
  )
}
