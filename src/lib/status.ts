import type { EventStatus } from './database.types'

// One color per state, used on every card, table row and detail page (UI guide).
export const EVENT_STATUS: Record<EventStatus, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-slate-100 text-slate-700 ring-slate-200' },
  pending_approval: { label: 'Pending approval', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
  published: { label: 'Published', className: 'bg-blue-50 text-blue-700 ring-blue-200' },
  registration_closed: { label: 'Registration closed', className: 'bg-orange-50 text-orange-700 ring-orange-200' },
  in_progress: { label: 'In progress', className: 'bg-violet-50 text-violet-700 ring-violet-200' },
  completed: { label: 'Completed', className: 'bg-green-50 text-green-700 ring-green-200' },
  archived: { label: 'Archived', className: 'bg-slate-50 text-slate-500 ring-slate-200' },
}

export const FLAG_BADGE = { label: 'Flagged', className: 'bg-red-50 text-red-700 ring-red-200' }
export const REJECTED_BADGE = { label: 'Rejected', className: 'bg-red-50 text-red-700 ring-red-200' }

// The order an event moves through. Mirrors transition_event_status in the database.
export const EVENT_LIFECYCLE: EventStatus[] = [
  'draft',
  'pending_approval',
  'published',
  'registration_closed',
  'in_progress',
  'completed',
  'archived',
]
