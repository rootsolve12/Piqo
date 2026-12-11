import {
  Award,
  Building2,
  CalendarDays,
  ClipboardCheck,
  Compass,
  Flag,
  Home,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  PlusCircle,
  ScrollText,
  UserCircle,
  Users,
} from 'lucide-react'
import { useAuth } from '@/auth/useAuth'
import { AppShell, type NavSection } from './AppShell'

const studentNav: NavSection = {
  items: [
    { to: '/home', label: 'Home', icon: Home },
    { to: '/explore', label: 'Explore', icon: Compass },
    { to: '/calendar', label: 'Calendar', icon: CalendarDays },
    { to: '/certificates', label: 'Certificates', icon: Award },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ],
}

const organizerNav: NavSection = {
  title: 'Organize',
  items: [
    { to: '/organizer', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/organizer/events/new', label: 'Create event', icon: PlusCircle },
  ],
}

const getInvolvedNav: NavSection = {
  title: 'Get involved',
  items: [
    { to: '/become-organizer', label: 'Become an organizer', icon: Megaphone },
    { to: '/represent-college', label: 'Represent your college', icon: Building2 },
  ],
}

/** Students and organizers share one shell; organizers get an extra section. */
export function StudentShell() {
  const { profile } = useAuth()
  const canOrganize = profile?.role === 'organizer' || profile?.role === 'college_admin'
  return (
    <AppShell
      shell="student"
      areaLabel={canOrganize ? 'Organizer' : 'Student'}
      sections={canOrganize ? [studentNav, organizerNav] : [studentNav, getInvolvedNav]}
    />
  )
}

export function CollegeAdminShell() {
  return (
    <AppShell
      shell="college"
      areaLabel="College admin"
      sections={[
        {
          items: [
            { to: '/college', label: 'Dashboard', icon: LayoutDashboard, end: true },
            { to: '/college/requests', label: 'Organizer requests', icon: ClipboardCheck },
            { to: '/college/organizers', label: 'Organizers', icon: Users },
            { to: '/college/events', label: 'Events', icon: ListChecks },
          ],
        },
        { title: 'Organize', items: [{ to: '/organizer', label: 'Host an event', icon: PlusCircle }] },
      ]}
    />
  )
}

export function SuperAdminShell() {
  return (
    <AppShell
      shell="admin"
      areaLabel="Super admin"
      sections={[
        {
          items: [
            { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
            { to: '/admin/college-requests', label: 'College requests', icon: ClipboardCheck },
            { to: '/admin/colleges', label: 'Colleges', icon: Building2 },
            { to: '/admin/moderation', label: 'Moderation', icon: Flag },
            { to: '/admin/audit-log', label: 'Audit log', icon: ScrollText },
          ],
        },
      ]}
    />
  )
}
