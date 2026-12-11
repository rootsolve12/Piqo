import { Building2 } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'

export function AdminDashboard() {
  return (
    <>
      <PageHeader title="Platform dashboard" description="Every college, event and privileged action on Orin." />
      <EmptyState
        icon={Building2}
        title="Approve college admin requests to bring the first colleges onto Orin."
        action={
          <Button asChild size="sm">
            <Link to="/admin/college-requests">College requests</Link>
          </Button>
        }
      />
    </>
  )
}
