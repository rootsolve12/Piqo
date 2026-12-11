import { Check, Search, SearchX, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useVerifyCertificate } from '@/features/profile/api'
import { usePageCrumb } from '@/layouts/crumbs'
import { formatDate, formatRange } from '@/lib/dates'

export function VerifyCertificate() {
  const { code } = useParams()
  const navigate = useNavigate()
  const [input, setInput] = useState(code?.toUpperCase() ?? '')
  const result = useVerifyCertificate(code)
  usePageCrumb('Certificate verification')
  const c = result.data

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = input.trim()
    if (v) navigate(`/verify/${encodeURIComponent(v)}`)
  }

  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-6 py-4">
      <form onSubmit={submit} className="flex gap-2">
        <label className="flex h-11 flex-1 items-center gap-2 rounded-lg border border-border-strong bg-surface px-3 focus-within:shadow-[0_0_0_3px_var(--ring)]">
          <Search className="size-4 text-muted-foreground" aria-hidden />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Enter a credential ID"
            aria-label="Credential ID"
            className="flex-1 bg-transparent font-mono text-sm outline-none"
          />
        </label>
        <Button type="submit" className="h-11 px-5">
          Verify
        </Button>
      </form>

      {!code ? null : result.isPending ? (
        <Skeleton className="h-72 w-full" />
      ) : !c ? (
        <EmptyState icon={SearchX} title="No certificate has that ID" body="Check the ID or the link and try again. IDs aren't case sensitive." />
      ) : (
        <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface shadow-[var(--shadow-1)]">
          <div className="flex items-center gap-4 bg-success-soft px-6 py-5">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-success text-white">
              <ShieldCheck className="size-6" aria-hidden />
            </span>
            <div>
              <h1 className="text-lg font-semibold">This certificate is authentic</h1>
              <p className="text-sm text-text-2">Issued through Orin. Checked just now against our records.</p>
            </div>
          </div>
          <dl className="grid gap-x-8 gap-y-5 p-6 sm:grid-cols-2">
            {[
              ['Awarded to', c.recipient],
              ['Achievement', c.title],
              ['Event', [c.event_title, formatRange(c.starts_at, c.ends_at)].filter(Boolean).join(' · ')],
              ['Issued by', c.issuer ?? 'Event organizers'],
              ['Endorsed by', c.college, true],
              ['Issued on', formatDate(c.issued_at)],
            ].map(([k, v, check]) => (
              <div key={String(k)}>
                <dt className="text-[13px] text-text-2">{k}</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-medium">
                  {v} {check && <Check className="size-4" aria-label="Verified institution" />}
                </dd>
              </div>
            ))}
            <div>
              <dt className="text-[13px] text-text-2">Credential ID</dt>
              <dd className="mt-0.5 font-mono font-medium">{c.verification_code}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-text-2">Status</dt>
              <dd className="mt-1">
                {c.revoked_at ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-soft px-2 py-0.5 text-[13px] font-medium text-danger">
                    <span className="size-1.5 rounded-full bg-danger" /> Revoked {formatDate(c.revoked_at)}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2 py-0.5 text-[13px] font-medium text-success">
                    <span className="size-1.5 rounded-full bg-success" /> Valid
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  )
}
