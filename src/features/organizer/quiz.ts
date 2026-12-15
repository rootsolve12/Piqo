import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'

export function useQuizQuestions(roundId: string) {
  return useQuery({
    queryKey: ['organizer', 'quiz-questions', roundId],
    queryFn: async () => {
      const { data, error } = await supabase.from('quiz_questions').select('*').eq('round_id', roundId).order('position')
      if (error) throw error
      return data
    },
  })
}

export type QuestionDraft = { id?: string; prompt: string; options: string[]; correct_index: number; marks: number }

export function useSaveQuestion(roundId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ draft, position }: { draft: QuestionDraft; position: number }) => {
      const row = { prompt: draft.prompt.trim(), options: draft.options.map((o) => o.trim()), correct_index: draft.correct_index, marks: draft.marks }
      const { error } = draft.id
        ? await supabase.from('quiz_questions').update(row).eq('id', draft.id)
        : await supabase.from('quiz_questions').insert({ ...row, round_id: roundId, position })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['organizer', 'quiz-questions', roundId] }),
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteQuestion(roundId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('quiz_questions').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['organizer', 'quiz-questions', roundId] }),
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useSetQuizSettings(roundId: string, eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { minutes: number | null; pick: number | null; maxExits: number }) => {
      const { error } = await supabase.from('rounds').update({ quiz_minutes: v.minutes, quiz_pick: v.pick, quiz_max_exits: v.maxExits }).eq('id', roundId)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success('Quiz settings saved')
      void qc.invalidateQueries({ queryKey: ['rounds', eventId] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

/** Attempts for a quiz round with each entrant's name, best first. */
export function useQuizAttempts(roundId: string) {
  return useQuery({
    queryKey: ['organizer', 'quiz-attempts', roundId],
    queryFn: async () => {
      const { data, error } = await supabase.from('quiz_attempts').select('*').eq('round_id', roundId)
      if (error) throw error
      return data
    },
  })
}

/** Add many questions at once (from a file or pasted text), after the ones already there. */
export function useImportQuestions(roundId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { drafts: QuestionDraft[]; startAt: number }) => {
      const rows = v.drafts.map((d, i) => ({ round_id: roundId, position: v.startAt + i, prompt: d.prompt, options: d.options, correct_index: d.correct_index, marks: d.marks }))
      const { error } = await supabase.from('quiz_questions').insert(rows)
      if (error) throw error
      return rows.length
    },
    onSuccess: (n) => {
      toast.success(`${n} ${n === 1 ? 'question' : 'questions'} added`)
      void qc.invalidateQueries({ queryKey: ['organizer', 'quiz-questions', roundId] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export type ExtractedQuestionDraft = QuestionDraft & { from_file: boolean }

/** Ask the free AI model (on the site's Worker) to read the questions out of an uploaded PDF, Word, PowerPoint or text file. */
export async function extractQuestions(roundId: string, file: File): Promise<{ questions: ExtractedQuestionDraft[]; skipped: number }> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Sign in first.')
  const body = new FormData()
  body.append('round_id', roundId)
  body.append('file', file)
  const res = await fetch('/api/quiz-extract', { method: 'POST', headers: { authorization: `Bearer ${token}` }, body })
  const json = (await res.json().catch(() => null)) as { questions?: (QuestionDraft & { from_file: boolean })[]; skipped_parts?: number; error?: string } | null
  if (!res.ok || !json?.questions) throw new Error(json?.error ?? 'Reading the file is not available here yet.')
  return { questions: json.questions.map((q) => ({ ...q, marks: 1 })), skipped: json.skipped_parts ?? 0 }
}
