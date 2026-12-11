import { CalendarClock, Clock, Compass, Eye, Ticket } from 'lucide-react'
import { Link } from 'react-router'
import { useAuth } from '@/auth/useAuth'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const exploreAction = (
  <Button asChild size="sm">
    <Link to="/explore">Explore events</Link>
  </Button>
)

export function StudentHome() {
  const { profile } = useAuth()
  const firstName = profile?.full_name.split(' ')[0]
  return (
    <>
      <PageHeader
        title={firstName ? `Hi, ${firstName}` : 'Home'}
        description="Your registrations, saved events and what’s due next."
        actions={
          <Button asChild variant="secondary">
            <Link to="/explore">
              <Compass /> Explore
            </Link>
          </Button>
        }
      />
      <Tabs defaultValue="registrations">
        <TabsList>
          <TabsTrigger value="registrations">Registrations</TabsTrigger>
          <TabsTrigger value="watchlist">Watchlist</TabsTrigger>
          <TabsTrigger value="recent">Recently viewed</TabsTrigger>
          <TabsTrigger value="rounds">My rounds</TabsTrigger>
        </TabsList>
        <TabsContent value="registrations">
          <EmptyState icon={Ticket} title="You haven’t registered for any events yet." action={exploreAction} />
        </TabsContent>
        <TabsContent value="watchlist">
          <EmptyState icon={Eye} title="Save events to your watchlist to keep an eye on them." action={exploreAction} />
        </TabsContent>
        <TabsContent value="recent">
          <EmptyState icon={Clock} title="Events you open will show up here." action={exploreAction} />
        </TabsContent>
        <TabsContent value="rounds">
          <EmptyState icon={CalendarClock} title="Once you’re in an event, upcoming rounds and deadlines appear here." />
        </TabsContent>
      </Tabs>
    </>
  )
}
