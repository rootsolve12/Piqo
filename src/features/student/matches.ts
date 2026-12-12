import type { MentorRequest, Opportunity } from '@/lib/database.types'

const norm = (s: string) => s.trim().toLowerCase()

/** Open opportunities that ask for at least one skill the student lists and that they have not applied to. Best match first. */
export function matchingOpportunities(opps: Opportunity[], mySkills: string[], appliedIds: string[], limit = 3) {
  const mine = new Set(mySkills.map(norm))
  const applied = new Set(appliedIds)
  return opps
    .filter((o) => o.is_open && !applied.has(o.id))
    .map((o) => ({ opp: o, shared: o.skills.filter((s) => mine.has(norm(s))) }))
    .filter((m) => m.shared.length > 0)
    .sort((a, b) => b.shared.length - a.shared.length || b.opp.created_at.localeCompare(a.opp.created_at))
    .slice(0, limit)
}

/** Mentor answers from the last 14 days, newest first. */
export function recentMentorAnswers(reqs: MentorRequest[], now: Date) {
  const from = now.getTime() - 14 * 86_400_000
  return reqs
    .filter((r) => r.answer && r.answered_at && new Date(r.answered_at).getTime() >= from)
    .sort((a, b) => b.answered_at!.localeCompare(a.answered_at!))
}
