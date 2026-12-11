import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader, StatsBar } from '@/components/PageHeader'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useAllColleges, useCollegeAdminRequestQueue, useEventFlags, usePlatformEvents, useRecentAudit } from '@/features/admin/api'
import { describeAction } from '@/features/admin/audit'
import { usePeople } from '@/features/college/api'
import { bucketEvents } from '@/features/college/queue'
import { relative } from '@/lib/dates'

export function AdminDashboard() {
  const colleges = useAllColleges()
  const events = usePlatformEvents()
  const requests = useCollegeAdminRequestQueue()
  const flags = useEventFlags()
  const audit = useRecentAudit()
  const people = usePeople(audit.data?.flatMap((r) => (r.actor_id ? [r.actor_id] : [])))

  const loading = !colleges.data || !events.data || !requests.data || !flags.data
  const buckets = bucketEvents(events.data ?? [])
  const pendingRequests = requests.data?.filter((r) => r.status === 'pending').length ?? 0
  const openFlags = flags.data?.filter((f) => f.status === 'open').length ?? 0

  const todo = [
    { count: pendingRequests, label: 'college admin requests waiting', to: '/admin/college-requests' },
    { count: openFlags, label: 'open event reports', to: '/admin/moderation' },
  ].filter((t) => t.count > 0)

  return (
    <>
      <PageHeader title="Platform dashboard" description="Every college, event and privileged action on Orin." />
      {loading ? (
        <Skeleton className="h-24 w-full" />
      ) : (
        <StatsBar
          stats={[
            { label: 'Active colleges', value: colleges.data!.filter((c) => c.status === 'active').length },
            { label: 'Live events', value: buckets.live.length },
            { label: 'Requests waiting', value: pendingRequests },
            { label: 'Open reports', value: openFlags },
          ]}
        />
      )}

      {todo.length > 0 && (
        <Card className="p-2">
          <h2 className="px-3 pt-2 pb-1 text-sm font-semibold">Needs your attention</h2>
          <ul>
            {todo.map((t) => (
              <li key={t.to}>
                <Link to={t.to} className="flex items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-surface-muted">
                  <span>
                    <span className="font-semibold">{t.count}</span> {t.label}
                  </span>
                  <ArrowRight className="size-4 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="p-2">
        <div className="flex items-center justify-between px-3 pt-2 pb-1">
          <h2 className="text-sm font-semibold">Recent activity</h2>
          <Link to="/admin/audit-log" className="flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            Audit log <ArrowRight className="size-3" />
          </Link>
        </div>
        {audit.data === undefined ? (
          <Skeleton className="m-3 h-20" />
        ) : audit.data.length === 0 ? (
          <p className="px-3 py-4 text-sm text-muted-foreground">Nothing has happened yet.</p>
        ) : (
          <ul>
            {audit.data.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="min-w-0">
                  <span className="font-medium">{r.actor_id ? (people.data?.get(r.actor_id)?.full_name ?? 'Someone') : 'Orin'}</span>{' '}
                  {describeAction(r.action)}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{relative(r.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  )
}
