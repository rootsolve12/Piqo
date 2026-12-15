import { Code2, Maximize, ShieldAlert, Timer } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { LANGUAGES, saveCode, useCoding, useEnterCoding, useReportCodingExit, useSubmitCoding } from '@/features/coding/api'
import { clock } from '@/features/events/quizLive'
import { useEvent, useRounds } from '@/features/events/api'
import { useExamLock } from '@/features/quiz/examLock'
import type { CodingPayload } from '@/lib/database.types'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

/** A timed, locked-down coding round. Code is saved as you type; marking happens afterwards on the organizers' side. */
export function CodingRound() {
  const { eventId, roundId = '' } = useParams()
  const coding = useCoding(roundId)
  const event = useEvent(eventId)
  const rounds = useRounds(eventId)
  const roundName = rounds.data?.find((r) => r.id === roundId)?.name
  const back = (
    <Button asChild>
      <Link to={`/events/${eventId}/workspace`}>Back to workspace</Link>
    </Button>
  )
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="flex h-14 items-center gap-4 border-b bg-card px-5">
        <span className="pointer-events-none">
          <Logo />
        </span>
        <span className="text-[13px] font-semibold">{[event.data?.title, roundName].filter(Boolean).join(' · ')}</span>
      </header>
      {coding.isPending ? (
        <Skeleton className="m-8 h-64" />
      ) : coding.isError ? (
        <div className="p-8">
          <EmptyState icon={Code2} title="Can’t open this round" body={coding.error.message} action={back} />
        </div>
      ) : (
        <CodingBody key={coding.data.attempt.id} payload={coding.data} roundId={roundId} back={back} />
      )}
    </div>
  )
}

function CodingBody({ payload, roundId, back }: { payload: CodingPayload; roundId: string; back: React.ReactNode }) {
  const { attempt, problems } = payload
  const done = attempt.submitted_at !== null
  const enter = useEnterCoding(roundId)
  const report = useReportCodingExit(roundId)
  const submit = useSubmitCoding(roundId)
  const lock = useExamLock(!done)
  const reported = useRef(0)
  const [index, setIndex] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [work, setWork] = useState<Record<string, { language: string; code: string }>>(() =>
    Object.fromEntries(problems.map((p) => {
      const saved = payload.submissions.find((s) => s.problem_id === p.id)
      const language = saved?.language ?? attempt.languages[0] ?? 'python'
      return [p.id, { language, code: saved?.code ?? p.starter_code[language] ?? '' }]
    })),
  )
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const deadline = attempt.deadline ? new Date(attempt.deadline).getTime() : null
  const left = deadline ? Math.max(0, deadline - now) : null
  const auto = useRef(false)

  useEffect(() => {
    if (done) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [done])
  useEffect(() => {
    if (!done && left === 0 && !auto.current) {
      auto.current = true
      submit.mutate(attempt.id)
    }
  }, [done, left, submit, attempt.id])
  useEffect(() => {
    if (!done && lock.exits > reported.current) {
      reported.current = lock.exits
      report.mutate(attempt.id)
    }
  }, [done, lock.exits, report, attempt.id])

  if (done) {
    return (
      <div className="mx-auto w-full max-w-xl p-8">
        <EmptyState
          icon={Code2}
          title={attempt.ended_reason ? 'Round ended' : 'Code submitted'}
          body={
            (attempt.ended_reason ? 'You left full screen or reopened this round more than it allows, so it was ended and your saved code was submitted. It cannot be opened again. ' : '') +
            'Your code is marked by the organizers after the round. Your score appears with the round results.'
          }
          action={back}
        />
      </div>
    )
  }

  if (!lock.entered) {
    const allowed = attempt.max_exits
    return (
      <div className="mx-auto grid w-full max-w-xl content-center gap-4 p-8 text-center">
        <Maximize className="mx-auto size-10 text-primary" aria-hidden />
        <h1 className="text-2xl font-semibold tracking-tight">Ready to start?</h1>
        <ul className="grid gap-1 text-left text-[14px] text-muted-foreground">
          <li>The round opens in full screen and stays that way until you submit.</li>
          <li>Back, reload and leaving the page are blocked while it runs.</li>
          <li>{left === null ? 'There is no time limit.' : 'Your timer is already running and cannot be paused.'}</li>
          <li>{allowed === 0 ? 'If you leave full screen, or close and reopen this round, it ends at once and cannot be opened again.' : `You may leave full screen ${allowed} ${allowed === 1 ? 'time' : 'times'} (used ${attempt.exits}). One more ends the round for good.`}</li>
          <li>Your code is saved as you type. Pick a language per problem.</li>
        </ul>
        <Button size="lg" className="mx-auto" onClick={() => void lock.enter().then(() => enter.mutate(attempt.id))}>
          Start in full screen
        </Button>
      </div>
    )
  }

  const p = problems[index]
  const w = work[p.id]
  const change = (next: { language: string; code: string }) => {
    setWork((s) => ({ ...s, [p.id]: next }))
    clearTimeout(timers.current[p.id])
    timers.current[p.id] = setTimeout(() => saveCode({ attempt: attempt.id, problem: p.id, ...next }).catch((e: Error) => toast.error(e.message)), 700)
  }

  return (
    <div className="grid flex-1 md:grid-cols-[1fr_1.2fr]">
      {lock.needsFullscreen && (
        <div className="fixed inset-0 z-50 grid place-content-center gap-4 bg-background/95 p-8 text-center" role="alertdialog" aria-label="Return to full screen">
          <ShieldAlert className="mx-auto size-10 text-warning" aria-hidden />
          <h2 className="text-xl font-semibold">You left full screen</h2>
          <p className="max-w-sm text-[14px] text-muted-foreground">Your timer is still running. You have used {attempt.exits} of {attempt.max_exits} allowed {attempt.max_exits === 1 ? 'exit' : 'exits'}; leaving again ends the round.</p>
          <Button className="mx-auto" onClick={() => void lock.returnToFullscreen()}>Return to full screen</Button>
        </div>
      )}
      <section className="grid content-start gap-4 border-b p-6 md:border-r md:border-b-0">
        <div className="flex flex-wrap gap-2">
          {problems.map((x, i) => (
            <button key={x.id} type="button" onClick={() => setIndex(i)} className={cn('h-9 rounded-md border px-3 text-[13px] font-semibold', i === index && 'border-transparent bg-primary text-primary-foreground')}>
              {i + 1}. {x.title}
            </button>
          ))}
        </div>
        <h1 className="text-xl font-semibold">{p.title} <span className="text-[13px] font-normal text-muted-foreground">· {p.marks} marks</span></h1>
        <p className="text-[14px] whitespace-pre-wrap">{p.statement}</p>
        {p.samples.map((s, i) => (
          <div key={i} className="grid gap-1 rounded-lg border p-3 font-mono text-[12px]">
            <p className="font-sans text-[12px] font-semibold text-muted-foreground">Sample {i + 1}</p>
            <p className="whitespace-pre-wrap">Input: {s.input || '(none)'}</p>
            <p className="whitespace-pre-wrap">Output: {s.expected}</p>
          </div>
        ))}
        <p className="text-[12px] text-muted-foreground">Read from standard input and print to standard output. Other tests are hidden.</p>
      </section>
      <main className="grid content-start gap-3 p-6">
        {(lock.backBlocked || lock.exits > 0) && (
          <p className="rounded-md bg-warning-soft px-3 py-2 text-[13px] text-warning" role="status">
            {lock.backBlocked ? 'Back is disabled during the round. ' : ''}Left full screen {lock.exits}×.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {left !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-warning-soft px-3 py-1.5 font-mono text-[15px] font-semibold text-warning" role="timer">
              <Timer className="size-4" /> {clock(left)}
            </span>
          )}
          <select aria-label="Language" className="h-9 rounded-md border bg-card px-2 text-[13px]" value={w.language} onChange={(e) => change({ language: e.target.value, code: w.code || (p.starter_code[e.target.value] ?? '') })}>
            {attempt.languages.map((l) => (
              <option key={l} value={l}>{LANGUAGES[l as keyof typeof LANGUAGES] ?? l}</option>
            ))}
          </select>
          <Button className="ml-auto" disabled={submit.isPending} onClick={() => window.confirm('Submit all your code now? You cannot change it afterwards.') && submit.mutate(attempt.id)}>
            Submit round
          </Button>
        </div>
        <textarea
          aria-label="Code"
          spellCheck={false}
          className="min-h-[60vh] w-full rounded-lg border bg-card p-3 font-mono text-[13px] leading-5"
          value={w.code}
          onChange={(e) => change({ language: w.language, code: e.target.value })}
          onKeyDown={(e) => {
            if (e.key !== 'Tab') return
            e.preventDefault()
            const el = e.currentTarget
            const { selectionStart: a, selectionEnd: b } = el
            const code = `${w.code.slice(0, a)}    ${w.code.slice(b)}`
            change({ language: w.language, code })
            requestAnimationFrame(() => el.setSelectionRange(a + 4, a + 4))
          }}
        />
      </main>
    </div>
  )
}
