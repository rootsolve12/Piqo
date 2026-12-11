import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth } from '@/auth/useAuth'
import type { ApplicationStatus, OpportunityKind } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'

export type OpportunityDraft = {
  title: string
  company: string
  location: string
  kind: OpportunityKind
  duration: string
  compensation: string
  description: string
  skills: string
}

/** Roles I posted, each with its applicants. */
export function useMyOpportunities() {
  const { session } = useAuth()
  const me = session?.user.id
  return useQuery({
    queryKey: ['organizer', 'opportunities', me],
    enabled: Boolean(me),
    queryFn: async () => {
      const { data: roles, error } = await supabase.from('opportunities').select('*').eq('posted_by', me!).order('created_at', { ascending: false })
      if (error) throw error
      if (!roles.length) return []
      const { data: apps, error: e2 } = await supabase.from('applications').select('*').in('opportunity_id', roles.map((r) => r.id))
      if (e2) throw e2
      const ids = [...new Set(apps.map((a) => a.user_id))]
      const { data: people, error: e3 } = ids.length ? await supabase.from('profiles').select('id, full_name, headline, skills').in('id', ids) : { data: [], error: null }
      if (e3) throw e3
      return roles.map((r) => ({
        ...r,
        applicants: apps
          .filter((a) => a.opportunity_id === r.id && a.status !== 'withdrawn')
          .map((a) => ({ ...a, person: people.find((p) => p.id === a.user_id) })),
      }))
    },
  })
}

export function usePostOpportunity() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (d: OpportunityDraft) => {
      const { error } = await supabase.from('opportunities').insert({
        title: d.title.trim(),
        company: d.company.trim(),
        location: d.location.trim() || null,
        kind: d.kind,
        duration: d.duration.trim() || null,
        compensation: d.compensation.trim() || null,
        description: d.description.trim() || null,
        skills: [...new Set(d.skills.split(',').map((s) => s.trim()).filter(Boolean))].slice(0, 12),
      })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['organizer', 'opportunities'] }),
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useSetOpen() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { id: string; open: boolean }) => {
      const { error } = await supabase.from('opportunities').update({ is_open: v.open }).eq('id', v.id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['organizer', 'opportunities'] }),
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useSetApplicationStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { id: string; status: ApplicationStatus }) => {
      const { error } = await supabase.from('applications').update({ status: v.status }).eq('id', v.id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['organizer', 'opportunities'] }),
    onError: (e: Error) => toast.error(e.message),
  })
}
