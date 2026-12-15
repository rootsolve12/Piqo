import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'

/** Change when a round starts or ends. Used for "Start now" and "End now". */
export function useSetRoundWindow(roundId: string, eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (patch: { starts_at?: string | null; ends_at?: string | null }) => {
      const { error } = await supabase.from('rounds').update(patch).eq('id', roundId)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success('Round updated')
      void qc.invalidateQueries({ queryKey: ['rounds', eventId] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

/** Save how a round decides who goes through: a pass mark, a top-N limit, or both. */
export function useSaveThresholds(roundId: string, eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (patch: { pass_score: number | null; cutoff: number | null }) => {
      const { error } = await supabase.from('rounds').update(patch).eq('id', roundId)
      if (error) throw error
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['rounds', eventId] }),
    onError: (e: Error) => toast.error(e.message),
  })
}
