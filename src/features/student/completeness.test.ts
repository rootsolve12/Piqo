import { describe, expect, it } from 'vitest'
import { profileCompleteness } from './completeness'

describe('profileCompleteness', () => {
  it('is zero for no profile', () => {
    expect(profileCompleteness(null).percent).toBe(0)
  })
  it('counts only filled fields', () => {
    const r = profileCompleteness({ avatar_url: null, headline: 'Builder', bio: '  ', skills: ['React'], college_id: 'c1' })
    expect(r.done).toBe(3)
    expect(r.percent).toBe(60)
    expect(r.items.find((i) => i.id === 'bio')?.done).toBe(false)
  })
  it('reaches 100', () => {
    expect(profileCompleteness({ avatar_url: 'x', headline: 'a', bio: 'b', skills: ['c'], college_id: 'd' }).percent).toBe(100)
  })
})
