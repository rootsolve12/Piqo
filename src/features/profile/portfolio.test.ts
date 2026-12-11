import { describe, expect, it } from 'vitest'
import { eventResult, move, viewStats } from './portfolio'

describe('portfolio helpers', () => {
  it('compares this month with last month', () => {
    const rows = [
      { viewed_on: '2026-12-02', views: 30 },
      { viewed_on: '2026-12-09', views: 15 },
      { viewed_on: '2026-11-20', views: 30 },
      { viewed_on: '2026-10-20', views: 99 },
    ]
    expect(viewStats(rows, new Date(2026, 11, 11))).toEqual({ current: 45, previous: 30, change: 50 })
    expect(viewStats([], new Date(2026, 11, 11)).change).toBeNull()
  })

  it('reorders featured items', () => {
    expect(move(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c'])
    expect(move(['a', 'b'], 'b', 1)).toEqual(['a', 'b'])
  })

  it('names the best result', () => {
    expect(eventResult({ awards: ['1st place'], kinds: ['winner'] })).toBe('1st place')
    expect(eventResult({ awards: [], kinds: ['participation'] })).toBe('Participation')
    expect(eventResult({ awards: [], kinds: [] })).toBe('Participant')
  })
})
