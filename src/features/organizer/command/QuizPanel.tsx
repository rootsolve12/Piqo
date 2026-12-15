import { FileUp, Plus, Send, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ConfirmButton } from '@/components/ConfirmButton'
import { EmptyState } from '@/components/EmptyState'
import { ResponsiveTable } from '@/components/ResponsiveTable'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input, Label, Textarea, NumberInput } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import type { Round } from '@/lib/database.types'
import { useEventRegistrations, useSetOutcomes } from '../api'
import { QuizImport } from './QuizImport'
import { type QuestionDraft, useDeleteQuestion, useQuizAttempts, useQuizQuestions, useSaveQuestion, useSetQuizSettings } from '../quiz'

const BLANK: QuestionDraft = { prompt: '', options: ['', ''], correct_index: 0, marks: 1 }

function QuestionDialog({ roundId, initial, position, onClose }: { roundId: string; initial: QuestionDraft; position: number; onClose: () => void }) {
  const [d, setD] = useState(initial)
  const save = useSaveQuestion(roundId)
  const valid = d.prompt.trim() && d.options.every((o) => o.trim()) && d.options.length >= 2
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={d.id ? 'Edit question' : 'New question'} className="max-w-xl">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate({ draft: d, position }, { onSuccess: onClose })
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="qp">Question</Label>
            <Textarea id="qp" value={d.prompt} onChange={(e) => setD({ ...d, prompt: e.target.value })} required maxLength={2000} />
          </div>
          <div className="grid gap-2">
            <Label>Options (select the correct one)</Label>
            {d.options.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="radio" name="correct" aria-label={`Option ${i + 1} is correct`} checked={d.correct_index === i} onChange={() => setD({ ...d, correct_index: i })} />
                <Input value={o} onChange={(e) => setD({ ...d, options: d.options.map((x, j) => (j === i ? e.target.value : x)) })} placeholder={`Option ${i + 1}`} />
                {d.options.length > 2 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label="Remove option"
                    onClick={() =>
                      setD({ ...d, options: d.options.filter((_, j) => j !== i), correct_index: d.correct_index === i ? 0 : d.correct_index > i ? d.correct_index - 1 : d.correct_index })
                    }
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
            ))}
            {d.options.length < 8 && (
              <Button type="button" variant="secondary" size="sm" className="self-start" onClick={() => setD({ ...d, options: [...d.options, ''] })}>
                <Plus /> Add option
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="qm">Marks</Label>
            <NumberInput id="qm" min={1} max={100} className="w-24" value={d.marks} onChange={(e) => setD({ ...d, marks: Math.max(1, Math.min(100, Number(e.target.value) || 1)) })} />
          </div>
          <Button type="submit" disabled={!valid || save.isPending}>
            Save question
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Quiz round: build the questions, set the time limit, then see scores and advance entrants. */
export function QuizPanel({ round }: { round: Round }) {
  const questions = useQuizQuestions(round.id)
  const attempts = useQuizAttempts(round.id)
  const regs = useEventRegistrations(round.event_id)
  const del = useDeleteQuestion(round.id)
  const setMinutes = useSetQuizSettings(round.id, round.event_id)
  const setOutcomes = useSetOutcomes(round.id)
  const [minutes, setMins] = useState(round.quiz_minutes?.toString() ?? '')
  const [pick, setPick] = useState(round.quiz_pick?.toString() ?? '')
  const [maxExits, setMaxExits] = useState(String(round.quiz_max_exits))
  const [importing, setImporting] = useState(false)
  const [editing, setEditing] = useState<{ draft: QuestionDraft; position: number } | null>(null)
  const [advance, setAdvance] = useState(round.cutoff?.toString() ?? '')

  const list = questions.data ?? []
  const names = new Map((regs.data ?? []).map((r) => [r.id, r.teamName ?? r.name]))
  const done = (attempts.data ?? []).filter((a) => a.submitted_at).sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
  const n = Math.max(0, Number(advance) || 0)

  return (
    <div className="grid gap-6">
      <QuizImport roundId={round.id} nextPosition={(list.at(-1)?.position ?? 0) + 1} open={importing} onOpenChange={setImporting} />
      <section className="grid gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h3 className="font-semibold">Questions · {list.length} · {list.reduce((s, q) => s + q.marks, 0)} marks</h3>
          <div className="flex items-end gap-2">
            <div className="grid gap-1">
              <Label htmlFor="pick">Questions per student</Label>
              <NumberInput id="pick" min={1} max={200} className="w-28" value={pick} onChange={(e) => setPick(e.target.value)} placeholder="All" />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="exits">Allowed exits</Label>
              <NumberInput id="exits" min={0} max={10} className="w-24" value={maxExits} onChange={(e) => setMaxExits(e.target.value)} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="mins">Time limit (minutes)</Label>
              <NumberInput id="mins" min={1} max={600} className="w-28" value={minutes} onChange={(e) => setMins(e.target.value)} placeholder="Round window" />
            </div>
            <Button variant="secondary" disabled={setMinutes.isPending} onClick={() => setMinutes.mutate({ minutes: minutes ? Number(minutes) : null, pick: pick ? Number(pick) : null, maxExits: Math.min(10, Number(maxExits) || 0) })}>
              Save
            </Button>
            <Button variant="secondary" onClick={() => setImporting(true)}>
              <FileUp /> Import
            </Button>
            <Button onClick={() => setEditing({ draft: BLANK, position: (list.at(-1)?.position ?? 0) + 1 })}>
              <Plus /> Add question
            </Button>
          </div>
        </div>
        <p className="text-[13px] text-muted-foreground">
          {Number(maxExits) === 0
            ? 'Students who leave full screen, or close and reopen the quiz, are ended at once and cannot return.'
            : `Students may leave full screen ${Number(maxExits)} ${Number(maxExits) === 1 ? 'time' : 'times'}; the next exit ends their quiz for good.`}
        </p>
        {Number(pick) > 0 && (
          <p className="text-[13px] text-muted-foreground">
            {Number(pick) > list.length
              ? `Add at least ${Number(pick) - list.length} more question${Number(pick) - list.length === 1 ? '' : 's'}: students get ${list.length} until the pool reaches ${pick}.`
              : `Each student gets ${pick} of these ${list.length} questions, drawn at random with the answer choices shuffled. Keep marks equal so every paper is worth the same.`}
          </p>
        )}
        {questions.isPending ? (
          <Skeleton className="h-24 w-full" />
        ) : list.length === 0 ? (
          <EmptyState icon={Plus} title="No questions yet" body="Participants can’t start the quiz until it has at least one question." />
        ) : (
          <ol className="grid gap-2">
            {list.map((q, i) => (
              <li key={q.id} className="flex items-start gap-3 rounded-lg border bg-card p-3 text-[13px]">
                <span className="font-semibold">{i + 1}.</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium whitespace-pre-wrap">{q.prompt}</p>
                  <p className="text-muted-foreground">
                    {q.options.length} options · correct: {String.fromCharCode(65 + q.correct_index)} · {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
                  </p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => setEditing({ draft: { id: q.id, prompt: q.prompt, options: q.options, correct_index: q.correct_index, marks: q.marks }, position: q.position })}>
                  Edit
                </Button>
                <ConfirmButton title="Delete question?" description="Existing attempts keep their saved answers but the question no longer counts." confirmLabel="Delete" onConfirm={() => del.mutate(q.id)}>
                  <Trash2 />
                </ConfirmButton>
              </li>
            ))}
          </ol>
        )}
      </section>
      <section className="grid gap-3">
        <h3 className="font-semibold">Scores · {done.length} submitted</h3>
        <ResponsiveTable
          caption="Quiz scores"
          rows={done}
          rowKey={(a) => a.id}
          empty="No one has submitted yet."
          columns={[
            { key: 'who', header: 'Entrant', cell: (a) => names.get(a.registration_id) ?? 'Participant' },
            { key: 'score', header: 'Score', cell: (a) => `${a.score ?? 0} / ${a.max_score ?? 0}` },
            { key: 'exits', header: 'Left full screen', cell: (a) => `${a.exits}${a.ended_reason ? (a.ended_reason === 'reopened' ? ' · ended (reopened)' : ' · ended') : ''}` },
          ]}
        />
        {done.length > 0 && (
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Label htmlFor="adv">Advance the top</Label>
            <NumberInput id="adv" min={0} className="w-20" value={advance} onChange={(e) => setAdvance(e.target.value)} />
            <ConfirmButton
              className="bg-primary text-primary-foreground hover:bg-primary-hover"
              disabled={setOutcomes.isPending || n === 0}
              title="Publish quiz results?"
              description={`The top ${Math.min(n, done.length)} advance and the rest are marked out. Everyone is notified.`}
              confirmLabel="Publish results"
              onConfirm={() =>
                setOutcomes.mutate({
                  advanced: done.slice(0, n).map((a) => a.registration_id),
                  eliminated: done.slice(n).map((a) => a.registration_id),
                })
              }
            >
              <Send /> Publish results
            </ConfirmButton>
          </div>
        )}
      </section>
      {editing && <QuestionDialog roundId={round.id} initial={editing.draft} position={editing.position} onClose={() => setEditing(null)} />}
    </div>
  )
}
