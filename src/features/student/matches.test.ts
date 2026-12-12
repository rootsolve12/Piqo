import { describe, expect, it } from 'vitest'
import type { MentorRequest, Opportunity } from '@/lib/database.types'
import { matchingOpportunities, recentMentorAnswers } from './matches'

const opp = (id: string, skills: string[], over: Partial<Opportunity> = {}): Opportunity => ({
  id, posted_by: 'p', event_id: null, title: id, company: 'c', location: null, kind: 'internship', duration: null,
  compensation: null, description: null, skills, is_open: true, created_at: '2026-12-01T00:00:00Z', ...over,
})

describe('matchingOpportunities', () => {
  it('matches skills case-insensitively, skips applied and closed, ranks by overlap', () => {
    const r = matchingOpportunities(
      [opp('a', ['react']), opp('b', ['React', 'Python']), opp('c', ['Go']), opp('d', ['React'], { is_open: false }), opp('e', ['Python'])],
      ['React', 'python'],
      ['e'],
    )
    expect(r.map((m) => m.opp.id)).toEqual(['b', 'a'])
  })
  it('returns nothing without skills', () => {
    expect(matchingOpportunities([opp('a', ['React'])], [], [])).toEqual([])
  })
})

describe('recentMentorAnswers', () => {
  const now = new Date('2026-12-12T00:00:00Z')
  const req = (id: string, answered_at: string | null): MentorRequest =>
    ({ id, requester_id: 'u', college_id: 'c', event_id: null, topic: id, message: 'm', status: 'answered', mentor_id: 'm', answer: answered_at ? 'a' : null, answered_at, created_at: '2026-11-01T00:00:00Z' }) as MentorRequest
  it('keeps answers from the last 14 days', () => {
    expect(recentMentorAnswers([req('old', '2026-11-20T00:00:00Z'), req('new', '2026-12-10T00:00:00Z'), req('none', null)], now).map((r) => r.id)).toEqual(['new'])
  })
})
