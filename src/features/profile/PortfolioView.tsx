import { Award, GraduationCap, MapPin, Sparkles, Trophy } from 'lucide-react'
import { Link } from 'react-router'
import { KIND_LABEL } from '@/features/achievements/api'
import { bannerClass } from '@/lib/banner'
import type { PublicPortfolio } from '@/lib/database.types'
import { formatDate } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { Avatar } from './Avatar'
import { THEMES, eventResult } from './portfolio'

/** A portfolio page as visitors see it (atlas PUB-20W). Also used as the editor's live preview. */
export function PortfolioView({ data, compact = false, action }: { data: PublicPortfolio; compact?: boolean; action?: React.ReactNode }) {
  const theme = THEMES[data.settings.theme]
  const s = data.settings
  const featured = data.events.filter((e) => e.featured)
  const work = (featured.length ? featured : data.events).slice(0, compact ? 2 : 4)
  const rest = data.events.filter((e) => !work.includes(e))
  const wins = data.events.filter((e) => e.awards.length > 0)
  const stats = [
    { n: data.stats.podiums, label: 'Podium finishes' },
    { n: data.stats.events, label: 'Events' },
    ...(s.show_skills ? [{ n: data.stats.skills, label: 'Skills' }] : []),
    ...(s.show_certificates ? [{ n: data.stats.certificates, label: 'Certificates' }] : []),
  ]

  return (
    <article className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface">
      <div className={compact ? 'h-[110px]' : 'h-[150px]'} style={{ background: theme.cover }} />
      <div className={cn('grid gap-6 pb-8', compact ? 'px-6' : 'px-6 sm:px-10')}>
        <div className="flex flex-wrap items-end gap-4">
          <Avatar
            name={data.full_name}
            url={data.avatar_url}
            className={cn('-mt-12 border-4 border-surface', compact ? 'size-[88px] text-3xl' : 'size-[112px] text-4xl')}
          />
          <div className="min-w-0 flex-1 pt-3">
            <h1 className={cn('font-semibold tracking-[-0.02em]', compact ? 'text-xl' : 'text-[28px] leading-tight')}>{data.full_name || 'Orin member'}</h1>
            {data.headline && <p className="text-[15px] text-text-2">{data.headline}</p>}
          </div>
          {action}
        </div>

        <div className="-mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13.5px] text-text-2">
          {data.college && (
            <span className="flex items-center gap-1.5">
              <GraduationCap className="size-4" aria-hidden /> {data.college}
            </span>
          )}
          {data.city && (
            <span className="flex items-center gap-1.5">
              <MapPin className="size-4" aria-hidden /> {data.city}
            </span>
          )}
        </div>

        {data.bio && <p className="-mt-2 max-w-3xl text-[14.5px] leading-relaxed whitespace-pre-line">{data.bio}</p>}

        <div className={cn('grid gap-3', stats.length === 4 ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3')}>
          {stats.map((st) => (
            <div key={st.label} className="rounded-xl bg-sunken px-4 py-3.5">
              <div className="text-2xl font-semibold">{st.n}</div>
              <div className="text-[13px] text-text-2">{st.label}</div>
            </div>
          ))}
        </div>

        {s.show_events && wins.length > 0 && (
          <section className="grid gap-3 rounded-xl border border-warning/30 bg-warning-soft p-4">
            <h2 className="flex items-center gap-2 font-semibold">
              <Trophy className="size-5 text-warning" aria-hidden /> Wins and awards
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {wins.slice(0, compact ? 3 : undefined).map((e) => (
                <li key={e.event_id}>
                  <Link to={`/events/${e.event_id}`} className="block rounded-lg bg-surface px-4 py-3 hover:shadow-[var(--shadow-2)]">
                    <span className="block text-sm font-semibold">{e.awards.join(' · ')}</span>
                    <span className="block text-[13px] text-text-2">
                      {e.title} · {e.college}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {s.show_events && work.length > 0 && (
          <section className="grid gap-3">
            <h2 className="font-semibold">Featured work</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {work.map((e) => (
                <Link key={e.event_id} to={`/events/${e.event_id}`} className="overflow-hidden rounded-xl border border-border hover:shadow-[var(--shadow-2)]">
                  <div className={cn('h-[96px]', bannerClass(e.event_id))} />
                  <div className="px-4 py-3">
                    <div className="font-semibold">{e.title}</div>
                    <div className="text-[13px] text-text-2">
                      {eventResult(e)} · {e.college}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {s.show_events && rest.length > 0 && !compact && (
          <section className="grid gap-2">
            <h2 className="font-semibold">Event history</h2>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {rest.map((e) => (
                <li key={e.event_id}>
                  <Link to={`/events/${e.event_id}`} className="flex justify-between gap-3 px-4 py-3 text-sm hover:bg-sunken">
                    <span className="font-medium">{e.title}</span>
                    <span className="text-text-2">{eventResult(e)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {s.show_skills && data.skills.length > 0 && (
          <section className="grid gap-3">
            <h2 className="font-semibold">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {data.skills.map((sk) => (
                <span key={sk} className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1 text-[13px] font-medium text-primary-text">
                  <Sparkles className="size-3.5" aria-hidden /> {sk}
                </span>
              ))}
            </div>
          </section>
        )}

        {s.show_certificates && data.certificates.length > 0 && (
          <section className="grid gap-3">
            <h2 className="font-semibold">Certificates</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {data.certificates.slice(0, compact ? 4 : undefined).map((c) => (
                <Link key={c.code} to={`/verify/${c.code}`} className="flex items-center gap-3 rounded-xl border border-border px-4 py-3 hover:bg-sunken">
                  <Award className="size-5 shrink-0 text-warning" aria-hidden />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{c.event_title}</span>
                    <span className="block text-xs text-text-2">{c.title} · Verified on Orin</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {s.show_certificates && !compact && data.achievements.length > 0 && (
          <section className="grid gap-3">
            <h2 className="font-semibold">Achievements</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {data.achievements.map((a, i) => (
                <li key={i} className="flex items-start gap-3 rounded-xl border border-border px-4 py-3">
                  <Trophy className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
                  <span className="min-w-0 text-sm">
                    <span className="block font-medium">{a.title}</span>
                    <span className="block text-xs text-text-2">
                      {[KIND_LABEL[a.kind], a.issuer, a.achieved_on ? formatDate(a.achieved_on) : null].filter(Boolean).join(' · ')} · Verified by their college
                    </span>
                    {a.link && (
                      <a href={a.link} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-primary-text hover:underline">
                        See proof
                      </a>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  )
}
