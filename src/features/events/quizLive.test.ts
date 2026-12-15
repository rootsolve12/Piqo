import { describe, expect, it } from 'vitest'
import { clock, quizLiveState } from './quizLive'

const t = (s: string) => new Date(s).getTime()
const round = { starts_at: '2026-12-15T10:00:00Z', ends_at: '2026-12-15T12:00:00Z' }

describe('quizLiveState', () => {
  it('counts down to opening', () => {
    expect(quizLiveState(round, null, t('2026-12-15T09:59:00Z'))).toEqual({ kind: 'upcoming', msToOpen: 60000 })
  })
  it('is open inside the window and missed after it', () => {
    expect(quizLiveState(round, null, t('2026-12-15T11:00:00Z'))).toEqual({ kind: 'open', msToClose: 3600000 })
    expect(quizLiveState(round, null, t('2026-12-15T12:00:01Z')).kind).toBe('missed')
  })
  it('runs against the attempt deadline and turns urgent under two minutes', () => {
    const a = { deadline: '2026-12-15T11:10:00Z', answers: { q1: 0, q2: 2 }, submitted_at: null, score: null, max_score: null }
    expect(quizLiveState(round, a, t('2026-12-15T11:00:00Z'))).toEqual({ kind: 'running', msLeft: 600000, answered: 2, urgent: false })
    expect(quizLiveState(round, a, t('2026-12-15T11:09:00Z'))).toMatchObject({ kind: 'running', urgent: true })
    expect(quizLiveState(round, a, t('2026-12-15T11:10:01Z'))).toEqual({ kind: 'timeup', answered: 2 })
  })
  it('shows the score once submitted', () => {
    const a = { deadline: null, answers: {}, submitted_at: '2026-12-15T11:05:00Z', score: 4, max_score: 5 }
    expect(quizLiveState(round, a, t('2026-12-15T13:00:00Z'))).toEqual({ kind: 'done', score: 4, max: 5, percent: 80 })
  })
})

describe('clock', () => {
  it('formats mm:ss and h:mm:ss', () => {
    expect(clock(65000)).toBe('01:05')
    expect(clock(3725000)).toBe('1:02:05')
  })
})
