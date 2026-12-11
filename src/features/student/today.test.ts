import type { OrinEvent, Round } from '@/lib/database.types'
import { countdown, greeting, thisWeek } from './today'

describe('today helpers', () => {
  const now = new Date('2027-02-03T10:00:00')
  it('lists deadlines and starts in the next 7 days, soonest first', () => {
    const events = new Map([
      ['e1', { id: 'e1', title: 'HackNova', starts_at: '2027-02-06T09:00:00', venue: null } as OrinEvent],
      ['e2', { id: 'e2', title: 'Later', starts_at: '2027-03-01T09:00:00', venue: null } as OrinEvent],
    ])
    const rounds = [{ id: 'r', event_id: 'e1', name: 'Round 2', ends_at: '2027-02-05T23:59:00' } as Round]
    const items = thisWeek(rounds, events, ['e1', 'e2'], now)
    expect(items.map((i) => i.title)).toEqual(['HackNova · Round 2 deadline', 'HackNova starts'])
  })
  it('greets by time and counts down', () => {
    expect(greeting(now)).toBe('Good morning')
    expect(countdown('2027-02-05T12:30:00', now)).toEqual({ days: 2, hours: 2, minutes: 30 })
  })
})
