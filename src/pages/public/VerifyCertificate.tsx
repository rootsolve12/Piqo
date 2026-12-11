import { BadgeCheck, SearchX } from 'lucide-react'
import { useParams } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useVerifyCertificate } from '@/features/profile/api'
import { formatDate } from '@/lib/dates'

export function VerifyCertificate() {
  const { code } = useParams()
  const result = useVerifyCertificate(code)

  if (result.isPending) return <Skeleton className="mx-auto h-56 w-full max-w-lg" />
  if (!result.data) {
    return <EmptyState icon={SearchX} title="We couldn’t find a certificate with that code. Check the link and try again." />
  }
  const c = result.data
  return (
    <Card className="mx-auto flex w-full max-w-lg flex-col items-center gap-3 p-8 text-center">
      <BadgeCheck className="size-12 text-green-600" aria-hidden />
      <p className="text-sm font-medium text-green-700">Verified certificate</p>
      <h1 className="text-2xl font-semibold">{c.recipient}</h1>
      <p className="text-muted-foreground">
        earned <span className="font-medium text-foreground">{c.title}</span> at{' '}
        <span className="font-medium text-foreground">{c.event_title}</span>
      </p>
      <p className="text-sm text-muted-foreground">
        {c.college} · {formatDate(c.issued_at)}
      </p>
      <p className="font-mono text-xs text-muted-foreground">{code?.toUpperCase()}</p>
    </Card>
  )
}
