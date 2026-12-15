import { Play, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input, Label, NumberInput, Textarea } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { LANGUAGES, runCodeOnServer, useCodingProblems, useCodingSubmissions, useDeleteProblem, useSaveCodingSettings, useSaveProblem, type ProblemDraft } from '@/features/coding/api'
import type { Round } from '@/lib/database.types'
import { useEventRegistrations } from '../api'
import { PublishResults } from './PublishResults'

const BLANK: ProblemDraft = { title: '', statement: '', marks: 10, time_limit_ms: 2000, tests: [{ input: '', expected: '', is_sample: true, weight: 1 }] }

function ProblemForm({ draft, onSave, onClose, pending }: { draft: ProblemDraft; onSave: (d: ProblemDraft) => void; onClose: () => void; pending: boolean }) {
  const [d, setD] = useState(draft)
  const valid = d.title.trim() && d.statement.trim() && d.tests.length > 0 && d.tests.every((t) => t.expected.trim())
  const setTest = (i: number, patch: Partial<ProblemDraft['tests'][number]>) => setD({ ...d, tests: d.tests.map((t, j) => (j === i ? { ...t, ...patch } : t)) })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={d.id ? 'Edit problem' : 'New problem'} description="Students read from standard input and print to standard output. Only tests marked sample are shown to them.">
        <form className="grid max-h-[70vh] gap-3 overflow-y-auto" onSubmit={(e) => { e.preventDefault(); onSave(d) }}>
          <Input aria-label="Title" placeholder="Title" value={d.title} maxLength={200} onChange={(e) => setD({ ...d, title: e.target.value })} required />
          <Textarea aria-label="Problem statement" rows={5} placeholder="Problem statement, input format, output format, limits" value={d.statement} maxLength={8000} onChange={(e) => setD({ ...d, statement: e.target.value })} required />
          <div className="flex gap-3">
            <div className="grid gap-1"><Label htmlFor="pm">Marks</Label><NumberInput id="pm" className="w-24" value={d.marks} onChange={(e) => setD({ ...d, marks: Math.min(1000, Math.max(1, Number(e.target.value) || 1)) })} /></div>
            <div className="grid gap-1"><Label htmlFor="pt">Time limit (ms)</Label><NumberInput id="pt" className="w-28" value={d.time_limit_ms} onChange={(e) => setD({ ...d, time_limit_ms: Math.min(10000, Math.max(100, Number(e.target.value) || 2000)) })} /></div>
          </div>
          <p className="text-sm font-semibold">Test cases</p>
          {d.tests.map((t, i) => (
            <div key={i} className="grid gap-2 rounded-lg border p-3">
              <Textarea aria-label={`Test ${i + 1} input`} rows={2} placeholder="Input" value={t.input} onChange={(e) => setTest(i, { input: e.target.value })} />
              <Textarea aria-label={`Test ${i + 1} expected output`} rows={2} placeholder="Expected output" value={t.expected} onChange={(e) => setTest(i, { expected: e.target.value })} required />
              <div className="flex flex-wrap items-center gap-3 text-[13px]">
                <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={t.is_sample} onChange={(e) => setTest(i, { is_sample: e.target.checked })} /> Show to students as a sample</label>
                <label className="inline-flex items-center gap-1.5">Weight <NumberInput aria-label="Weight" className="w-16" value={t.weight} onChange={(e) => setTest(i, { weight: Math.min(100, Math.max(1, Number(e.target.value) || 1)) })} /></label>
                <Button type="button" variant="ghost" size="sm" aria-label="Remove test" disabled={d.tests.length === 1} onClick={() => setD({ ...d, tests: d.tests.filter((_, j) => j !== i) })}><Trash2 /></Button>
              </div>
            </div>
          ))}
          <Button type="button" variant="secondary" className="self-start" onClick={() => setD({ ...d, tests: [...d.tests, { input: '', expected: '', is_sample: false, weight: 1 }] })}><Plus /> Add test</Button>
          <Button type="submit" disabled={!valid || pending}>Save problem</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Coding round: write problems and hidden tests, set time and languages, then mark submissions on the connected runner. */
export function CodingPanel({ round, earlierRounds = [] }: { round: Round; earlierRounds?: string[] }) {
  const problems = useCodingProblems(round.id)
  const submissions = useCodingSubmissions(round.id)
  const regs = useEventRegistrations(round.event_id)
  const save = useSaveProblem(round.id)
  const del = useDeleteProblem(round.id)
  const settings = useSaveCodingSettings(round.id, round.event_id)
  const qc = useQueryClient()
  const [editing, setEditing] = useState<{ draft: ProblemDraft; position: number } | null>(null)
  const [minutes, setMinutes] = useState(round.quiz_minutes?.toString() ?? '')
  const [exits, setExits] = useState(String(round.quiz_max_exits))
  const [langs, setLangs] = useState<string[]>(round.coding_languages)
  const [running, setRunning] = useState<{ done: number; total: number } | null>(null)
  const list = problems.data ?? []
  const names = new Map((regs.data ?? []).map((r) => [r.id, r.teamName ?? r.name]))
  const regOf = new Map((submissions.data?.attempts ?? []).map((a) => [a.id, a.registration_id]))
  const subs = submissions.data?.subs ?? []
  const titleOf = new Map(list.map((p) => [p.id, p.title]))
  const totals = new Map<string, number>()
  for (const s of subs) {
    const reg = regOf.get(s.attempt_id)
    if (reg && s.score !== null) totals.set(reg, (totals.get(reg) ?? 0) + Number(s.score))
  }
  const ranked = [...totals.entries()]
    .map(([id, score]) => ({ id, name: names.get(id) ?? 'Participant', score }))
    .sort((a, b) => b.score - a.score)

  async function runAll(only: string[]) {
    setRunning({ done: 0, total: only.length })
    let failed = ''
    for (const [i, id] of only.entries()) {
      try {
        await runCodeOnServer(id)
      } catch (e) {
        failed = (e as Error).message
        break
      }
      setRunning({ done: i + 1, total: only.length })
    }
    setRunning(null)
    if (failed) toast.error(failed)
    else toast.success('Marking finished')
    void qc.invalidateQueries({ queryKey: ['organizer', 'coding-submissions', round.id] })
  }

  return (
    <div className="grid gap-6">
      <section className="grid gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h3 className="font-semibold">Problems · {list.length} · {list.reduce((s, p) => s + p.marks, 0)} marks</h3>
          <div className="flex flex-wrap items-end gap-2">
            <div className="grid gap-1"><Label htmlFor="cm">Time limit (minutes)</Label><NumberInput id="cm" className="w-28" value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="Round window" /></div>
            <div className="grid gap-1"><Label htmlFor="ce">Allowed exits</Label><NumberInput id="ce" className="w-24" value={exits} onChange={(e) => setExits(e.target.value)} /></div>
            <Button variant="secondary" disabled={settings.isPending || langs.length === 0} onClick={() => settings.mutate({ minutes: minutes ? Number(minutes) : null, maxExits: Math.min(10, Number(exits) || 0), languages: langs })}>Save</Button>
            <Button onClick={() => setEditing({ draft: BLANK, position: (list.at(-1)?.position ?? 0) + 1 })}><Plus /> Add problem</Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 text-[13px]" role="group" aria-label="Allowed languages">
          {Object.entries(LANGUAGES).map(([k, label]) => (
            <label key={k} className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={langs.includes(k)} onChange={(e) => setLangs(e.target.checked ? [...langs, k] : langs.filter((x) => x !== k))} /> {label}
            </label>
          ))}
        </div>
        {problems.isPending ? <Skeleton className="h-24 w-full" /> : list.length === 0 ? (
          <EmptyState icon={Plus} title="No problems yet" body="Participants can’t start the round until it has at least one problem." />
        ) : (
          list.map((p) => (
            <Card key={p.id} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-medium">{p.position}. {p.title} <span className="text-[12px] text-muted-foreground">· {p.marks} marks · {p.tests.length} tests ({p.tests.filter((t) => t.is_sample).length} shown)</span></p>
                <p className="truncate text-[13px] text-muted-foreground">{p.statement}</p>
              </div>
              <div className="flex gap-1">
                <Button variant="secondary" size="sm" onClick={() => setEditing({ position: p.position, draft: { id: p.id, title: p.title, statement: p.statement, marks: p.marks, time_limit_ms: p.time_limit_ms, tests: p.tests.map((t) => ({ input: t.input, expected: t.expected, is_sample: t.is_sample, weight: t.weight })) } })}>Edit</Button>
                <Button variant="ghost" size="sm" aria-label={`Delete ${p.title}`} onClick={() => window.confirm(`Delete “${p.title}” and its tests?`) && del.mutate(p.id)}><Trash2 /></Button>
              </div>
            </Card>
          ))
        )}
      </section>
      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold">Submissions · {subs.length}</h3>
          <Button disabled={!subs.length || running !== null} onClick={() => void runAll(subs.map((s) => s.id))}>
            <Play /> {running ? `Marking ${running.done} of ${running.total}…` : 'Run tests on all'}
          </Button>
        </div>
        <p className="text-[13px] text-muted-foreground">Marking runs each student’s code against every test on a code runner. If none is connected yet it will say so and nothing changes.</p>
        {subs.length === 0 ? <p className="text-[13px] text-muted-foreground">No code has been saved yet.</p> : (
          <div className="overflow-hidden rounded-lg border">
            {subs.map((s) => {
              const passed = s.results?.filter((r) => r.passed).length
              return (
                <div key={s.id} className="flex items-center gap-3 border-b px-4 py-2.5 text-[13px] last:border-b-0">
                  <span className="min-w-0 flex-1 truncate">{names.get(regOf.get(s.attempt_id) ?? '') ?? 'Participant'} · {titleOf.get(s.problem_id)} · {LANGUAGES[s.language as keyof typeof LANGUAGES] ?? s.language}</span>
                  <span className="tabular-nums text-muted-foreground">{s.results ? `${passed}/${s.results.length} tests · ${s.score} marks` : 'Not marked'}</span>
                  <Button variant="ghost" size="sm" disabled={running !== null} onClick={() => void runAll([s.id])}><Play /></Button>
                </div>
              )
            })}
          </div>
        )}
      </section>
      <PublishResults round={round} unit="marks" earlierRounds={earlierRounds} entries={ranked} />
      {editing && <ProblemForm draft={editing.draft} pending={save.isPending} onClose={() => setEditing(null)} onSave={(d) => save.mutate({ draft: d, position: editing.position }, { onSuccess: () => setEditing(null) })} />}
    </div>
  )
}
