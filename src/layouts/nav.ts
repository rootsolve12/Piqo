import type { Icon } from '@phosphor-icons/react'

export type NavItem = { to: string; label: string; icon: Icon; end?: boolean; count?: number }

export interface NavSection {
  title?: string
  items: NavItem[]
  /** Folded away until opened, unless the current page is inside it. Keeps the visible menu short. */
  collapsed?: boolean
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

/** Whether a section shows its items: open sections always do; a collapsed one does when asked or when the page is inside it. */
export function sectionOpen(section: NavSection, pathname: string, opened: boolean): boolean {
  if (!section.collapsed) return true
  return opened || activeItem([section], pathname) !== undefined
}
