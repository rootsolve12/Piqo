import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import type { CodingPayload } from '@/lib/database.types'

export const LANGUAGES = { python: 'Python', javascript: 'JavaScript', java: 'Java', cpp: 'C++', c: 'C' } as const
export type Language = keyof typeof LANGUAGES

// Student ---------------------------------------------------------------------

export function useCoding(roundId: string) {
  return useQuery({
    queryKey: ['coding', roundId],
    enabled: Boolean(roundId),
    staleTime: Infinity,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('coding_start', { p_round: roundId })
      if (error) throw error
      return data
    },
  })
}

function useAttemptCall(roundId: string, fn: 'coding_enter' | 'coding_violation' | 'coding_submit') {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (attempt: string) => {
      const { data, error } = await supabase.rpc(fn, { p_attempt: attempt })
      if (error) throw error
      return data as CodingPayload
    },
    onSuccess: (data) => qc.setQueryData(['coding', roundId], data),
    onError: (e: Error) => toast.error(e.message),
  })
}
export const useEnterCoding = (roundId: string) => useAttemptCall(roundId, 'coding_enter')
export const useReportCodingExit = (roundId: string) => useAttemptCall(roundId, 'coding_violation')
export const useSubmitCoding = (roundId: string) => useAttemptCall(roundId, 'coding_submit')

export async function saveCode(v: { attempt: string; problem: string; language: string; code: string }) {
  const { error } = await supabase.rpc('coding_save', { p_attempt: v.attempt, p_problem: v.problem, p_language: v.language, p_code: v.code })
  if (error) throw error
}

// Organizer -------------------------------------------------------------------

export function useCodingProblems(roundId: string) {
  return useQuery({
    queryKey: ['organizer', 'coding-problems', roundId],
    queryFn: async () => {
      const { data: problems, error } = await supabase.from('coding_problems').select('*').eq('round_id', roundId).order('position')
      if (error) throw error
      const ids = problems.map((p) => p.id)
      const { data: tests, error: e2 } = ids.length ? await supabase.from('coding_tests').select('*').in('problem_id', ids).order('position') : { data: [], error: null }
      if (e2) throw e2
      return problems.map((p) => ({ ...p, tests: tests.filter((t) => t.problem_id === p.id) }))
    },
  })
}

export type ProblemDraft = { id?: string; title: string; statement: string; marks: number; time_limit_ms: number; tests: { input: string; expected: string; is_sample: boolean; weight: number }[] }

export function useSaveProblem(roundId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ draft, position }: { draft: ProblemDraft; position: number }) => {
      const row = { title: draft.title.trim(), statement: draft.statement.trim(), marks: draft.marks, time_limit_ms: draft.time_limit_ms }
      let id = draft.id
      if (id) {
        const { error } = await supabase.from('coding_problems').update(row).eq('id', id)
        if (error) throw error
        const { error: e2 } = await supabase.from('coding_tests').delete().eq('problem_id', id)
        if (e2) throw e2
      } else {
        const { data, error } = await supabase.from('coding_problems').insert({ ...row, round_id: roundId, position }).select('id').single()
        if (error) throw error
        id = data.id
      }
      if (draft.tests.length) {
        const { error } = await supabase.from('coding_tests').insert(draft.tests.map((t, i) => ({ problem_id: id!, position: i + 1, input: t.input, expected: t.expected, is_sample: t.is_sample, weight: t.weight })))
        if (error) throw error
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['organizer', 'coding-problems', roundId] }),
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteProblem(roundId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('coding_problems').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['organizer', 'coding-problems', roundId] }),
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useSaveCodingSettings(roundId: string, eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { minutes: number | null; maxExits: number; languages: string[] }) => {
      const { error } = await supabase.from('rounds').update({ quiz_minutes: v.minutes, quiz_max_exits: v.maxExits, coding_languages: v.languages }).eq('id', roundId)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success('Coding round settings saved')
      void qc.invalidateQueries({ queryKey: ['rounds', eventId] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useCodingSubmissions(roundId: string) {
  return useQuery({
    queryKey: ['organizer', 'coding-submissions', roundId],
    queryFn: async () => {
      const { data: attempts, error } = await supabase.from('coding_attempts').select('*').eq('round_id', roundId)
      if (error) throw error
      const ids = attempts.map((a) => a.id)
      const { data: subs, error: e2 } = ids.length ? await supabase.from('coding_submissions').select('*').in('attempt_id', ids) : { data: [], error: null }
      if (e2) throw e2
      return { attempts, subs }
    },
  })
}

/** Ask the website to run one submission on the connected code runner. */
export async function runCodeOnServer(submissionId: string): Promise<{ score: number; passed: number; total: number }> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Sign in first.')
  const res = await fetch('/api/run-code', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ submission_id: submissionId }),
  })
  const body = (await res.json().catch(() => null)) as ({ score: number; passed: number; total: number } & { error?: string }) | null
  if (!res.ok || !body) throw new Error(body?.error ?? 'The code runner is not available.')
  return body
}
