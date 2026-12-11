import type { OrinEvent, Round } from '@/lib/database.types'

export type WeekItem = { key: string; at: string; title: string; sub: string; to: string; tone: 'deadline' | 'event' }

/** What lands in the next 7 days: round deadlines and events I'm in that start. */
export function thisWeek(rounds: Round[], events: Map<string, OrinEvent>, myEventIds: string[], now = new Date()): WeekItem[] {
  const end = now.getTime() + 7 * 86_400_000
  const within = (iso: string | null) => Boolean(iso && new Date(iso).getTime() >= now.getTime() && new Date(iso).getTime() <= end)
  const items: WeekItem[] = []
  for (const r of rounds) {
    if (!within(r.ends_at)) continue
    const e = events.get(r.event_id)
    items.push({ key: `r-${r.id}`, at: r.ends_at!, title: `${e?.title ?? 'Event'} · ${r.name} deadline`, sub: 'Submit from your event workspace', to: `/events/${r.event_id}/workspace`, tone: 'deadline' })
  }
  for (const id of myEventIds) {
    const e = events.get(id)
    if (!e || !within(e.starts_at)) continue
    items.push({ key: `e-${id}`, at: e.starts_at!, title: `${e.title} starts`, sub: e.venue || 'Online', to: `/events/${id}`, tone: 'event' })
  }
  return items.sort((a, b) => a.at.localeCompare(b.at))
}

export function greeting(now = new Date()): string {
  const h = now.getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export function countdown(iso: string, now = new Date()): { days: number; hours: number; minutes: number } {
  const ms = Math.max(0, new Date(iso).getTime() - now.getTime())
  return { days: Math.floor(ms / 86_400_000), hours: Math.floor((ms % 86_400_000) / 3_600_000), minutes: Math.floor((ms % 3_600_000) / 60_000) }
}
