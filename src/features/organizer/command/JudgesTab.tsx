import { Trash2, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Label } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { SimilarityPanel } from '@/features/evaluate/SimilarityPanel'
import { useEventRegistrations } from '../api'
import { AiSettings } from './AiSettings'
import { useEventJudges, useInviteJudge, useRemoveJudge } from '../judges'

const LABEL = { invited: 'Invited', accepted: 'Accepted', declined: 'Declined' } as const

/** Invite evaluators and watch their progress and declared conflicts (atlas ORG-33W and ORG-34W). */
export function JudgesTab({ eventId }: { eventId: string }) {
  const judges = useEventJudges(eventId)
  const invite = useInviteJudge(eventId)
  const remove = useRemoveJudge(eventId)
  const [email, setEmail] = useState('')
  const regs = useEventRegistrations(eventId)
  const names = new Map((regs.data ?? []).map((r) => [r.id, r.teamName ?? r.name]))
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5">
        <h3 className="mb-3 font-semibold">Evaluators</h3>
        {judges.data === undefined ? (
          <Skeleton className="h-24 w-full" />
        ) : judges.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">No evaluators yet. They see entries blind, score against your rubric and can declare conflicts.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {judges.data.map((j) => (
              <li key={j.user_id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0">
                  <span className="block font-medium">{j.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {LABEL[j.status]} · {j.evaluations} submitted · {j.conflicts} conflicts
                  </span>
                </span>
                <Button variant="ghost" size="sm" aria-label={`Remove ${j.name}`} onClick={() => remove.mutate(j.user_id)}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card className="p-5">
        <h3 className="mb-3 font-semibold">Invite an evaluator</h3>
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            invite.mutate(email, { onSuccess: () => setEmail('') })
          }}
        >
          <Label htmlFor="judge-email">Email of their Orin account</Label>
          <Input id="judge-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Button type="submit" disabled={invite.isPending} className="self-start">
            <UserPlus /> Send invitation
          </Button>
        </form>
      </Card>
      <Card className="p-5 lg:col-span-2">
        <h3 className="mb-3 font-semibold">Similarity check</h3>
        <SimilarityPanel eventId={eventId} labelOf={(_id, regId) => names.get(regId) ?? 'Participant'} />
      </Card>
      <div className="lg:col-span-2">
        <AiSettings eventId={eventId} />
      </div>
    </div>
  )
}
