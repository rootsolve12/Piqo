import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import type { AppRole } from '@/lib/database.types'
import { canAccess, homePathFor } from '@/lib/roles'
import { useAssurance } from './mfa'
import { usePlatformStatus } from '@/features/platform/api'
import { AccountSuspended, Maintenance } from '@/pages/system/SystemStates'
import { useAuth } from './useAuth'

function FullPageSpinner() {
  return (
    <div role="status" aria-label="Loading" className="flex min-h-screen items-center justify-center">
      <span className="size-8 animate-spin rounded-full border-4 border-primary-soft border-t-primary" />
    </div>
  )
}

/** Atlas SYS-07W: you are signed in, but this area is for another role. */
export function PermissionDenied({ home }: { home: string }) {
  return (
    <div data-shell="student" className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background p-6 text-center">
      <p className="text-5xl font-semibold text-primary">403</p>
      <h1 className="text-xl font-semibold">You don’t have access to this page</h1>
      <p className="max-w-sm text-muted-foreground">This area is for a different role. If you think that is a mistake, ask your college admin or contact support.</p>
      <Button asChild>
        <Link to={home}>Back to my home</Link>
      </Button>
    </div>
  )
}

/** Signed in, onboarded, and (optionally) holding one of the given roles. */
export function RequireRole({ roles, staff = false }: { roles?: readonly AppRole[]; staff?: boolean }) {
  const { session, initializing, profile, profileLoading } = useAuth()
  const location = useLocation()
  const status = usePlatformStatus()
  // Staff areas need an authenticator code once a super admin has switched the rule on. The database enforces it too.
  const needsCode = staff && status.data?.require_staff_mfa === true
  const assurance = useAssurance(needsCode)

  if (initializing || profileLoading || (needsCode && session && assurance.isPending)) return <FullPageSpinner />
  if (!session) return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />
  if (!profile?.onboarded_at) return <Navigate to="/onboarding" replace />
  if (profile.suspended_at) return <AccountSuspended />
  if (status.data?.maintenance && profile.role !== 'super_admin') return <Maintenance />
  if (roles && !canAccess(profile.role, roles)) return <PermissionDenied home={homePathFor(profile)} />
  if (needsCode && !assurance.data?.passed) return <Navigate to="/staff" replace />
  return <Outlet />
}

/** Signed in but not yet onboarded. */
export function RequireOnboarding() {
  const { session, initializing, profile, profileLoading } = useAuth()
  if (initializing || profileLoading) return <FullPageSpinner />
  if (!session) return <Navigate to="/sign-in" replace />
  if (profile?.onboarded_at) return <Navigate to={homePathFor(profile)} replace />
  return <Outlet />
}

/** Sign-in and sign-up pages: send signed-in people to their home. */
export function RedirectIfSignedIn() {
  const { session, initializing, profile, profileLoading } = useAuth()
  if (initializing || (session && profileLoading)) return <FullPageSpinner />
  if (session) return <Navigate to={homePathFor(profile)} replace />
  return <Outlet />
}
