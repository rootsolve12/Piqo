import { ClipboardCheck } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'

export function CollegeDashboard() {
  return (
    <>
      <PageHeader title="College dashboard" description="Events hosted at your college, organizers and approvals." />
      <EmptyState
        icon={ClipboardCheck}
        title="Start by reviewing organizer requests from clubs and departments."
        action={
          <Button asChild size="sm">
            <Link to="/college/requests">Organizer requests</Link>
          </Button>
        }
      />
    </>
  )
}
