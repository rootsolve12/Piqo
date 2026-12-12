import { useFeature } from '@/features/platform/api'
import { useMyJudging } from '@/features/evaluate/api'
import {
  Bank,
  BookmarkSimple,
  Briefcase,
  ChalkboardTeacher,
  Broadcast,
  Buildings,
  CalendarBlank,
  CalendarDots,
  ChartBar,
  ChatsCircle,
  ClipboardText,
  Compass,
  FileText,
  Flag,
  FolderSimple,
  GearSix,
  GraduationCap,
  IdentificationCard,
  Lifebuoy,
  Medal,
  Megaphone,
  Path,
  PlusCircle,
  Pulse,
  Scroll,
  SealCheck,
  SquaresFour,
  Stack,
  Stamp,
  SunHorizon,
  ToggleRight,
  Tray,
  Trophy,
  Users,
  UsersThree,
} from '@phosphor-icons/react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/auth/useAuth'
import { useNotifications } from '@/features/notifications/api'
import { supabase } from '@/lib/supabase'
import { AppShell, type NavSection } from './AppShell'

/** Four always-visible places. Everything else is one click away under a folded heading (fewer choices, faster decisions). */
function discoverNav(unread: number): NavSection {
  return {
    items: [
      { to: '/home', label: 'Today', icon: SunHorizon },
      { to: '/explore', label: 'Opportunity Radar', icon: Compass },
      { to: '/journey', label: 'My Journey', icon: Path },
      { to: '/inbox', label: 'Inbox', icon: Tray, count: unread },
    ],
  }
}

const myWorkNav: NavSection = {
  title: 'My work',
  collapsed: true,
  items: [
    { to: '/calendar', label: 'Calendar', icon: CalendarBlank },
    { to: '/saved', label: 'Saved', icon: BookmarkSimple },
    { to: '/teams', label: 'Teams', icon: Users },
    { to: '/projects', label: 'Project Studio', icon: FolderSimple },
    { to: '/live', label: 'Live Arena', icon: Broadcast },
    { to: '/mentors', label: 'Mentors', icon: ChalkboardTeacher },
  ],
}

function communityNav(circles: boolean): NavSection {
  return {
    title: 'Community',
    collapsed: true,
    items: [
      { to: '/people', label: 'People', icon: UsersThree },
      ...(circles ? [{ to: '/circles', label: 'Campus Circles', icon: ChatsCircle }] : []),
      { to: '/support', label: 'Help & support', icon: Lifebuoy },
    ],
  }
}

function growthNav(careers: boolean): NavSection {
  return {
    title: 'Growth',
    collapsed: true,
    items: [
      { to: '/profile', label: 'My profile', icon: SealCheck },
      { to: '/certificates', label: 'Certificates', icon: Medal },
      { to: '/achievements', label: 'Achievements', icon: Trophy },
      { to: '/portfolio', label: 'Portfolio', icon: IdentificationCard },
      ...(careers ? [{ to: '/careers', label: 'Career Bridge', icon: Briefcase }] : []),
    ],
  }
}

const organizerLinkNav: NavSection = {
  title: 'Organize',
  items: [{ to: '/organizer', label: 'Organizer workspace', icon: SquaresFour }],
}

const getInvolvedNav: NavSection = {
  title: 'Get involved',
  collapsed: true,
  items: [
    { to: '/become-organizer', label: 'Become an organizer', icon: Megaphone },
    { to: '/represent-college', label: 'Represent your college', icon: Buildings },
  ],
}

function useMyCollege() {
  const { profile } = useAuth()
  const id = profile?.college_id
  return useQuery({
    queryKey: ['college', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data, error } = await supabase.from('colleges').select('*').eq('id', id!).single()
      if (error) throw error
      return data
    },
  })
}

/** The workspace card under the wordmark: which college this area works for. */
function WorkspaceCard({ sub, color }: { sub: string; color: string }) {
  const college = useMyCollege()
  const name = college.data?.name ?? 'Your college'
  const short = name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
  return (
    <div className="mb-1 flex items-center gap-2.5 rounded-lg border border-border px-2.5 py-2">
      <span
        aria-hidden
        style={{ background: color }}
        className="flex size-[26px] shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white"
      >
        {short || 'O'}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-[13px] font-semibold">{name}</span>
        <span className="truncate text-xs text-muted-foreground">{sub}</span>
      </span>
    </div>
  )
}

/** The student area. Organizers and college admins also see it for their own student pages, with a link to the organizer workspace. */
export function StudentShell() {
  const { profile } = useAuth()
  const canOrganize = profile?.role === 'organizer' || profile?.role === 'college_admin'
  const unread = useNotifications().data?.filter((n) => !n.read_at).length ?? 0
  const community = communityNav(useFeature('circles'))
  const growth = growthNav(useFeature('careers'))
  const judging = useMyJudging().data
  const evaluateNav: NavSection[] = judging?.length
    ? [{ title: 'Evaluate', items: [{ to: '/evaluate', label: 'Evaluator desk', icon: ClipboardText, count: judging.filter((j) => j.status === 'invited').length }] }]
    : []
  return (
    <AppShell
      shell="student"
      areaLabel="Student"
      sections={
        canOrganize
          ? [discoverNav(unread), organizerLinkNav, ...evaluateNav, myWorkNav, growth, community]
          : [discoverNav(unread), ...evaluateNav, myWorkNav, growth, community, getInvolvedNav]
      }
    />
  )
}

/** The organizer workspace: the same quiet staff look as the college area, with navigation for running events only. */
export function OrganizerShell() {
  const judging = useMyJudging().data
  const unread = useNotifications().data?.filter((n) => !n.read_at).length ?? 0
  const evaluate: NavSection[] = judging?.length
    ? [{ title: 'Judging', items: [{ to: '/evaluate', label: 'Evaluator desk', icon: ClipboardText, count: judging.filter((j) => j.status === 'invited').length }] }]
    : []
  return (
    <AppShell
      shell="organizer"
      areaLabel="Organizer"
      workspace={<WorkspaceCard sub="Organizer workspace" color="#0C8A7B" />}
      sections={[
        {
          items: [
            { to: '/organizer', label: 'Command Centre', icon: SquaresFour, end: true },
            { to: '/organizer/events/new', label: 'Create event', icon: PlusCircle },
            { to: '/organizer/opportunities', label: 'Sponsor Studio', icon: Briefcase },
            { to: '/organizer/mentor-queue', label: 'Mentor queue', icon: ChalkboardTeacher },
          ],
        },
        ...evaluate,
        {
          title: 'Account',
          items: [
            { to: '/inbox', label: 'Inbox', icon: Tray, count: unread },
            { to: '/support', label: 'Help & support', icon: Lifebuoy },
          ],
        },
        {
          title: 'Student area',
          items: [
            { to: '/home', label: 'Back to student home', icon: SunHorizon },
            { to: '/explore', label: 'Browse events', icon: Compass },
          ],
        },
      ]}
    />
  )
}

export function CollegeAdminShell() {
  return (
    <AppShell
      shell="college"
      areaLabel="Institution"
      workspace={<WorkspaceCard sub="Institution workspace" color="#0C8A7B" />}
      sections={[
        {
          items: [
            { to: '/college', label: 'Dashboard', icon: SquaresFour, end: true },
            { to: '/college/events', label: 'Approvals', icon: Stamp },
            { to: '/college/requests', label: 'Organizer requests', icon: ClipboardText },
            { to: '/college/organizers', label: 'Organizers', icon: Users },
            { to: '/college/mentor-queue', label: 'Mentor queue', icon: ChalkboardTeacher },
            { to: '/college/students', label: 'Students', icon: GraduationCap },
            { to: '/college/departments', label: 'Departments', icon: Stack },
            { to: '/college/achievements', label: 'Achievements', icon: Trophy },
            { to: '/college/reports', label: 'Reports', icon: FileText },
            { to: '/verify', label: 'Verify a credential', icon: SealCheck },
          ],
        },
        { title: 'Institution', items: [{ to: '/college/settings', label: 'Profile & settings', icon: GearSix }, { to: '/college/support', label: 'Help & support', icon: Lifebuoy }] },
        { title: 'Organize', items: [{ to: '/organizer', label: 'Host an event', icon: CalendarDots }] },
      ]}
    />
  )
}

export function SuperAdminShell() {
  return (
    <AppShell
      shell="admin"
      areaLabel="Admin"
      workspace={
        <div className="mb-1 flex items-center gap-2 rounded-lg border border-border px-2.5 py-2">
          <span className="size-2 rounded-full bg-[#4ade80]" aria-hidden />
          <span className="flex-1 text-[13px]">Platform admin</span>
          <span className="font-mono text-xs text-muted-foreground">prod</span>
        </div>
      }
      sections={[
        {
          items: [
            { to: '/admin', label: 'Command Centre', icon: SquaresFour, end: true },
            { to: '/admin/college-requests', label: 'Approval Queue', icon: Stamp },
          ],
        },
        {
          title: 'Governance',
          items: [
            { to: '/admin/colleges', label: 'Colleges', icon: Bank },
            { to: '/admin/moderation', label: 'Event Moderation', icon: Flag },
            { to: '/admin/audit-log', label: 'Audit Logs', icon: Scroll },
            { to: '/admin/users', label: 'Users & roles', icon: Users },
          ],
        },
        {
          title: 'Platform',
          items: [
            { to: '/admin/analytics', label: 'Analytics', icon: ChartBar },
            { to: '/admin/platform', label: 'Platform controls', icon: ToggleRight },
            { to: '/admin/health', label: 'System health', icon: Pulse },
            { to: '/admin/support', label: 'Support', icon: Lifebuoy },
          ],
        },
      ]}
    />
  )
}
