import type { LucideIcon } from 'lucide-react'
import { LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useAuth } from '@/auth/useAuth'
import { Logo } from '@/components/Logo'
import { useNotificationsRealtime } from '@/features/notifications/api'
import { NotificationsDrawer } from '@/features/notifications/NotificationsDrawer'
import { Button } from '@/components/ui/button'
import { ROLE_LABEL } from '@/lib/roles'
import { cn } from '@/lib/utils'

export type Shell = 'student' | 'college' | 'admin'

export interface NavSection {
  title?: string
  items: { to: string; label: string; icon: LucideIcon; end?: boolean }[]
}

/**
 * One layout used by all three role areas. Only the sidebar contents and the accent (via
 * data-shell) change; every page inside uses the same components.
 */
export function AppShell({ shell, areaLabel, sections }: { shell: Shell; areaLabel: string; sections: NavSection[] }) {
  const [open, setOpen] = useState(false)
  const { profile, signOut } = useAuth()
  useNotificationsRealtime()

  const nav = (
    <nav aria-label={areaLabel} className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4">
      {sections.map((section, i) => (
        <div key={section.title ?? i} className="flex flex-col gap-1">
          {section.title && (
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {section.title}
            </p>
          )}
          {section.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-surface-muted',
                  isActive && 'bg-primary-soft text-primary',
                )
              }
            >
              <item.icon className="size-4" aria-hidden />
              {item.label}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  )

  const footer = (
    <div className="flex items-center gap-3 border-t border-border p-4">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
        {(profile?.full_name || '?').slice(0, 1).toUpperCase()}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{profile?.full_name || 'You'}</p>
        <p className="truncate text-xs text-muted-foreground">{profile ? ROLE_LABEL[profile.role] : ''}</p>
      </div>
      <Button variant="ghost" size="icon" onClick={() => void signOut()} aria-label="Sign out">
        <LogOut />
      </Button>
    </div>
  )

  return (
    <div data-shell={shell} className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-border bg-sidebar lg:flex">
        <div className="flex h-16 items-center gap-2 px-5">
          <Logo />
          <span className="rounded-md bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">{areaLabel}</span>
          <div className="ml-auto">
            <NotificationsDrawer />
          </div>
        </div>
        {nav}
        {footer}
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-sidebar px-4 lg:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          <NotificationsDrawer />
          <Button variant="ghost" size="icon" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </header>
      {open && (
        <div className="fixed inset-x-0 top-14 bottom-0 z-20 flex flex-col bg-sidebar lg:hidden">
          {nav}
          {footer}
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
