import { cn } from '@/lib/utils'

export function Avatar({ name, url, className }: { name: string; url: string | null | undefined; className?: string }) {
  if (url) return <img src={url} alt="" className={cn('rounded-full object-cover', className)} />
  return (
    <span
      aria-hidden
      className={cn('flex items-center justify-center rounded-full bg-primary-soft font-semibold text-primary', className)}
    >
      {(name || '?').slice(0, 1).toUpperCase()}
    </span>
  )
}
