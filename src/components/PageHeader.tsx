import type { ReactNode } from 'react'
import { usePageCrumb } from '@/layouts/crumbs'

/** Shared page template part 1 and 2: header (title, badges, actions) then a stats bar. */
export function PageHeader({
  title,
  description,
  overline,
  badges,
  actions,
}: {
  title: string
  description?: string
  /** Small uppercase line above the title, e.g. the workspace and date. */
  overline?: string
  badges?: ReactNode
  actions?: ReactNode
}) {
  usePageCrumb(title)
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
      <div className="flex min-w-0 flex-col gap-1.5">
        {overline && <p className="t-over">{overline}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="truncate text-[26px] leading-8 font-semibold tracking-[-.02em]">{title}</h1>
          {badges}
        </div>
        {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

export function StatsBar({ stats }: { stats: { label: string; value: ReactNode; hint?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="rounded-[var(--radius-card)] border border-border bg-surface px-[18px] py-4">
          <dt className="text-[13px] text-muted-foreground">{s.label}</dt>
          <dd className="mt-1.5 text-[26px] leading-8 font-semibold tracking-[-.02em] tabular-nums">{s.value}</dd>
          {s.hint && <p className="mt-0.5 text-xs text-muted-foreground">{s.hint}</p>}
        </div>
      ))}
    </dl>
  )
}
