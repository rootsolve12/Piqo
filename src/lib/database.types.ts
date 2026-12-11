// Types for the Orin schema in supabase/migrations.
// Once the Supabase project is live, regenerate with:
//   npx supabase gen types typescript --project-id <ref> > src/lib/database.types.ts

export type AppRole = 'student' | 'organizer' | 'college_admin' | 'super_admin'
export type CollegeStatus = 'active' | 'suspended'
export type RequestStatus = 'pending' | 'approved' | 'rejected'
export type EventStatus =
  | 'draft'
  | 'pending_approval'
  | 'published'
  | 'registration_closed'
  | 'in_progress'
  | 'completed'
  | 'archived'
export type EventMode = 'online' | 'offline' | 'hybrid'
export type RegistrationStatus = 'pending' | 'approved' | 'rejected' | 'waitlisted' | 'withdrawn'

export type College = {
  id: string
  name: string
  slug: string
  city: string | null
  country: string | null
  logo_url: string | null
  status: CollegeStatus
  created_at: string
}

export type Profile = {
  id: string
  full_name: string
  avatar_url: string | null
  role: AppRole
  college_id: string | null
  headline: string | null
  bio: string | null
  skills: string[]
  onboarded_at: string | null
  created_at: string
  updated_at: string
}

type Row<T> = {
  Row: T
  Insert: Partial<T>
  Update: Partial<T>
  Relationships: []
}

export type Database = {
  public: {
    Tables: {
      colleges: Row<College>
      profiles: Row<Profile>
    }
    Views: Record<string, never>
    Functions: {
      track_event_view: { Args: { p_event: string }; Returns: undefined }
    }
    Enums: {
      app_role: AppRole
      college_status: CollegeStatus
      request_status: RequestStatus
      event_status: EventStatus
      event_mode: EventMode
      registration_status: RegistrationStatus
    }
    CompositeTypes: Record<string, never>
  }
}
