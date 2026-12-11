import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth } from '@/auth/useAuth'
import type { Profile } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'

export function useMyCertificates() {
  const { session } = useAuth()
  const userId = session?.user.id
  return useQuery({
    queryKey: ['certificates', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('certificates')
        .select('*')
        .eq('user_id', userId!)
        .order('issued_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export async function openCertificateFile(path: string) {
  const { data, error } = await supabase.storage.from('certificates').createSignedUrl(path, 60)
  if (error) {
    toast.error(error.message)
    return
  }
  window.open(data.signedUrl, '_blank', 'noopener')
}

export function useVerifyCertificate(code: string | undefined) {
  return useQuery({
    queryKey: ['verify', code],
    enabled: Boolean(code),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('verify_certificate', { p_code: code! })
      if (error) throw error
      return data[0] ?? null
    },
  })
}

export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ['profile-public', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', userId!).maybeSingle()
      if (error) throw error
      return data
    },
  })
}

export function usePortfolio(userId: string | undefined) {
  return useQuery({
    queryKey: ['portfolio', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('portfolio', { p_user: userId! })
      if (error) throw error
      return data
    },
  })
}

export function useUpdateProfile() {
  const { session, refreshProfile } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (patch: Partial<Pick<Profile, 'full_name' | 'headline' | 'bio' | 'skills' | 'avatar_url'>>) => {
      const { error } = await supabase.from('profiles').update(patch).eq('id', session!.user.id)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success('Profile saved')
      void refreshProfile()
      void queryClient.invalidateQueries({ queryKey: ['profile-public'] })
    },
    onError: (e) => toast.error(e.message),
  })
}

export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `${userId}/avatar-${Date.now()}.${ext}`
  const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true, contentType: file.type })
  if (error) throw error
  return supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl
}
