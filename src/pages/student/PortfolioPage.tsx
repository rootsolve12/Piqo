import { ArrowDown, ArrowUp, ExternalLink, Pencil, Trophy } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/auth/useAuth'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { usePortfolioViews, usePublicPortfolio, useSavePortfolioSettings } from '@/features/profile/api'
import { VISIBILITY_LABEL, eventResult, move, viewStats } from '@/features/profile/portfolio'
import { bannerClass } from '@/lib/banner'
import { cn } from '@/lib/utils'
import { appUrl } from '@/lib/appUrl'

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-surface p-5">
      <div className="text-[13px] text-text-2">{label}</div>
      <div className="mt-2 text-[28px] leading-none font-semibold tracking-[-0.02em]">{value}</div>
      {sub && <div className="mt-2 text-xs text-text-2">{sub}</div>}
    </div>
  )
}

/** Portfolio overview (atlas STU-50W): reach, and which events to feature in what order. */
export function PortfolioPage() {
  const { session } = useAuth()
  const me = session?.user.id
  const portfolio = usePublicPortfolio(me)
  const views = usePortfolioViews()
  const save = useSavePortfolioSettings()
  const p = portfolio.data
  const [local, setFeatured] = useState<string[] | null>(null)

  if (portfolio.isPending || !me) return <Skeleton className="h-96 w-full" />
  if (!p) return <EmptyState icon={Trophy} title="We couldn’t load your portfolio" />

  const featured = local ?? p.settings.featured.filter((id) => p.events.some((e) => e.event_id === id))
  const v = viewStats(views.data ?? [])
  const update = (next: string[]) => {
    setFeatured(next)
    save.mutate({ featured: next })
  }
  const link = appUrl(`/p/${me}`)
  const ordered = [...featured.flatMap((id) => p.events.filter((e) => e.event_id === id)), ...p.events.filter((e) => !featured.includes(e.event_id))]

  return (
    <>
      <PageHeader
        overline="Growth"
        title="Portfolio"
        description={`${link.replace(/^https?:\/\//, '')} · ${VISIBILITY_LABEL[p.settings.visibility].label} · ${v.current} ${v.current === 1 ? 'view' : 'views'} this month`}
        actions={
          <>
            <Button asChild variant="secondary">
              <Link to={`/p/${me}`}>
                <ExternalLink /> View public page
              </Link>
            </Button>
            <Button asChild>
              <Link to="/portfolio/edit">
                <Pencil /> Edit portfolio
              </Link>
            </Button>
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Profile views"
          value={v.current}
          sub={v.change === null ? 'This month' : <span className={v.change >= 0 ? 'text-success' : 'text-danger'}>{`${v.change >= 0 ? '↗' : '↘'} ${Math.abs(v.change)}% vs last month`}</span>}
        />
        <Stat label="Events completed" value={p.stats.events} sub={`${p.stats.podiums} podium ${p.stats.podiums === 1 ? 'finish' : 'finishes'}`} />
        <Stat label="Certificates shown" value={p.settings.show_certificates ? `${p.stats.certificates} of ${p.stats.certificates}` : 'Hidden'} />
        <Stat label="Events featured" value={featured.length} />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Featured work</CardTitle>
          <span className="text-[13px] text-text-2">Featured events show first, in this order</span>
        </CardHeader>
        {p.events.length === 0 ? (
          <p className="px-5 pb-5 text-sm text-muted-foreground">
            Events you complete show up here. You can then choose which ones lead your portfolio.
          </p>
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {ordered.map((e) => {
              const on = featured.includes(e.event_id)
              return (
                <li key={e.event_id} className="flex items-center gap-4 px-5 py-3">
                  <div className={cn('size-11 shrink-0 rounded-xl', bannerClass(e.event_id))} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{e.title}</div>
                    <div className="text-[13px] text-text-2">
                      {e.college} · {eventResult(e)}
                    </div>
                  </div>
                  {on && (
                    <div className="flex">
                      <Button variant="ghost" size="icon" aria-label={`Move ${e.title} up`} onClick={() => update(move(featured, e.event_id, -1))}>
                        <ArrowUp />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Move ${e.title} down`} onClick={() => update(move(featured, e.event_id, 1))}>
                        <ArrowDown />
                      </Button>
                    </div>
                  )}
                  <Switch
                    aria-label={`Feature ${e.title}`}
                    checked={on}
                    disabled={!on && featured.length >= 12}
                    onCheckedChange={(c) => update(c ? [...featured, e.event_id] : featured.filter((id) => id !== e.event_id))}
                  />
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </>
  )
}
