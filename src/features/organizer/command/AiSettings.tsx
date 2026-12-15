import { Bot, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Label, NumberInput, Textarea } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useEvent, useRounds } from '@/features/events/api'
import { ROUND_TYPE_LABEL } from '@/features/events/rounds'
import type { AiGradingMode, Round, RubricCriterion } from '@/lib/database.types'
import { cn } from '@/lib/utils'
import { AI_MODE_LABEL, useSaveCriteria, useSetAiMode } from '../ai'
import { DEFAULT_RUBRIC, rubricMax } from '../rubric'

function RoundCriteria({ round }: { round: Round }) {
  const save = useSaveCriteria(round.id, round.event_id)
  const [rubric, setRubric] = useState<RubricCriterion[]>(() => (round.rubric.length ? round.rubric : DEFAULT_RUBRIC).map((c) => ({ ...c })))
  const [guidance, setGuidance] = useState(round.ai_guidance ?? '')
  const valid = rubric.length > 0 && rubric.every((c) => c.name.trim() && c.max >= 1)
  return (
    <div className="grid gap-3 rounded-lg border p-4">
      <p className="font-medium">
        {round.name} <span className="text-muted-foreground">· {ROUND_TYPE_LABEL[round.type]} · out of {rubricMax(rubric)}</span>
      </p>
      {rubric.map((c, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input aria-label="Criterion" value={c.name} maxLength={60} onChange={(e) => setRubric(rubric.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
          <NumberInput aria-label="Marks" className="w-20" value={c.max} onChange={(e) => setRubric(rubric.map((x, j) => (j === i ? { ...x, max: Math.min(100, Number(e.target.value) || 0) } : x)))} />
          <Button variant="ghost" size="sm" aria-label={`Remove ${c.name}`} disabled={rubric.length === 1} onClick={() => setRubric(rubric.filter((_, j) => j !== i))}>
            <Trash2 />
          </Button>
        </div>
      ))}
      <Button variant="secondary" size="sm" className="self-start" disabled={rubric.length >= 12} onClick={() => setRubric([...rubric, { name: '', max: 10 }])}>
        <Plus /> Add criterion
      </Button>
      <div className="grid gap-1.5">
        <Label htmlFor={`g-${round.id}`}>Marking instructions for the AI checker</Label>
        <Textarea id={`g-${round.id}`} rows={6} maxLength={6000} value={guidance} onChange={(e) => setGuidance(e.target.value)} placeholder="Describe in detail what you want checked and rewarded. For example: the deck must show the problem, the solution and a working prototype screenshot; reward original ideas; give no marks for claims the files do not back up." />
      </div>
      <Button className="self-start" disabled={!valid || save.isPending} onClick={() => save.mutate({ rubric: rubric.map((c) => ({ name: c.name.trim(), max: c.max })), guidance })}>
        Save criteria
      </Button>
    </div>
  )
}

/** The organizer's permission for AI checking, and the marking criteria it (and every evaluator) uses. */
export function AiSettings({ eventId }: { eventId: string }) {
  const event = useEvent(eventId)
  const rounds = useRounds(eventId)
  const setMode = useSetAiMode(eventId)
  if (event.isPending || rounds.isPending) return <Skeleton className="h-40 w-full" />
  const mode = event.data?.ai_grading ?? 'off'
  const scored = (rounds.data ?? []).filter((r) => r.type !== 'quiz')
  return (
    <Card className="grid gap-4 p-5">
      <div>
        <h3 className="flex items-center gap-2 font-semibold">
          <Bot className="size-4" /> AI-assisted checking
        </h3>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Your evaluators can ask a free AI model to mark entries. It reads the written text and attached slides, documents and text files, never names or colleges, and checks claims against them. It can’t open links, images or video. Quiz rounds are already marked automatically.
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="AI checking mode">
        {(Object.keys(AI_MODE_LABEL) as AiGradingMode[]).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            disabled={setMode.isPending}
            onClick={() => mode !== m && setMode.mutate(m)}
            className={cn('rounded-lg border p-3 text-left', mode === m ? 'border-primary bg-primary-soft' : 'hover:border-border-strong')}
          >
            <span className="block text-sm font-semibold">{AI_MODE_LABEL[m].title}</span>
            <span className="mt-1 block text-[12px] text-muted-foreground">{AI_MODE_LABEL[m].body}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-3">
        <h4 className="text-sm font-semibold">Marking criteria</h4>
        {scored.length === 0 ? <p className="text-[13px] text-muted-foreground">Add a submission, presentation or interview round to set its criteria.</p> : scored.map((r) => <RoundCriteria key={r.id} round={r} />)}
      </div>
    </Card>
  )
}
