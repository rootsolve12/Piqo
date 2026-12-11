import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/auth/useAuth'
import { supabase } from '@/lib/supabase'

/** Whether this session has passed an authenticator code (aal2) and whether the account has one set up. */
export function useAssurance(enabled = true) {
  const { session } = useAuth()
  const userId = session?.user.id
  return useQuery({
    queryKey: ['mfa', userId],
    enabled: enabled && Boolean(userId),
    staleTime: 10_000,
    queryFn: async () => {
      const [aal, factors] = await Promise.all([supabase.auth.mfa.getAuthenticatorAssuranceLevel(), supabase.auth.mfa.listFactors()])
      if (aal.error) throw aal.error
      if (factors.error) throw factors.error
      const verified = factors.data.totp.find((f) => f.status === 'verified') ?? null
      return { passed: aal.data.currentLevel === 'aal2', factorId: verified?.id ?? null }
    },
  })
}

export function useRefreshAssurance() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: ['mfa'] })
}

/** Starts setting up an authenticator app. Clears out an abandoned, never-confirmed attempt first. */
export async function startEnrol() {
  const { data: list } = await supabase.auth.mfa.listFactors()
  for (const f of list?.all ?? []) if (f.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: f.id })
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Orin staff' })
  if (error) throw error
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret }
}

/** Checks a 6-digit code for a factor. On success the session becomes aal2. */
export async function verifyCode(factorId: string, code: string) {
  const challenge = await supabase.auth.mfa.challenge({ factorId })
  if (challenge.error) throw challenge.error
  const { error } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.data.id, code })
  if (error) throw error
}
