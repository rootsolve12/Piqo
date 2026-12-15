import { CheckCircle2, Megaphone, Radio, Timer, Trophy } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { useEvent, useMyRegistration, useRounds } from '@/features/events/api'
import { clock, quizLiveState, useMyQuizAttempts } from '@/features/events/quizLive'
import { ROUND_TYPE_LABEL } from '@/features/events/rounds'
import type { QuizAttemptRow, Round } from '@/lib/database.types'
import { useJourney } from '@/features/student/api'
import { useAnnouncements } from '@/features/workspace/api'
import { format } from 'date-fns'
import { relative } from '@/lib/dates'
import { cn } from '@/lib/utils'

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

/** A quiz round in the live arena: its own live card, driven by the real attempt and clock. */
function LiveQuiz({ eventId, round, attempt, now }: { eventId: string; round: Round; attempt: QuizAttemptRow | undefined; now: number }) {
  const s = quizLiveState(round, attempt, now)
  const href = `/events/${eventId}/rounds/${round.id}/quiz`
  const live = s.kind === 'open' || s.kind === 'running' || s.kind === 'timeup'
  return (
    <section className="relative overflow-hidden rounded-xl border border-violet-400/40 bg-gradient-to-br from-violet-600 to-indigo-700 p-5 text-white shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-widest uppercase">
            {live && <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-white/80" /><span className="relative inline-flex size-2 rounded-full bg-white" /></span>}
            Quiz{live ? ' · live' : ''}
          </p>
          <h2 className="mt-1 text-xl font-semibold">{round.name}</h2>
          <p className="mt-1 text-[13px] text-white/80" aria-live="polite">
            {s.kind === 'upcoming' && `Opens in ${clock(s.msToOpen)}`}
            {s.kind === 'open' && `${round.quiz_minutes ? `${round.quiz_minutes} minutes once you start` : 'Open now'}${s.msToClose !== null ? ` · closes in ${clock(s.msToClose)}` : ''}`}
            {s.kind === 'running' && `${s.answered} answered · your timer is running`}
            {s.kind === 'timeup' && `Time is up. ${s.answered} answers were saved. Submit to see your score.`}
            {s.kind === 'done' && (s.score !== null ? `You scored ${s.score} of ${s.max} (${s.percent}%).` : 'Submitted. Your score will appear here.')}
            {s.kind === 'missed' && 'This quiz has closed and you did not take it.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {s.kind === 'running' && (
            <div className={cn('inline-flex items-center gap-2 rounded-lg bg-black/25 px-3 py-2 font-mono text-2xl font-semibold tabular-nums', s.urgent && 'animate-pulse bg-red-500/70')} aria-label="Time left in quiz">
              <Timer className="size-5" /> {clock(s.msLeft)}
            </div>
          )}
          {s.kind === 'done' && <Trophy className="size-8 text-amber-300" aria-hidden />}
          {(s.kind === 'open' || s.kind === 'running' || s.kind === 'timeup') && (
            <Button asChild variant="secondary">
              <Link to={href}>{s.kind === 'open' ? 'Start quiz' : s.kind === 'running' ? 'Resume' : 'Submit'}</Link>
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}

/** Entry: the live event I'm in, or a list when there are several (atlas STU-28W). */
export function LiveArenaIndex() {
  const journey = useJourney()
  if (journey.isPending) return <Skeleton className="h-48 w-full" />
  const live = (journey.data?.events ?? []).filter(
    (e) => e.status === 'in_progress' && journey.data?.registrations.some((r) => r.event_id === e.id && r.status === 'approved'),
  )
  return (
    <>
      <PageHeader overline="My events" title="Live now" description="Agenda, announcements and your check-in pass while an event is running." />
      {live.length === 0 ? (
        <EmptyState icon={Radio} title="Nothing live right now" body="When an event you’re approved for starts, it shows up here." action={<Button asChild><Link to="/journey">Open My events</Link></Button>} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {live.map((e) => (
            <Link key={e.id} to={`/live/${e.id}`} className="rounded-lg border bg-card p-4 hover:border-border-strong">
              <p className="t-over text-danger">Live</p>
              <p className="mt-1 font-semibold">{e.title}</p>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}

/** One live event: countdown, agenda from the real rounds, announcements, check-in QR. */
export function LiveArena() {
  const { eventId } = useParams()
  const event = useEvent(eventId)
  const rounds = useRounds(eventId)
  const reg = useMyRegistration(eventId)
  const announcements = useAnnouncements(eventId)
  const attempts = useMyQuizAttempts(reg.data?.id)
  const now = useNow()
  const [day, setDay] = useState<string | null>(null)

  if (event.isPending || reg.isPending) return <Skeleton className="h-64 w-full" />
  const e = event.data
  if (!e || reg.data?.status !== 'approved') return <EmptyState icon={Radio} title="Live now is for registered participants" body="You need an approved registration for this event." />

  const end = e.ends_at ? new Date(e.ends_at).getTime() : null
  const left = end ? Math.max(0, end - now) : null
  const parts = left === null ? null : [Math.floor(left / 3600000), Math.floor((left % 3600000) / 60000), Math.floor((left % 60000) / 1000)]

  const dated = (rounds.data ?? []).filter((r) => r.starts_at)
  const days = [...new Set(dated.map((r) => format(new Date(r.starts_at!), 'yyyy-MM-dd')))]
  const activeDay = day ?? days.find((d) => d >= format(new Date(now), 'yyyy-MM-dd')) ?? days[0]
  const agenda = dated.filter((r) => format(new Date(r.starts_at!), 'yyyy-MM-dd') === activeDay)
  const list = [...(announcements.data ?? [])]
  const quizzes = (rounds.data ?? []).filter((r) => r.type === 'quiz')

  return (
    <div className="grid gap-5">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-primary-soft p-6 text-foreground">
        <div>
          <p className="t-over text-danger">● Live{e.venue ? ` · ${e.venue}` : ''}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{e.title}</h1>
        </div>
        {parts && (
          <div className="flex gap-2" aria-label="Time left">
            {(['hrs', 'min', 'sec'] as const).map((u, i) => (
              <div key={u} className="w-[64px] rounded-lg bg-surface py-2 text-center">
                <p className="font-mono text-2xl font-semibold tabular-nums">{String(parts[i]).padStart(2, '0')}</p>
                <p className="text-[11px] text-muted-foreground">{u}</p>
              </div>
            ))}
          </div>
        )}
      </section>
      {quizzes.map((q) => (
        <LiveQuiz key={q.id} eventId={e.id} round={q} attempt={attempts.data?.find((a) => a.round_id === q.id)} now={now} />
      ))}
      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr_320px]">
        <section className="rounded-lg border bg-card">
          <div className="flex items-center justify-between gap-2 border-b p-4">
            <h2 className="font-semibold">Agenda</h2>
            {days.length > 1 && (
              <Segmented label="Day" value={activeDay!} onChange={setDay} options={days.map((d, i) => ({ value: d, label: `Day ${i + 1}` }))} />
            )}
          </div>
          {agenda.length === 0 ? (
            <p className="p-4 text-[13px] text-muted-foreground">No scheduled rounds yet.</p>
          ) : (
            agenda.map((r) => {
              const start = new Date(r.starts_at!).getTime()
              const stop = r.ends_at ? new Date(r.ends_at).getTime() : start
              const isNow = now >= start && now <= stop
              return (
                <div key={r.id} className={cn('flex items-center gap-4 border-b px-4 py-3 text-[13px] last:border-b-0', isNow && 'bg-primary-soft')}>
                  <span className="font-mono text-muted-foreground">{format(new Date(start), 'HH:mm')}</span>
                  <span className="flex-1">
                    <span className="font-medium">{r.name}</span> <span className="text-muted-foreground">· {ROUND_TYPE_LABEL[r.type]}</span>
                  </span>
                  {isNow && <span className="text-[12px] font-medium text-primary-text">● Now</span>}
                </div>
              )
            })
          )}
        </section>
        <section className="rounded-lg border bg-card">
          <h2 className="border-b p-4 font-semibold">Announcements</h2>
          {list.length === 0 ? (
            <p className="p-4 text-[13px] text-muted-foreground">No announcements yet.</p>
          ) : (
            list.map((a) => (
              <div key={a.id} className="flex gap-3 border-b p-4 last:border-b-0">
                <Megaphone className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold">{a.title}</p>
                  <p className="text-[13px] whitespace-pre-wrap text-text-2">{a.body}</p>
                </div>
                <span className="text-[12px] text-muted-foreground">{relative(a.created_at)}</span>
              </div>
            ))
          )}
        </section>
        <aside className="flex flex-col items-center gap-3 self-start rounded-lg border bg-card p-5 text-center">
          <div className="rounded-lg bg-surface p-3">
            <QRCodeSVG value={`orin:checkin:${reg.data.id}`} size={168} level="M" aria-label="Check-in QR code" />
          </div>
          {reg.data.checked_in_at ? (
            <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-success">
              <CheckCircle2 className="size-4" /> Checked in {format(new Date(reg.data.checked_in_at), 'HH:mm')}
            </p>
          ) : (
            <p className="text-[13px] text-muted-foreground">Show this at the desk to check in.</p>
          )}
          <Button variant="secondary" asChild>
            <Link to={`/events/${e.id}/workspace`}>Open workspace</Link>
          </Button>
        </aside>
      </div>
    </div>
  )
}
