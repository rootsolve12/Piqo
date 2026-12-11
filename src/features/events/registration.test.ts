import { registrationWindow, teamLabel } from './registration'
import { roundState } from './rounds'

const now = new Date('2027-01-10T12:00:00Z')
const base = { status: 'published' as const, registration_opens_at: null, registration_closes_at: null }

describe('registrationWindow', () => {
  it('is open for a published event with no window', () => {
    expect(registrationWindow(base, now)).toEqual({ open: true })
  })
  it('is not open before the window starts', () => {
    expect(registrationWindow({ ...base, registration_opens_at: '2027-01-11T00:00:00Z' }, now)).toMatchObject({
      open: false,
      reason: 'not_yet',
    })
  })
  it('is closed after the window ends', () => {
    expect(registrationWindow({ ...base, registration_closes_at: '2027-01-09T00:00:00Z' }, now)).toMatchObject({
      open: false,
      reason: 'closed',
    })
  })
  it('is closed once the event moves past published', () => {
    expect(registrationWindow({ ...base, status: 'in_progress' }, now)).toMatchObject({ reason: 'closed' })
    expect(registrationWindow({ ...base, status: 'draft' }, now)).toMatchObject({ reason: 'not_published' })
  })
})

describe('teamLabel', () => {
  it('describes team sizes', () => {
    expect(teamLabel({ team_min: 1, team_max: 1 })).toBe('Individual')
    expect(teamLabel({ team_min: 3, team_max: 3 })).toBe('Teams of 3')
    expect(teamLabel({ team_min: 1, team_max: 4 })).toBe('Teams of 1–4')
  })
})

describe('roundState', () => {
  it('knows done, live and upcoming rounds', () => {
    expect(roundState({ starts_at: '2027-01-01T00:00:00Z', ends_at: '2027-01-05T00:00:00Z' }, now)).toBe('done')
    expect(roundState({ starts_at: '2027-01-09T00:00:00Z', ends_at: '2027-01-12T00:00:00Z' }, now)).toBe('live')
    expect(roundState({ starts_at: '2027-02-01T00:00:00Z', ends_at: null }, now)).toBe('upcoming')
    expect(roundState({ starts_at: null, ends_at: null }, now)).toBe('live')
  })
})
