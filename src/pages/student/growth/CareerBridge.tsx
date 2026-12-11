import { Briefcase } from 'lucide-react'
import { useAuth } from '@/auth/useAuth'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useApply, useMyApplications, useOpportunities, useWithdraw } from '@/features/careers/api'
import { fitScore } from '@/features/skills/passport'
import { useSkillPassport } from '@/features/skills/api'
import { avatarColor, initials } from '@/lib/avatar'
import type { ApplicationStatus } from '@/lib/database.types'

const STATUS: Record<ApplicationStatus, string> = {
  applied: 'Applied',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  offered: 'Offer',
  not_selected: 'Not selected',
  withdrawn: 'Withdrawn',
}

/** Roles posted by organizers, with fit computed from my skills (atlas STU-52W). */
export function CareerBridge() {
  const { profile } = useAuth()
  const roles = useOpportunities()
  const apps = useMyApplications()
  const passport = useSkillPassport()
  const apply = useApply()
  const withdraw = useWithdraw()
  const mine = (passport.data?.skills ?? []).map((s) => s.skill)
  const checklist = [profile?.headline, profile?.bio, profile?.skills?.length, profile?.avatar_url]
  const strength = Math.round((checklist.filter(Boolean).length / checklist.length) * 100)

  return (
    <div className="grid gap-6">
      <PageHeader overline="Growth" title="Career Bridge" description="Internships and roles posted by organizers and sponsors." />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="overflow-hidden rounded-lg border bg-card">
          {roles.isPending ? (
            <Skeleton className="h-48 w-full" />
          ) : !roles.data?.length ? (
            <div className="p-6">
              <EmptyState icon={Briefcase} title="No open roles yet" body="Organizers can post internships and roles here for participants." />
            </div>
          ) : (
            roles.data.map((o) => {
              const fit = fitScore(o.skills, mine)
              const application = apps.data?.find((a) => a.opportunity_id === o.id && a.status !== 'withdrawn')
              return (
                <div key={o.id} className="flex items-center gap-4 border-b p-4 last:border-b-0">
                  <span style={{ background: avatarColor(o.company) }} className="flex size-11 shrink-0 items-center justify-center rounded-lg text-sm font-semibold text-white">
                    {initials(o.company)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{o.title}</p>
                    <p className="text-[13px] text-muted-foreground">{[o.company, o.location].filter(Boolean).join(' · ')}</p>
                    <p className="text-[13px] text-muted-foreground">{[o.duration, o.compensation].filter(Boolean).join(' · ')}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {fit !== null && <span className="text-[13px] font-semibold text-primary-text">{fit}% fit</span>}
                    {application ? (
                      <Button variant="secondary" size="sm" onClick={() => withdraw.mutate(application.id)}>
                        {STATUS[application.status]} · Withdraw
                      </Button>
                    ) : (
                      <Button variant="secondary" size="sm" disabled={apply.isPending} onClick={() => apply.mutate(o.id)}>
                        Apply with portfolio
                      </Button>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </section>
        <aside className="grid content-start gap-5">
          <section className="rounded-lg border bg-card p-4">
            <h2 className="font-semibold">Your applications</h2>
            {!apps.data?.length ? (
              <p className="mt-2 text-[13px] text-muted-foreground">Nothing yet.</p>
            ) : (
              <ul className="mt-3 grid gap-2 text-[13px]">
                {apps.data.map((a) => (
                  <li key={a.id} className="flex justify-between gap-2">
                    <span>{roles.data?.find((o) => o.id === a.opportunity_id)?.company ?? 'Role'}</span>
                    <span className="text-muted-foreground">{STATUS[a.status]}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="rounded-lg border bg-card p-4">
            <h2 className="font-semibold">Profile strength</h2>
            <div className="mt-3 h-2 rounded-full bg-sunken">
              <div className="h-2 rounded-full bg-success" style={{ width: `${strength}%` }} />
            </div>
            <p className="mt-2 text-[13px] text-muted-foreground">Headline, bio, skills and a photo make up the score.</p>
          </section>
        </aside>
      </div>
    </div>
  )
}
