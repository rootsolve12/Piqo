import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { QuizAttemptRow } from '@/lib/database.types'

export type QuizLive =
  | { kind: 'upcoming'; msToOpen: number }
  | { kind: 'open'; msToClose: number | null }
  | { kind: 'running'; msLeft: number; answered: number; urgent: boolean }
  | { kind: 'timeup'; answered: number }
  | { kind: 'done'; score: number | null; max: number | null; percent: number | null }
  | { kind: 'missed' }

type Window = { starts_at: string | null; ends_at: string | null }
type Attempt = Pick<QuizAttemptRow, 'deadline' | 'answers' | 'submitted_at' | 'score' | 'max_score'> | null | undefined

/** Where a student stands on a quiz round right now. Pure, so the 1s clock tick can drive it. */
export function quizLiveState(round: Window, attempt: Attempt, now: number): QuizLive {
  if (attempt?.submitted_at) {
    const { score, max_score: max } = attempt
    const percent = score !== null && max ? Math.round((score / max) * 100) : null
    return { kind: 'done', score, max, percent }
  }
  if (attempt) {
    const answered = Object.keys(attempt.answers ?? {}).length
    const deadline = attempt.deadline ? new Date(attempt.deadline).getTime() : null
    if (deadline !== null && deadline <= now) return { kind: 'timeup', answered }
    const msLeft = deadline === null ? 0 : deadline - now
    return { kind: 'running', msLeft, answered, urgent: deadline !== null && msLeft < 120000 }
  }
  const start = round.starts_at ? new Date(round.starts_at).getTime() : null
  const end = round.ends_at ? new Date(round.ends_at).getTime() : null
  if (start !== null && now < start) return { kind: 'upcoming', msToOpen: start - now }
  if (end !== null && now > end) return { kind: 'missed' }
  return { kind: 'open', msToClose: end === null ? null : end - now }
}

export function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

/** My quiz attempts for one registration, refreshed every few seconds while the arena is open. */
export function useMyQuizAttempts(registrationId: string | undefined) {
  return useQuery({
    queryKey: ['my-quiz-attempts', registrationId],
    enabled: Boolean(registrationId),
    refetchInterval: 5000,
    queryFn: async () => {
      const { data, error } = await supabase.from('quiz_attempts').select('*').eq('registration_id', registrationId!)
      if (error) throw error
      return data as QuizAttemptRow[]
    },
  })
}
