import { Briefcase, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input, Select, Textarea } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { type OpportunityDraft, useMyOpportunities, usePostOpportunity, useSetApplicationStatus, useSetOpen } from '@/features/organizer/opportunities'
import type { ApplicationStatus, OpportunityKind } from '@/lib/database.types'

const BLANK: OpportunityDraft = { title: '', company: '', location: '', kind: 'internship', duration: '', compensation: '', description: '', skills: '' }
const STATUSES: ApplicationStatus[] = ['applied', 'shortlisted', 'interview', 'offered', 'not_selected']
const LABEL: Record<ApplicationStatus, string> = { applied: 'Applied', shortlisted: 'Shortlisted', interview: 'Interview', offered: 'Offer', not_selected: 'Not selected', withdrawn: 'Withdrawn' }

/** Post roles for participants and manage who applied (atlas ORG-44W Sponsor Studio). */
export function SponsorStudio() {
  const roles = useMyOpportunities()
  const post = usePostOpportunity()
  const setOpen = useSetOpen()
  const setStatus = useSetApplicationStatus()
  const [draft, setDraft] = useState<OpportunityDraft | null>(null)

  function submit(e: FormEvent) {
    e.preventDefault()
    post.mutate(draft!, { onSuccess: () => setDraft(null) })
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        overline="Organize"
        title="Sponsor Studio"
        description="Post internships and roles. Participants see a fit score based on their verified skills."
        actions={
          <Button onClick={() => setDraft(BLANK)}>
            <Plus className="size-4" /> Post a role
          </Button>
        }
      />
      {roles.isPending ? (
        <Skeleton className="h-48 w-full" />
      ) : !roles.data?.length ? (
        <EmptyState icon={Briefcase} title="No roles posted" body="Roles you post appear in participants’ Career Bridge." />
      ) : (
        roles.data.map((r) => (
          <section key={r.id} className="rounded-lg border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
              <div>
                <p className="font-semibold">{r.title}</p>
                <p className="text-[13px] text-muted-foreground">
                  {[r.company, r.location, r.duration, r.compensation].filter(Boolean).join(' · ')}
                  {r.skills.length > 0 && ` · Needs ${r.skills.join(', ')}`}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setOpen.mutate({ id: r.id, open: !r.is_open })}>
                {r.is_open ? 'Close role' : 'Reopen role'}
              </Button>
            </div>
            {r.applicants.length === 0 ? (
              <p className="p-4 text-[13px] text-muted-foreground">No applicants yet.</p>
            ) : (
              r.applicants.map((a) => (
                <div key={a.id} className="flex flex-wrap items-center gap-3 border-b px-4 py-3 text-[13px] last:border-b-0">
                  <div className="min-w-0 flex-1">
                    <Link to={`/p/${a.user_id}`} className="font-medium text-primary-text hover:underline">
                      {a.person?.full_name || 'Applicant'}
                    </Link>
                    <p className="text-muted-foreground">{a.person?.headline ?? ''}</p>
                  </div>
                  <Select aria-label={`Status for ${a.person?.full_name ?? 'applicant'}`} className="w-auto" value={a.status} onChange={(e) => setStatus.mutate({ id: a.id, status: e.target.value as ApplicationStatus })}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {LABEL[s]}
                      </option>
                    ))}
                  </Select>
                </div>
              ))
            )}
          </section>
        ))
      )}
      <Dialog open={draft !== null} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent title="Post a role" className="max-w-xl">
          {draft && (
            <form onSubmit={submit} className="grid gap-3">
              <Input placeholder="Role title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} required minLength={3} maxLength={160} />
              <Input placeholder="Company or lab" value={draft.company} onChange={(e) => setDraft({ ...draft, company: e.target.value })} required minLength={2} maxLength={120} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Select aria-label="Type" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as OpportunityKind })}>
                  {(['internship', 'job', 'research', 'fellowship'] as const).map((k) => (
                    <option key={k} value={k}>
                      {k[0].toUpperCase() + k.slice(1)}
                    </option>
                  ))}
                </Select>
                <Input placeholder="Location" value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} maxLength={120} />
                <Input placeholder="Duration, e.g. 6 months" value={draft.duration} onChange={(e) => setDraft({ ...draft, duration: e.target.value })} maxLength={60} />
                <Input placeholder="Compensation" value={draft.compensation} onChange={(e) => setDraft({ ...draft, compensation: e.target.value })} maxLength={80} />
              </div>
              <Input placeholder="Required skills, comma-separated" value={draft.skills} onChange={(e) => setDraft({ ...draft, skills: e.target.value })} />
              <Textarea placeholder="Description" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} maxLength={4000} />
              <Button type="submit" disabled={post.isPending}>
                Post role
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
