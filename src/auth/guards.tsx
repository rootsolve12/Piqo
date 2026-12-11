import { Navigate, Outlet, useLocation } from 'react-router'
import type { AppRole } from '@/lib/database.types'
import { canAccess, homePathFor } from '@/lib/roles'
import { useAuth } from './useAuth'

function FullPageSpinner() {
  return (
    <div role="status" aria-label="Loading" className="flex min-h-screen items-center justify-center">
      <span className="size-8 animate-spin rounded-full border-4 border-primary-soft border-t-primary" />
    </div>
  )
}

/** Signed in, onboarded, and (optionally) holding one of the given roles. */
export function RequireRole({ roles }: { roles?: readonly AppRole[] }) {
  const { session, initializing, profile, profileLoading } = useAuth()
  const location = useLocation()

  if (initializing || profileLoading) return <FullPageSpinner />
  if (!session) return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />
  if (!profile?.onboarded_at) return <Navigate to="/onboarding" replace />
  if (roles && !canAccess(profile.role, roles)) return <Navigate to={homePathFor(profile)} replace />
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
