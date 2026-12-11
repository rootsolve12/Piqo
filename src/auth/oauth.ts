import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'

export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/sign-in` },
  })
  if (error) toast.error(error.message)
}
