import { Award, Download, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { SkeletonCards } from '@/components/ui/skeleton'
import { useEventsByIds } from '@/features/events/api'
import { openCertificateFile, useMyCertificates } from '@/features/profile/api'
import { formatDate } from '@/lib/dates'
import type { CertificateKind } from '@/lib/database.types'

const KIND: Record<CertificateKind, { label: string; tone: string }> = {
  winner: { label: 'Winner', tone: 'bg-amber-100 text-amber-800' },
  merit: { label: 'Merit', tone: 'bg-violet-100 text-violet-800' },
  participation: { label: 'Participation', tone: 'bg-slate-100 text-slate-700' },
}

async function share(code: string, title: string) {
  const url = `${window.location.origin}/verify/${code}`
  if (navigator.share) {
    await navigator.share({ title, text: `My certificate from Orin: ${title}`, url }).catch(() => undefined)
  } else {
    await navigator.clipboard.writeText(url)
    toast.success('Verification link copied')
  }
}

export function Certificates() {
  const certs = useMyCertificates()
  const events = useEventsByIds(certs.data ? [...new Set(certs.data.map((c) => c.event_id))] : undefined)

  return (
    <>
      <PageHeader title="Certificates" description="Every certificate you’ve earned, ready to download or share." />
      {certs.data === undefined ? (
        <SkeletonCards count={3} />
      ) : certs.data.length === 0 ? (
        <EmptyState icon={Award} title="Certificates from events you take part in will appear here." />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {certs.data.map((c) => (
            <li key={c.id} className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <Award className="size-8 text-primary" aria-hidden />
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${KIND[c.kind].tone}`}>{KIND[c.kind].label}</span>
              </div>
              <div>
                <h3 className="font-semibold">{c.title}</h3>
                <p className="text-sm text-muted-foreground">{events.data?.get(c.event_id)?.title ?? 'Event'}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Issued {formatDate(c.issued_at)} · Code <span className="font-mono">{c.verification_code}</span>
                </p>
              </div>
              <div className="mt-auto flex gap-2">
                {c.file_path && (
                  <Button size="sm" variant="secondary" onClick={() => void openCertificateFile(c.file_path!)}>
                    <Download /> Download
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => void share(c.verification_code, c.title)}>
                  <Share2 /> Share
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
