import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import type { AiGradingMode, RubricCriterion } from '@/lib/database.types'

export const AI_MODE_LABEL: Record<AiGradingMode, { title: string; body: string }> = {
  off: { title: 'Off', body: 'Evaluators score every entry by hand.' },
  suggest: { title: 'Suggest', body: 'The model marks an entry and fills the evaluator’s draft. The evaluator reviews it and submits.' },
  auto: { title: 'Automatic', body: 'The model’s marks are submitted as the evaluator’s evaluation, labelled AI-assisted. Evaluators can still edit them until results are published.' },
}

export function useSetAiMode(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (mode: AiGradingMode) => {
      const { error } = await supabase.from('events').update({ ai_grading: mode }).eq('id', eventId)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success('AI checking setting saved')
      void qc.invalidateQueries({ queryKey: ['event', eventId] })
      void qc.invalidateQueries({ queryKey: ['evaluate'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

/** The marking criteria and plain-language guidance for one round. */
export function useSaveCriteria(roundId: string, eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { rubric: RubricCriterion[]; guidance: string }) => {
      const { error } = await supabase.from('rounds').update({ rubric: v.rubric, ai_guidance: v.guidance.trim() || null }).eq('id', roundId)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success('Marking criteria saved')
      void qc.invalidateQueries({ queryKey: ['rounds', eventId] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
