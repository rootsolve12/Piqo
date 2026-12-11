import type { PortfolioEvent, PortfolioTheme, PortfolioViews, PortfolioVisibility } from '@/lib/database.types'

export const THEMES: Record<PortfolioTheme, { label: string; swatch: string; cover: string; accent: string }> = {
  iris: { label: 'Iris', swatch: '#5A3FE0', cover: 'linear-gradient(100deg,#24185E 0%,#5A3FE0 60%,#12A594 100%)', accent: '#5A3FE0' },
  teal: { label: 'Teal', swatch: '#0C8A7B', cover: 'linear-gradient(100deg,#08453F 0%,#0C8A7B 55%,#7FD8C7 100%)', accent: '#0C8A7B' },
  ink: { label: 'Ink', swatch: '#1B1830', cover: 'linear-gradient(100deg,#0E0C1A 0%,#2B2747 60%,#55507A 100%)', accent: '#1B1830' },
  amber: { label: 'Amber', swatch: '#C98A1E', cover: 'linear-gradient(100deg,#5B3508 0%,#C98A1E 55%,#F2C66D 100%)', accent: '#A86B0C' },
}

export const VISIBILITY_LABEL: Record<PortfolioVisibility, { label: string; help: string }> = {
  public: { label: 'Public', help: 'Anyone with the link can see it, even without an Orin account.' },
  members: { label: 'Orin members', help: 'Only people signed in to Orin can see it.' },
  private: { label: 'Private', help: 'Only you can see it.' },
}

/** The headline result of an event: the best award, or "Participant". */
export function eventResult(e: Pick<PortfolioEvent, 'awards' | 'kinds'>) {
  return e.awards[0] ?? (e.kinds.length ? 'Participation' : 'Participant')
}

/** Views this calendar month and the change from last month, in percent (null when last month had none). */
export function viewStats(rows: Pick<PortfolioViews, 'viewed_on' | 'views'>[], now = new Date()) {
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  const thisKey = key(now)
  const last = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastKey = key(last)
  let current = 0
  let previous = 0
  for (const r of rows) {
    const k = r.viewed_on.slice(0, 7)
    if (k === thisKey) current += r.views
    else if (k === lastKey) previous += r.views
  }
  return { current, previous, change: previous ? Math.round(((current - previous) / previous) * 100) : null }
}

/** Moves an id one place up or down in a list, leaving it unchanged at the ends. */
export function move<T>(list: T[], item: T, dir: -1 | 1): T[] {
  const i = list.indexOf(item)
  const j = i + dir
  if (i < 0 || j < 0 || j >= list.length) return list
  const next = [...list]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}
