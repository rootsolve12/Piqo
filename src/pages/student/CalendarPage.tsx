import { format, getDay, parse, startOfWeek } from 'date-fns'
import { enIN } from 'date-fns/locale'
import { useMemo, useState } from 'react'
import { Calendar, dateFnsLocalizer, type View } from 'react-big-calendar'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import { useNavigate } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { useEventsByIds, useMyRegistrations, useMyRounds } from '@/features/events/api'
import './calendar.css'

const localizer = dateFnsLocalizer({ format, parse, startOfWeek, getDay, locales: { 'en-IN': enIN } })

type CalItem = { title: string; start: Date; end: Date; allDay?: boolean; kind: 'event' | 'deadline'; eventId: string }

export function CalendarPage() {
  const navigate = useNavigate()
  const [view, setView] = useState<View>('month')
  const [date, setDate] = useState(() => new Date())
  const regs = useMyRegistrations()
  const active = regs.data?.filter((r) => r.status === 'approved' || r.status === 'pending' || r.status === 'waitlisted')
  const events = useEventsByIds(active?.map((r) => r.event_id))
  const rounds = useMyRounds()

  const items = useMemo<CalItem[]>(() => {
    const list: CalItem[] = []
    for (const e of events.data?.values() ?? []) {
      if (!e.starts_at) continue
      const start = new Date(e.starts_at)
      list.push({ title: e.title, start, end: e.ends_at ? new Date(e.ends_at) : start, kind: 'event', eventId: e.id })
    }
    for (const r of rounds.data ?? []) {
      if (!r.ends_at) continue
      const due = new Date(r.ends_at)
      const eventTitle = events.data?.get(r.event_id)?.title
      list.push({
        title: `Due: ${r.name}${eventTitle ? ` · ${eventTitle}` : ''}`,
        start: due,
        end: due,
        kind: 'deadline',
        eventId: r.event_id,
      })
    }
    return list
  }, [events.data, rounds.data])

  const loading = regs.isPending || (Boolean(active?.length) && events.isPending)

  return (
    <>
      <PageHeader title="Calendar" description="Your events and round deadlines in one place." />
      {loading ? (
        <Skeleton className="h-[600px] w-full" />
      ) : (
        <div className="orin-calendar rounded-[var(--radius-card)] border border-border bg-surface p-3">
          <Calendar<CalItem>
            localizer={localizer}
            culture="en-IN"
            events={items}
            view={view}
            onView={setView}
            date={date}
            onNavigate={setDate}
            views={['month', 'agenda']}
            style={{ height: 640 }}
            popup
            eventPropGetter={(item) => ({ className: item.kind === 'deadline' ? 'orin-deadline' : 'orin-event' })}
            onSelectEvent={(item) => navigate(item.kind === 'deadline' ? `/events/${item.eventId}/workspace` : `/events/${item.eventId}`)}
            messages={{ noEventsInRange: 'Nothing scheduled in this range.' }}
          />
        </div>
      )}
      <div className="flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-primary" /> Event
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-orange-500" /> Round deadline
        </span>
      </div>
    </>
  )
}
