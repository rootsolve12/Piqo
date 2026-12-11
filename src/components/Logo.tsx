import { cn } from '@/lib/utils'

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-semibold tracking-tight', className)}>
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <rect width="32" height="32" rx="8" fill="var(--primary)" />
        <circle cx="16" cy="16" r="8" fill="none" stroke="var(--primary-foreground)" strokeWidth="3.5" />
        <circle cx="22.5" cy="9.5" r="2.5" fill="#fbbf24" />
      </svg>
      <span className="text-lg">Orin</span>
    </span>
  )
}
