import { CheckCircle2, Circle, ExternalLink, Pencil, Settings, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { Link } from 'react-router'
import { useAuth } from '@/auth/useAuth'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useDepartments, usePublicPortfolio } from '@/features/profile/api'
import { PortfolioView } from '@/features/profile/PortfolioView'
import { yearLabel } from '@/features/profile/years'

/** The signed-in member's own profile: how others see them, plus what to fill in next. */
export function MyProfile() {
  const { session, profile } = useAuth()
  const me = session?.user.id
  const portfolio = usePublicPortfolio(me)
  const departments = useDepartments(profile?.college_id)

  if (portfolio.isPending || !me || !profile) return <Skeleton className="h-96 w-full" />
  const p = portfolio.data
  if (!p) return <EmptyState icon={UserRound} title="We couldn’t load your profile" />

  const department = departments.data?.find((d) => d.id === profile.department_id)?.name
  const checklist = [
    { label: 'Add a profile photo', done: Boolean(profile.avatar_url), to: '/settings/account' },
    { label: 'Write a headline', done: Boolean(profile.headline?.trim()), to: '/settings/account' },
    { label: 'Tell people about yourself', done: Boolean(profile.bio?.trim()), to: '/settings/account' },
    { label: 'List your skills', done: profile.skills.length > 0, to: '/settings/account' },
    { label: 'Pick your department', done: Boolean(profile.department_id), to: '/settings/account' },
    { label: 'Add your year of study', done: Boolean(profile.year_of_study), to: '/settings/account' },
  ]
  const doneCount = checklist.filter((c) => c.done).length
  const link = `${window.location.origin}/p/${me}`

  return (
    <>
      <PageHeader
        overline="You"
        title="My profile"
        description={[yearLabel(profile.year_of_study), department].filter(Boolean).join(' · ') || 'This is how other members see you.'}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                void navigator.clipboard?.writeText(link)
                toast.success('Profile link copied')
              }}
            >
              <ExternalLink /> Copy link
            </Button>
            <Button asChild variant="secondary">
              <Link to="/settings/account">
                <Settings /> Account settings
              </Link>
            </Button>
            <Button asChild>
              <Link to="/portfolio/edit">
                <Pencil /> Edit profile
              </Link>
            </Button>
          </>
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <PortfolioView data={p} />
        <Card>
          <CardHeader>
            <CardTitle>
              Profile strength · {doneCount}/{checklist.length}
            </CardTitle>
          </CardHeader>
          <div className="px-5 pb-5">
            <div className="mb-3 h-2 overflow-hidden rounded-full bg-sunken" aria-hidden>
              <div className="h-full rounded-full bg-primary" style={{ width: `${(doneCount / checklist.length) * 100}%` }} />
            </div>
            <ul className="grid gap-2 text-sm">
              {checklist.map((c) => (
                <li key={c.label}>
                  {c.done ? (
                    <span className="flex items-center gap-2 text-text-2">
                      <CheckCircle2 className="size-4 text-success" aria-hidden /> {c.label}
                    </span>
                  ) : (
                    <Link to={c.to} className="flex items-center gap-2 font-medium hover:text-primary-text">
                      <Circle className="size-4 text-text-3" aria-hidden /> {c.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
    </>
  )
}
