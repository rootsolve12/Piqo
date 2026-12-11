import { Lock, Share2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '@/auth/useAuth'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { PortfolioView } from '@/features/profile/PortfolioView'
import { recordPortfolioView, usePublicPortfolio } from '@/features/profile/api'
import { usePageCrumb } from '@/layouts/crumbs'

/** Public portfolio (atlas PUB-20W). */
export function PublicPortfolio() {
  const { userId } = useParams()
  const { session } = useAuth()
  const portfolio = usePublicPortfolio(userId)
  const p = portfolio.data
  usePageCrumb(p?.full_name || 'Portfolio')
  const counted = useRef<string | null>(null)

  useEffect(() => {
    if (p && userId && counted.current !== userId) {
      counted.current = userId
      void recordPortfolioView(userId)
    }
  }, [p, userId])

  if (portfolio.isPending) return <Skeleton className="mx-auto h-[520px] w-full max-w-[1100px]" />
  if (!p)
    return (
      <EmptyState
        icon={Lock}
        title="This portfolio isn’t available"
        body={session ? 'Its owner has made it private.' : 'It may be visible only to Orin members. Sign in to see it.'}
        action={
          session ? undefined : (
            <Button asChild>
              <Link to="/sign-in">Sign in</Link>
            </Button>
          )
        }
      />
    )

  const share = async () => {
    const url = window.location.href
    if (navigator.share) await navigator.share({ title: `${p.full_name} on Orin`, url }).catch(() => undefined)
    else {
      await navigator.clipboard.writeText(url)
      toast.success('Link copied')
    }
  }

  const isSelf = session?.user.id === p.user_id
  return (
    <div className="mx-auto w-full max-w-[1100px]">
      <PortfolioView
        data={p}
        action={
          <div className="flex gap-2 pb-1">
            <Button variant="secondary" onClick={() => void share()}>
              <Share2 /> Share
            </Button>
            {isSelf && (
              <Button asChild>
                <Link to="/portfolio/edit">Edit</Link>
              </Button>
            )}
          </div>
        }
      />
    </div>
  )
}

/** Old profile links now open the portfolio. */
export function PeopleRedirect() {
  const { userId } = useParams()
  return <Navigate to={`/p/${userId}`} replace />
}
