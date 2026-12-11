import { createBrowserRouter } from 'react-router'
import { RedirectIfSignedIn, RequireOnboarding, RequireRole } from '@/auth/guards'
import { CollegeAdminShell, StudentShell, SuperAdminShell } from '@/layouts/shells'
import { AREA_ROLES } from '@/lib/roles'
import { AdminDashboard } from '@/pages/admin/AdminDashboard'
import { CollegeDashboard } from '@/pages/college/CollegeDashboard'
import { ComingSoon } from '@/pages/ComingSoon'
import { NotFound } from '@/pages/NotFound'
import { OrganizerOverview } from '@/pages/organizer/OrganizerOverview'
import { Landing } from '@/pages/public/Landing'
import { Onboarding } from '@/pages/public/Onboarding'
import { SignIn } from '@/pages/public/SignIn'
import { SignUp } from '@/pages/public/SignUp'
import { StudentHome } from '@/pages/student/StudentHome'

const soon = (path: string, title: string) => ({ path, element: <ComingSoon title={title} /> })

export const router = createBrowserRouter([
  { path: '/', element: <Landing /> },
  {
    element: <RedirectIfSignedIn />,
    children: [
      { path: '/sign-in', element: <SignIn /> },
      { path: '/sign-up', element: <SignUp /> },
    ],
  },
  { element: <RequireOnboarding />, children: [{ path: '/onboarding', element: <Onboarding /> }] },
  {
    element: <RequireRole roles={AREA_ROLES.student} />,
    children: [
      {
        element: <StudentShell />,
        children: [
          { path: '/home', element: <StudentHome /> },
          soon('/explore', 'Explore'),
          soon('/calendar', 'Calendar'),
          soon('/certificates', 'Certificates'),
          soon('/profile', 'Profile'),
          soon('/become-organizer', 'Become an organizer'),
          soon('/represent-college', 'Represent your college'),
          {
            element: <RequireRole roles={AREA_ROLES.organizer} />,
            children: [
              { path: '/organizer', element: <OrganizerOverview /> },
              soon('/organizer/events/new', 'Create event'),
              soon('/organizer/events/:eventId', 'Event command center'),
            ],
          },
        ],
      },
    ],
  },
  {
    element: <RequireRole roles={AREA_ROLES.college} />,
    children: [
      {
        element: <CollegeAdminShell />,
        children: [
          { path: '/college', element: <CollegeDashboard /> },
          soon('/college/requests', 'Organizer requests'),
          soon('/college/organizers', 'Organizers'),
          soon('/college/events', 'College events'),
        ],
      },
    ],
  },
  {
    element: <RequireRole roles={AREA_ROLES.admin} />,
    children: [
      {
        element: <SuperAdminShell />,
        children: [
          { path: '/admin', element: <AdminDashboard /> },
          soon('/admin/college-requests', 'College admin requests'),
          soon('/admin/colleges', 'Colleges'),
          soon('/admin/moderation', 'Moderation'),
          soon('/admin/audit-log', 'Audit log'),
        ],
      },
    ],
  },
  { path: '*', element: <NotFound /> },
])
