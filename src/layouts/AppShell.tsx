import { ChevronRight, LogOut, Menu, Search, Settings, UserRound, X } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useIdleSignOut } from '@/auth/useIdleSignOut'
import { useAuth } from '@/auth/useAuth'
import { Logo } from '@/components/Logo'
import { OfflineBanner } from '@/components/OfflineBanner'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { useNotificationsRealtime } from '@/features/notifications/api'
import { NotificationsDrawer } from '@/features/notifications/NotificationsDrawer'
import { Avatar } from '@/features/profile/Avatar'
import { ROLE_LABEL, homePathFor } from '@/lib/roles'
import { cn } from '@/lib/utils'
import { CommandMenu } from './CommandMenu'
import { CrumbContext, PageIconContext } from './crumbs'
import { activeItem, sectionOpen, type NavSection } from './nav'

export type { NavItem, NavSection } from './nav'

export type Shell = 'student' | 'college' | 'organizer' | 'admin'

/**
 * The atlas web shell used by every role area: a 248px sidebar (wordmark, workspace card, grouped
 * navigation, account) and a 56px top bar (breadcrumb, search, notifications). Only the sidebar
 * contents and the accent (via data-shell) change between roles.
 */
export function AppShell({
  shell,
  areaLabel,
  sections,
  workspace,
  searchPlaceholder = 'Search events and opportunities',
}: {
  shell: Shell
  areaLabel: string
  sections: NavSection[]
  workspace?: ReactNode
  searchPlaceholder?: string
}) {
  const [open, setOpen] = useState(false)
  const [palette, setPalette] = useState(false)
  const swipeStart = useRef<number | null>(null)
  const { profile } = useAuth()
  const { pathname } = useLocation()
  useNotificationsRealtime()
  useIdleSignOut(shell === 'admin' ? 20 : shell === 'college' || shell === 'organizer' ? 30 : null)
  const current = activeItem(sections, pathname)
  const [pageTitle, setPageTitle] = useState<string | null>(null)
  const [opened, setOpened] = useState<Record<string, boolean>>({})
  const exact = current && current.to === pathname
  const crumb = (exact ? current.label : (pageTitle ?? current?.label)) ?? areaLabel

  const nav = (
    <nav aria-label={areaLabel} className="flex flex-1 flex-col overflow-y-auto">
      {sections.map((section, i) => {
        const shown = sectionOpen(section, pathname, Boolean(opened[section.title ?? '']))
        const badge = section.items.reduce((n, it) => n + (it.count ?? 0), 0)
        return (
        <div key={section.title ?? i} className="flex flex-col gap-px">
          {section.title && section.collapsed ? (
            <button
              type="button"
              aria-expanded={shown}
              onClick={() => setOpened((o) => ({ ...o, [section.title!]: !shown }))}
              className="mt-3 flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-left text-[11px] leading-[14px] font-semibold tracking-[.07em] text-muted-foreground uppercase outline-none hover:text-foreground focus-visible:shadow-[0_0_0_3px_var(--ring)]"
            >
              <ChevronRight className={cn('size-3 transition-transform', shown && 'rotate-90')} aria-hidden />
              {section.title}
              {!shown && badge > 0 && <span className="ml-auto size-1.5 rounded-full bg-primary" aria-label="Has updates" />}
            </button>
          ) : section.title ? (
            <p className="px-2.5 pt-4 pb-1.5 text-[11px] leading-[14px] font-semibold tracking-[.07em] text-muted-foreground uppercase">
              {section.title}
            </p>
          ) : (
            i > 0 && <div className="h-1.5" />
          )}
          {shown && section.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              viewTransition
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  'group flex h-[34px] items-center gap-2.5 rounded-[7px] px-2.5 text-[13.5px] font-medium whitespace-nowrap text-sidebar-foreground transition-colors hover:bg-surface-muted',
                  isActive && 'bg-primary-soft text-primary-text hover:bg-primary-soft',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon weight={isActive ? 'fill' : 'duotone'} className={cn('size-[18px]', isActive ? 'text-primary-text' : 'text-muted-foreground')} aria-hidden />
                  <span className="truncate">{item.label}</span>
                  {item.count ? (
                    <span
                      className={cn(
                        'ml-auto inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-[5px] text-[11px] font-semibold',
                        isActive ? 'bg-primary text-primary-foreground' : 'bg-surface-3 text-text-2',
                      )}
                    >
                      {item.count}
                    </span>
                  ) : null}
                </>
              )}
            </NavLink>
          ))}
        </div>
        )
      })}
    </nav>
  )

  return (
    <div data-shell={shell} className="min-h-screen bg-background text-foreground">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-surface px-3 py-2 text-sm font-medium text-primary-text focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-border bg-sidebar px-3 py-3.5 lg:flex">
        <div className="flex items-center gap-2.5 px-2 pt-1.5 pb-3.5">
          <Link to={homePathFor(profile)} aria-label="Orin home">
            <Logo />
          </Link>
          <span className="flex-1" />
          {shell !== 'student' && (
            <span className="inline-flex h-5 items-center rounded-full bg-primary-soft px-2 text-[11px] font-medium text-primary-text">
              {areaLabel}
            </span>
          )}
        </div>
        {workspace}
        {nav}
        <AccountMenu />
      </aside>

      <header className="sticky top-0 z-20 flex min-h-14 items-center gap-3 border-b border-border bg-surface px-4 pt-[env(safe-area-inset-top)] lg:ml-[248px] lg:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </Button>
        <div className="flex min-w-0 items-center gap-2 text-[13.5px] font-medium whitespace-nowrap text-muted-foreground">
          {(exact || !current || !pageTitle) && (
            <>
              <span className="hidden sm:inline">{areaLabel}</span>
              <ChevronRight className="hidden size-3.5 sm:inline" aria-hidden />
            </>
          )}
          {!exact && current && pageTitle && (
            <>
              <Link to={current.to} className="hidden hover:text-foreground sm:inline">
                {current.label}
              </Link>
              <ChevronRight className="hidden size-3.5 sm:inline" aria-hidden />
            </>
          )}
          <span className="truncate text-foreground">{crumb}</span>
        </div>
        <span className="flex-1" />
        <TopSearch placeholder={searchPlaceholder} onPalette={() => setPalette(true)} />
        <ThemeToggle />
        <NotificationsDrawer />
      </header>

      {open && (
        <div
          className="fixed inset-x-0 top-14 bottom-0 z-20 flex flex-col bg-sidebar px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
          onTouchStart={(e) => (swipeStart.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            // A left swipe closes the menu, like dismissing a sheet.
            if (swipeStart.current !== null && swipeStart.current - e.changedTouches[0].clientX > 70) setOpen(false)
            swipeStart.current = null
          }}
        >
          {workspace}
          {nav}
          <AccountMenu />
        </div>
      )}

      <CommandMenu open={palette} onOpenChange={setPalette} sections={sections} />

      <main id="main" tabIndex={-1} className="outline-none lg:pl-[248px]">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
          <PageIconContext.Provider value={current?.icon}>
            <CrumbContext.Provider value={setPageTitle}>
            <OfflineBanner />
            <div key={pathname.split('/')[1] ?? ''} className="m-reveal flex flex-col gap-6">
              <Outlet />
            </div>
            </CrumbContext.Provider>
          </PageIconContext.Provider>
        </div>
      </main>
    </div>
  )
}

/** Top bar search. Enter opens Explore with the query; ⌘K or Ctrl+K focuses it from anywhere. */
function TopSearch({ placeholder, onPalette }: { placeholder: string; onPalette: () => void }) {
  const navigate = useNavigate()
  const ref = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState('')
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        onPalette()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onPalette])
  return (
    <form
      role="search"
      className="hidden h-[34px] w-[320px] items-center gap-2 rounded-lg border border-border bg-surface-muted px-2.5 text-[13.5px] text-muted-foreground focus-within:border-primary focus-within:shadow-[0_0_0_3px_var(--ring)] md:flex"
      onSubmit={(e) => {
        e.preventDefault()
        navigate(`/explore/search${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`)
        ref.current?.blur()
      }}
    >
      <Search className="size-4 shrink-0" aria-hidden />
      <input
        ref={ref}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        aria-label="Search"
        className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground focus-visible:shadow-none"
      />
      <button
        type="button"
        onClick={onPalette}
        aria-label="Open command menu"
        title="Command menu (Ctrl+K or ⌘K)"
        className="rounded border border-border bg-surface px-[5px] py-[3px] font-mono text-[11px] leading-none text-muted-foreground hover:text-foreground"
      >
        ⌘K
      </button>
    </form>
  )
}

function AccountMenu() {
  const { profile, signOut } = useAuth()
  const name = profile?.full_name || 'You'
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="mt-2 flex items-center gap-2.5 border-t border-divider px-2 pt-2.5 pb-1 text-left outline-none focus-visible:rounded-lg focus-visible:shadow-[0_0_0_3px_var(--ring)]">
        <Avatar name={name} url={profile?.avatar_url} className="size-[30px]" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[13px] font-semibold">{name}</span>
          <span className="truncate text-xs text-muted-foreground">{profile ? ROLE_LABEL[profile.role] : ''}</span>
        </span>
        <span aria-hidden className="text-muted-foreground">
          ···
        </span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="top"
          align="start"
          sideOffset={8}
          className="z-50 min-w-52 rounded-[10px] border border-border bg-surface p-1 text-sm text-foreground shadow-[var(--shadow-2)]"
        >
          <DropdownMenu.Item asChild>
            <Link to="/profile" className="flex items-center gap-2 rounded-md px-2.5 py-2 outline-none data-[highlighted]:bg-surface-muted">
              <UserRound className="size-4" /> My profile
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild>
            <Link to="/settings/account" className="flex items-center gap-2 rounded-md px-2.5 py-2 outline-none data-[highlighted]:bg-surface-muted">
              <Settings className="size-4" /> Account settings
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={() => void signOut()}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-danger outline-none data-[highlighted]:bg-danger-soft"
          >
            <LogOut className="size-4" /> Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
