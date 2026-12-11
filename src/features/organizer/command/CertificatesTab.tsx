import { Award } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Label } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import type { CertificateKind, OrinEvent } from '@/lib/database.types'
import { useCertificatesForEvent, useEventRegistrations, useIssueCertificates } from '../api'

export function CertificatesTab({ event }: { event: OrinEvent }) {
  const regs = useEventRegistrations(event.id)
  const certs = useCertificatesForEvent(event.id)
  const issue = useIssueCertificates(event.id)
  const [title, setTitle] = useState(`Certificate of participation · ${event.title}`)
  const [winners, setWinners] = useState<Set<string>>(new Set())
  const [winnerTitle, setWinnerTitle] = useState('Winner')

  const approved = useMemo(() => regs.data?.filter((r) => r.status === 'approved') ?? [], [regs.data])
  const issued = (userId: string, kind: CertificateKind) =>
    Boolean(certs.data?.some((c) => c.user_id === userId && c.kind === kind))
  const pendingParticipation = approved.filter((r) => !issued(r.user_id, 'participation'))
  const done = event.status === 'completed' || event.status === 'archived'

  if (!regs.data || !certs.data) return <Skeleton className="h-48 w-full" />
  if (approved.length === 0) return <EmptyState icon={Award} title="Certificates can be issued once participants are approved." />

  return (
    <div className="flex flex-col gap-6">
      {!done && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Most events issue certificates after they’re marked completed. You can still issue them now.
        </p>
      )}
      <Card className="flex flex-col gap-4 p-5">
        <h3 className="font-semibold">Participation</h3>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ptitle">Certificate title</Label>
          <Input id="ptitle" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {pendingParticipation.length} of {approved.length} approved participants don’t have one yet.
          </p>
          <Button
            disabled={!pendingParticipation.length || issue.isPending || !title.trim()}
            onClick={() => issue.mutate(pendingParticipation.map((r) => ({ userId: r.user_id, kind: 'participation', title: title.trim() })))}
          >
            Issue {pendingParticipation.length} certificates
          </Button>
        </div>
      </Card>
      <Card className="flex flex-col gap-4 p-5">
        <h3 className="font-semibold">Winners</h3>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="wtitle">Award title</Label>
          <Input id="wtitle" placeholder="e.g. First place" value={winnerTitle} onChange={(e) => setWinnerTitle(e.target.value)} />
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {approved.map((r) => (
            <li key={r.id}>
              <label className="flex items-center gap-2 rounded-lg border border-border p-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--primary)]"
                  checked={winners.has(r.user_id)}
                  disabled={issued(r.user_id, 'winner')}
                  onChange={() => {
                    const next = new Set(winners)
                    if (next.has(r.user_id)) next.delete(r.user_id)
                    else next.add(r.user_id)
                    setWinners(next)
                  }}
                />
                {r.name}
                {r.teamName && <span className="text-muted-foreground">· {r.teamName}</span>}
                {issued(r.user_id, 'winner') && <span className="ml-auto text-xs text-green-700">Issued</span>}
              </label>
            </li>
          ))}
        </ul>
        <Button
          className="self-end"
          disabled={!winners.size || issue.isPending || !winnerTitle.trim()}
          onClick={() =>
            issue.mutate([...winners].map((userId) => ({ userId, kind: 'winner', title: winnerTitle.trim() })), {
              onSuccess: () => setWinners(new Set()),
            })
          }
        >
          Issue to {winners.size} {winners.size === 1 ? 'winner' : 'winners'}
        </Button>
      </Card>
    </div>
  )
}
