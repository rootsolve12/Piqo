import { CalendarPlus, PlusCircle } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'

export function OrganizerOverview() {
  const create = (
    <Button asChild>
      <Link to="/organizer/events/new">
        <PlusCircle /> Create event
      </Link>
    </Button>
  )
  return (
    <>
      <PageHeader title="Organizer overview" description="Your events, approvals and what needs attention." actions={create} />
      <EmptyState icon={CalendarPlus} title="You haven’t created an event yet. Start with a draft; nothing goes live until it’s approved." action={create} />
    </>
  )
}
