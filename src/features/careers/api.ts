import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth } from '@/auth/useAuth'
import { supabase } from '@/lib/supabase'

export function useOpportunities() {
  return useQuery({
    queryKey: ['careers', 'opportunities'],
    queryFn: async () => {
      const { data, error } = await supabase.from('opportunities').select('*').eq('is_open', true).order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useMyApplications() {
  const { session } = useAuth()
  const me = session?.user.id
  return useQuery({
    queryKey: ['careers', 'applications', me],
    enabled: Boolean(me),
    queryFn: async () => {
      const { data, error } = await supabase.from('applications').select('*').eq('user_id', me!)
      if (error) throw error
      return data
    },
  })
}

export function useApply() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (opportunityId: string) => {
      const { error } = await supabase.from('applications').insert({ opportunity_id: opportunityId })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success('Application sent with your portfolio link')
      qc.invalidateQueries({ queryKey: ['careers'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useWithdraw() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (applicationId: string) => {
      const { error } = await supabase.from('applications').update({ status: 'withdrawn' }).eq('id', applicationId)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['careers'] }),
    onError: (e: Error) => toast.error(e.message),
  })
}
