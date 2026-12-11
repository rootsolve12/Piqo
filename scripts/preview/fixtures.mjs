// Sample rows for visual checks only. The app never ships these: the preview script serves them in
// place of Supabase so each page can be screenshotted signed in as any role.
const day = 86400000
const iso = (offsetDays) => new Date(Date.now() + offsetDays * day).toISOString()

export const COLLEGE = '11111111-1111-1111-1111-111111111111'
export const USER = '22222222-2222-2222-2222-222222222222'

export function profile(role) {
  return {
    id: USER, full_name: 'Meera Iyer', avatar_url: null, role, college_id: COLLEGE,
    headline: 'CS undergrad · ML and climate tech', bio: null, skills: ['Python', 'React', 'ML'],
    onboarded_at: iso(-30), created_at: iso(-30), updated_at: iso(-1),
  }
}

const ev = (id, title, status, start, extra = {}) => ({
  id, college_id: COLLEGE, created_by: USER, title, summary: 'Build something that matters in 36 hours.',
  category: 'hackathon', status, mode: 'hybrid', venue: 'Main Auditorium', starts_at: iso(start), ends_at: iso(start + 2),
  registration_opens_at: iso(-10), registration_closes_at: iso(start - 1), capacity: 300, team_min: 2, team_max: 4,
  banner_url: null, description: 'A long description.', theme_tracks: [], details: {}, gallery: [], contacts: [], rewards: [],
  about_host: null, created_at: iso(-20), updated_at: iso(-2), ...extra,
})

export const TABLES = {
  colleges: [{ id: COLLEGE, name: 'Northfield Institute', slug: 'northfield', city: 'Pune', country: 'India', logo_url: null, status: 'active', created_at: iso(-100) }],
  events: [
    ev('e1', 'HackNova 2027', 'in_progress', 3),
    ev('e2', 'Build Night #42', 'published', 6),
    ev('e3', 'Robo Rumble', 'draft', 20),
    ev('e4', 'CodeRelay Qualifier', 'pending_approval', 12),
  ],
  registrations: [],
  notifications: [],
  rounds: [],
  watchlist: [],
  recently_viewed: [],
  organizer_requests: [],
  college_admin_requests: [],
  event_flags: [],
  audit_log: [],
  certificates: [],
  announcements: [],
  event_organizers: [{ event_id: 'e1', user_id: USER, is_owner: true, created_at: iso(-20) }],
}
