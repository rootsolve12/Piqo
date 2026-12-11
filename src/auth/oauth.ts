import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { appUrl } from '@/lib/appUrl'

export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: appUrl('/sign-in') },
  })
  if (error) toast.error(error.message)
}
