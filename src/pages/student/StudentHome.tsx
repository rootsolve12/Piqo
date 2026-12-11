import { CalendarClock, Clock, Compass, Eye, Ticket } from 'lucide-react'
import { Link } from 'react-router'
import { useAuth } from '@/auth/useAuth'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  useEventsByIds,
  useMyRegistrations,
  useMyRounds,
  useRecentlyViewed,
  useWatchlist,
} from '@/features/events/api'
import { EventGrid } from '@/features/events/EventGrid'
import { ROUND_TYPE_LABEL } from '@/features/events/rounds'
import { formatDateTime, relative } from '@/lib/dates'
import type { OrinEvent, RegistrationStatus } from '@/lib/database.types'

const exploreAction = (
  <Button asChild size="sm">
    <Link to="/explore">Explore events</Link>
  </Button>
)

const REG_LABEL: Record<RegistrationStatus, string> = {
  pending: 'Awaiting approval',
  approved: 'Approved',
  waitlisted: 'Waitlisted',
  rejected: 'Not approved',
  withdrawn: 'Withdrawn',
}

/** Turns a list of rows that reference events into the events themselves, keeping order. */
function useOrderedEvents(ids: string[] | undefined) {
  const events = useEventsByIds(ids)
  if (ids === undefined) return undefined
  if (ids.length === 0) return []
  if (!events.data) return undefined
  return ids.map((id) => events.data.get(id)).filter((e): e is OrinEvent => Boolean(e))
}

function RegistrationsTab() {
  const regs = useMyRegistrations()
  const events = useOrderedEvents(regs.data?.map((r) => r.event_id))
  const statusOf = new Map(regs.data?.map((r) => [r.event_id, r.status]))
  return (
    <EventGrid
      events={events}
      empty={{ icon: Ticket, title: 'You haven’t registered for any events yet.', action: exploreAction }}
      footer={(e) => <p className="text-xs font-medium text-muted-foreground">{REG_LABEL[statusOf.get(e.id) ?? 'pending']}</p>}
    />
  )
}

function WatchlistTab() {
  const watch = useWatchlist()
  const events = useOrderedEvents(watch.data?.map((w) => w.event_id))
  return (
    <EventGrid
      events={events}
      empty={{ icon: Eye, title: 'Save events to your watchlist to keep an eye on them.', action: exploreAction }}
    />
  )
}

function RecentTab() {
  const recent = useRecentlyViewed()
  const events = useOrderedEvents(recent.data?.map((r) => r.event_id))
  return (
    <EventGrid events={events} empty={{ icon: Clock, title: 'Events you open will show up here.', action: exploreAction }} />
  )
}

function MyRoundsTab() {
  const rounds = useMyRounds()
  const events = useEventsByIds(rounds.data ? [...new Set(rounds.data.map((r) => r.event_id))] : undefined)

  if (rounds.isPending) return <Skeleton className="h-40 w-full" />
  if (!rounds.data?.length) {
    return <EmptyState icon={CalendarClock} title="Once you’re in an event, upcoming rounds and deadlines appear here." />
  }
  return (
    <ul className="flex flex-col divide-y divide-border rounded-[var(--radius-card)] border border-border bg-surface">
      {rounds.data.map((r) => {
        const event = events.data?.get(r.event_id)
        return (
          <li key={r.id}>
            <Link
              to={`/events/${r.event_id}`}
              className="flex flex-col gap-1 p-4 hover:bg-surface-muted sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-medium">{r.name}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {event?.title ?? 'Event'} · {ROUND_TYPE_LABEL[r.type]}
                </p>
              </div>
              <div className="shrink-0 text-sm sm:text-right">
                {r.ends_at ? (
                  <>
                    <p className="font-medium text-primary">Due {relative(r.ends_at)}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(r.ends_at)}</p>
                  </>
                ) : (
                  <p className="text-muted-foreground">No deadline</p>
                )}
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export function StudentHome() {
  const { profile } = useAuth()
  const firstName = profile?.full_name.split(' ')[0]
  return (
    <>
      <PageHeader
        title={firstName ? `Hi, ${firstName}` : 'Home'}
        description="Your registrations, saved events and what’s due next."
        actions={
          <Button asChild variant="secondary">
            <Link to="/explore">
              <Compass /> Explore
            </Link>
          </Button>
        }
      />
      <Tabs defaultValue="registrations">
        <TabsList>
          <TabsTrigger value="registrations">Registrations</TabsTrigger>
          <TabsTrigger value="watchlist">Watchlist</TabsTrigger>
          <TabsTrigger value="recent">Recently viewed</TabsTrigger>
          <TabsTrigger value="rounds">My rounds</TabsTrigger>
        </TabsList>
        <TabsContent value="registrations">
          <RegistrationsTab />
        </TabsContent>
        <TabsContent value="watchlist">
          <WatchlistTab />
        </TabsContent>
        <TabsContent value="recent">
          <RecentTab />
        </TabsContent>
        <TabsContent value="rounds">
          <MyRoundsTab />
        </TabsContent>
      </Tabs>
    </>
  )
}
