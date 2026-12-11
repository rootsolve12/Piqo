import type { LucideIcon } from 'lucide-react'

export type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean; count?: number }

export interface NavSection {
  title?: string
  items: NavItem[]
}

/** The nav item whose path best matches the current location, for the top bar's breadcrumb. */
export function activeItem(sections: NavSection[], pathname: string): NavItem | undefined {
  let best: NavItem | undefined
  for (const item of sections.flatMap((s) => s.items)) {
    const hit = item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`)
    if (hit && (!best || item.to.length > best.to.length)) best = item
  }
  return best
}
