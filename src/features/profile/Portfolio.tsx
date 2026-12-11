import { Award, Trophy } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate } from '@/lib/dates'
import { usePortfolio } from './api'

export function Portfolio({ userId, isSelf }: { userId: string; isSelf: boolean }) {
  const portfolio = usePortfolio(userId)
  if (portfolio.data === undefined) return <Skeleton className="h-32 w-full" />
  if (portfolio.data.length === 0) {
    return (
      <EmptyState
        icon={Trophy}
        title={isSelf ? 'Events you complete show up here as your portfolio.' : 'No completed events yet.'}
      />
    )
  }
  return (
    <ul className="flex flex-col divide-y divide-border rounded-[var(--radius-card)] border border-border bg-surface">
      {portfolio.data.map((p) => (
        <li key={p.event_id}>
          <Link to={`/events/${p.event_id}`} className="flex items-center justify-between gap-3 p-4 hover:bg-surface-muted">
            <div className="min-w-0">
              <p className="truncate font-medium">{p.event_title}</p>
              <p className="text-sm text-muted-foreground">
                {p.college} · {formatDate(p.starts_at)}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              {p.certificate_kinds.includes('winner') && (
                <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                  <Trophy className="size-3" aria-hidden /> Winner
                </span>
              )}
              {p.certificate_kinds.length > 0 && !p.certificate_kinds.includes('winner') && (
                <span className="flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                  <Award className="size-3" aria-hidden /> Certified
                </span>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
