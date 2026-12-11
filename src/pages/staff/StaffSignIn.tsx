import { ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { toast } from 'sonner'
import { authMessage } from '@/auth/errors'
import { startEnrol, useAssurance, useRefreshAssurance, verifyCode } from '@/auth/mfa'
import { signInWithGoogle } from '@/auth/oauth'
import { useAuth } from '@/auth/useAuth'
import { Button } from '@/components/ui/button'
import { FieldError, Input, Label } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { homePathFor } from '@/lib/roles'
import { supabase } from '@/lib/supabase'
import { AuthLayout, GoogleIcon } from '@/pages/public/AuthLayout'

const STAFF = ['organizer', 'college_admin', 'super_admin']

/** Keeps this page out of search results. */
function useNoIndex() {
  useEffect(() => {
    const meta = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex,nofollow' })
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])
}

function CodeForm({ factorId, onDone, label }: { factorId: string; onDone: () => void; label: string }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  return (
    <form
      className="grid gap-3"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault()
        const token = code.replace(/\s/g, '')
        if (!/^\d{6}$/.test(token)) return setError('Enter the 6-digit code from your authenticator app')
        setBusy(true)
        setError(undefined)
        try {
          await verifyCode(factorId, token)
          onDone()
        } catch (err) {
          setError(err instanceof Error ? authMessage(err) : 'That code did not work')
        } finally {
          setBusy(false)
        }
      }}
    >
      <Label htmlFor="code">Authenticator code</Label>
      <Input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="123456" value={code} onChange={(e) => setCode(e.target.value)} aria-invalid={Boolean(error)} />
      <FieldError message={error} />
      <Button type="submit" disabled={busy}>
        {busy ? 'Checking…' : label}
      </Button>
    </form>
  )
}

function Enrol({ onDone }: { onDone: () => void }) {
  const [setup, setSetup] = useState<{ factorId: string; qr: string; secret: string } | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    startEnrol()
      .then((s) => live && setSetup(s))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [])
  if (failed) return <p className="text-sm text-danger">We couldn’t start setup. Refresh the page and try again.</p>
  if (!setup) return <Skeleton className="h-56 w-full" />
  return (
    <div className="grid gap-4">
      <ol className="grid gap-1 text-sm text-text-2">
        <li>1. Open an authenticator app such as Google Authenticator or Authy.</li>
        <li>2. Scan this code, or type the key below into the app.</li>
        <li>3. Enter the 6-digit code it shows.</li>
      </ol>
      <img src={setup.qr} alt="Authenticator setup code" className="mx-auto size-44 rounded-lg border border-border bg-white p-2" />
      <p className="text-center font-mono text-xs break-all text-muted-foreground">{setup.secret}</p>
      <CodeForm factorId={setup.factorId} onDone={onDone} label="Turn on two-step sign-in" />
    </div>
  )
}

/** Staff sign-in. Password or Google first, then an authenticator code. The student pages never link here. */
export function StaffSignIn() {
  useNoIndex()
  const { session, initializing, profile, profileLoading, signOut } = useAuth()
  const assurance = useAssurance(true)
  const refresh = useRefreshAssurance()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  if (initializing || (session && (profileLoading || assurance.isPending))) {
    return (
      <AuthLayout title="Staff sign-in" subtitle="One moment.">
        <Skeleton className="h-32 w-full" />
      </AuthLayout>
    )
  }

  if (!session) {
    return (
      <AuthLayout title="Staff sign-in" subtitle="For Orin organizers, college admins and platform admins.">
        <Button variant="secondary" className="w-full" onClick={() => void signInWithGoogle('/staff')}>
          <GoogleIcon /> Continue with Google
        </Button>
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
        </div>
        <form
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault()
            setBusy(true)
            const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
            setBusy(false)
            if (error) toast.error(authMessage(error))
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <Button type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Continue'}
          </Button>
        </form>
      </AuthLayout>
    )
  }

  if (!profile || !STAFF.includes(profile.role)) {
    return (
      <AuthLayout title="No staff access" subtitle="This account isn’t an organizer, college admin or platform admin.">
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to={homePathFor(profile)}>Go to my home</Link>
          </Button>
          <Button variant="secondary" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      </AuthLayout>
    )
  }

  if (assurance.data?.passed) return <Navigate to={homePathFor(profile)} replace />

  const done = () => {
    void refresh()
  }
  return (
    <AuthLayout
      title={assurance.data?.factorId ? 'Enter your code' : 'Set up two-step sign-in'}
      subtitle={assurance.data?.factorId ? 'Open your authenticator app and enter the 6-digit code.' : 'Staff accounts need an authenticator app. It takes a minute.'}
    >
      <div className="mb-4 flex items-center gap-2 text-sm text-text-2">
        <ShieldCheck className="size-4 text-success" aria-hidden /> Signed in as {session.user.email}
      </div>
      {assurance.data?.factorId ? <CodeForm factorId={assurance.data.factorId} onDone={done} label="Verify" /> : <Enrol onDone={done} />}
      <button type="button" className="mt-5 text-sm text-muted-foreground hover:underline" onClick={() => void signOut()}>
        Use a different account
      </button>
    </AuthLayout>
  )
}
