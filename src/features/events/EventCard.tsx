import { CalendarDays, MapPin, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { StatusBadge } from '@/components/StatusBadge'
import { formatRange } from '@/lib/dates'
import type { OrinEvent } from '@/lib/database.types'
import { MODE_LABEL } from './registration'

export function EventBanner({ event, className }: { event: Pick<OrinEvent, 'banner_url' | 'title'>; className?: string }) {
  if (event.banner_url) {
    return <img src={event.banner_url} alt="" className={`object-cover ${className ?? ''}`} loading="lazy" />
  }
  // Placeholder banner: a soft gradient with the event's initial.
  return (
    <div
      aria-hidden
      className={`flex items-center justify-center bg-gradient-to-br from-primary-soft to-primary/30 text-4xl font-semibold text-primary ${className ?? ''}`}
    >
      {event.title.slice(0, 1).toUpperCase()}
    </div>
  )
}

export function EventCard({
  event,
  collegeName,
  registrations,
  footer,
}: {
  event: OrinEvent
  collegeName?: string
  registrations?: number
  footer?: ReactNode
}) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface shadow-sm transition-shadow hover:shadow-md">
      <Link to={`/events/${event.id}`} className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <EventBanner event={event} className="h-36 w-full" />
        <div className="flex flex-1 flex-col gap-2 p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 font-semibold group-hover:text-primary">{event.title}</h3>
            <StatusBadge status={event.status} className="shrink-0" />
          </div>
          {collegeName && <p className="text-xs font-medium text-muted-foreground">{collegeName}</p>}
          {event.summary && <p className="line-clamp-2 text-sm text-muted-foreground">{event.summary}</p>}
          <dl className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <CalendarDays className="size-3.5" aria-hidden />
              <dt className="sr-only">Dates</dt>
              <dd>{formatRange(event.starts_at, event.ends_at)}</dd>
            </div>
            <div className="flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden />
              <dt className="sr-only">Mode</dt>
              <dd>{MODE_LABEL[event.mode]}</dd>
            </div>
            {registrations !== undefined && (
              <div className="flex items-center gap-1">
                <Users className="size-3.5" aria-hidden />
                <dt className="sr-only">Registrations</dt>
                <dd>{registrations} registered</dd>
              </div>
            )}
          </dl>
        </div>
      </Link>
      {footer && <div className="border-t border-border px-4 py-3">{footer}</div>}
    </article>
  )
}
