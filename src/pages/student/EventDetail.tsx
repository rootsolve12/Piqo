import { Bookmark, BookmarkCheck, CalendarDays, Mail, MapPin, Phone, SearchX, Users } from 'lucide-react'
import { useParams, Link } from 'react-router'
import { useAuth } from '@/auth/useAuth'
import { EmptyState } from '@/components/EmptyState'
import { Markdown } from '@/components/Markdown'
import { StatsBar } from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  useColleges,
  useEvent,
  useRegistrationCounts,
  useRounds,
  useToggleWatch,
  useTrackView,
  useWatchlist,
} from '@/features/events/api'
import { EventBanner } from '@/features/events/EventCard'
import { RegistrationPanel } from '@/features/events/RegistrationPanel'
import { ReportEventButton } from '@/features/admin/ReportEventButton'
import { RoundTimeline } from '@/features/events/RoundTimeline'
import { MODE_LABEL, teamLabel } from '@/features/events/registration'
import { formatRange } from '@/lib/dates'
import type { OrinEvent } from '@/lib/database.types'

function WatchButton({ eventId }: { eventId: string }) {
  const { session } = useAuth()
  const watchlist = useWatchlist()
  const toggle = useToggleWatch(eventId)
  if (!session) return null
  const watching = Boolean(watchlist.data?.some((w) => w.event_id === eventId))
  return (
    <Button variant="secondary" disabled={toggle.isPending || watchlist.isPending} onClick={() => toggle.mutate(watching)}>
      {watching ? <BookmarkCheck /> : <Bookmark />}
      {watching ? 'Saved' : 'Save'}
    </Button>
  )
}

function tabsFor(event: OrinEvent) {
  const d = event.details ?? {}
  return [
    { value: 'overview', label: 'Overview', show: true },
    { value: 'rounds', label: 'Rounds', show: true },
    { value: 'tracks', label: 'Theme & Tracks', show: event.theme_tracks.length > 0 },
    { value: 'details', label: 'Details', show: Boolean(d.eligibility || d.rules || d.schedule || d.faqs?.length) },
    { value: 'gallery', label: 'Gallery', show: event.gallery.length > 0 },
    { value: 'contacts', label: 'Contacts', show: event.contacts.length > 0 },
    { value: 'rewards', label: 'Rewards', show: event.rewards.length > 0 },
    { value: 'host', label: 'About Host', show: Boolean(event.about_host) },
  ].filter((t) => t.show)
}

export function EventDetail() {
  const { eventId } = useParams()
  const event = useEvent(eventId)
  const rounds = useRounds(eventId)
  const colleges = useColleges()
  const counts = useRegistrationCounts(eventId ? [eventId] : undefined)
  useTrackView(event.data)

  if (event.isPending) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }
  if (!event.data) {
    return (
      <EmptyState
        icon={SearchX}
        title="This event doesn’t exist or isn’t public yet."
        action={
          <Button asChild size="sm">
            <Link to="/explore">Explore events</Link>
          </Button>
        }
      />
    )
  }

  const e = event.data
  const college = colleges.data?.get(e.college_id)
  const tabs = tabsFor(e)
  const d = e.details ?? {}

  return (
    <article className="flex flex-col gap-6">
      <EventBanner event={e} className="h-40 w-full rounded-[var(--radius-card)] sm:h-56" />

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="flex min-w-0 flex-col gap-6">
          <header className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={e.status} />
              {e.category && (
                <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-medium">{e.category}</span>
              )}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{e.title}</h1>
            {college && <p className="text-sm text-muted-foreground">Hosted at {college.name}</p>}
            {e.summary && <p className="text-muted-foreground">{e.summary}</p>}
          </header>

          <StatsBar
            stats={[
              { label: 'When', value: <span className="text-base">{formatRange(e.starts_at, e.ends_at)}</span> },
              { label: 'Where', value: <span className="text-base">{e.venue || MODE_LABEL[e.mode]}</span> },
              { label: 'Format', value: <span className="text-base">{teamLabel(e)}</span> },
              { label: 'Registered', value: counts.data ? (counts.data.get(e.id) ?? 0) : '–' },
            ]}
          />

          <Tabs defaultValue="overview">
            <TabsList>
              {tabs.map((t) => (
                <TabsTrigger key={t.value} value={t.value}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="overview">
              {e.about_text ? (
                <Markdown>{e.about_text}</Markdown>
              ) : (
                <p className="text-sm text-muted-foreground">The organizers haven’t added a description yet.</p>
              )}
            </TabsContent>

            <TabsContent value="rounds">
              <RoundTimeline rounds={rounds.data} />
            </TabsContent>

            <TabsContent value="tracks">
              <div className="grid gap-4 sm:grid-cols-2">
                {e.theme_tracks.map((t, i) => (
                  <Card key={i} className="overflow-hidden">
                    {t.image_url && <img src={t.image_url} alt="" className="h-32 w-full object-cover" loading="lazy" />}
                    <div className="p-4">
                      <h3 className="font-semibold">{t.title}</h3>
                      <Markdown className="mt-1 text-muted-foreground">{t.description}</Markdown>
                    </div>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="details" className="flex flex-col gap-6">
              {d.eligibility && (
                <section>
                  <h3 className="mb-2 font-semibold">Eligibility</h3>
                  <Markdown>{d.eligibility}</Markdown>
                </section>
              )}
              {d.rules && (
                <section>
                  <h3 className="mb-2 font-semibold">Rules</h3>
                  <Markdown>{d.rules}</Markdown>
                </section>
              )}
              {d.schedule && (
                <section>
                  <h3 className="mb-2 font-semibold">Schedule</h3>
                  <Markdown>{d.schedule}</Markdown>
                </section>
              )}
              {d.faqs && d.faqs.length > 0 && (
                <section>
                  <h3 className="mb-2 font-semibold">FAQs</h3>
                  <dl className="flex flex-col gap-3">
                    {d.faqs.map((f, i) => (
                      <div key={i}>
                        <dt className="font-medium">{f.question}</dt>
                        <dd>
                          <Markdown className="text-muted-foreground">{f.answer}</Markdown>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
            </TabsContent>

            <TabsContent value="gallery">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {e.gallery.map((g, i) => (
                  <figure key={i} className="overflow-hidden rounded-lg border border-border">
                    <img src={g.url} alt={g.caption ?? ''} className="aspect-video w-full object-cover" loading="lazy" />
                    {g.caption && <figcaption className="p-2 text-xs text-muted-foreground">{g.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="contacts">
              <ul className="grid gap-3 sm:grid-cols-2">
                {e.contacts.map((c, i) => (
                  <li key={i} className="rounded-lg border border-border bg-surface p-4 text-sm">
                    <p className="font-medium">{c.name}</p>
                    {c.role && <p className="text-xs text-muted-foreground">{c.role}</p>}
                    <div className="mt-2 flex flex-col gap-1">
                      {c.email && (
                        <a href={`mailto:${c.email}`} className="flex items-center gap-2 text-primary hover:underline">
                          <Mail className="size-3.5" aria-hidden /> {c.email}
                        </a>
                      )}
                      {c.phone && (
                        <a href={`tel:${c.phone}`} className="flex items-center gap-2 text-primary hover:underline">
                          <Phone className="size-3.5" aria-hidden /> {c.phone}
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </TabsContent>

            <TabsContent value="rewards">
              <ul className="grid gap-3 sm:grid-cols-2">
                {e.rewards.map((r, i) => (
                  <li key={i} className="rounded-lg border border-border bg-surface p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-semibold">{r.title}</p>
                      {r.amount && <p className="text-sm font-semibold text-primary">{r.amount}</p>}
                    </div>
                    <Markdown className="mt-1 text-muted-foreground">{r.description}</Markdown>
                  </li>
                ))}
              </ul>
            </TabsContent>

            <TabsContent value="host">
              <Markdown>{e.about_host}</Markdown>
            </TabsContent>
          </Tabs>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="font-semibold">Take part</h2>
            <RegistrationPanel event={e} />
          </Card>
          <div className="flex gap-2">
            <WatchButton eventId={e.id} />
            <ReportEventButton eventId={e.id} />
          </div>
          <Card className="flex flex-col gap-2 p-5 text-sm text-muted-foreground">
            <p className="flex items-center gap-2">
              <CalendarDays className="size-4" aria-hidden /> {formatRange(e.starts_at, e.ends_at)}
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="size-4" aria-hidden /> {e.venue || MODE_LABEL[e.mode]}
            </p>
            <p className="flex items-center gap-2">
              <Users className="size-4" aria-hidden /> {teamLabel(e)}
              {e.capacity ? ` · ${e.capacity} spots` : ''}
            </p>
          </Card>
        </aside>
      </div>
    </article>
  )
}
