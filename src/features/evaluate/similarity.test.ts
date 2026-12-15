import { describe, expect, it } from 'vitest'
import { findSimilar, normalizeLink, shingles } from './similarity'

const para = (seed: string, n = 60) => Array.from({ length: n }, (_, i) => `${seed}${i}`).join(' ')
const e = (id: string, text: string, links: string[] = [], roundId = 'r1') => ({ id, roundId, text, links })

describe('findSimilar', () => {
  it('flags a copied entry and ignores an unrelated one', () => {
    const base = para('alpha')
    const pairs = findSimilar([e('a', base), e('b', base + ' a few extra words here'), e('c', para('zulu'))])
    expect(pairs).toHaveLength(1)
    expect(pairs[0]).toMatchObject({ a: 'a', b: 'b', level: 'very_high' })
    expect(pairs[0].samples.length).toBeGreaterThan(0)
  })

  it('catches copying of part of a longer entry', () => {
    const shared = para('shared', 50)
    const pairs = findSimilar([e('a', shared), e('b', shared + ' ' + para('own', 200))])
    expect(pairs[0].score).toBeGreaterThan(0.9)
  })

  it('ignores very short entries', () => {
    expect(findSimilar([e('a', 'we built an app'), e('b', 'we built an app')])).toEqual([])
  })

  it('ignores text copied from the round brief', () => {
    const brief = para('brief')
    expect(findSimilar([e('a', brief), e('b', brief)], { r1: brief })).toEqual([])
  })

  it('ignores template text most entries share', () => {
    const template = para('template', 45)
    const entries = Array.from({ length: 6 }, (_, i) => e(`e${i}`, template + ' ' + para(`own${i}x`, 60)))
    expect(findSimilar(entries)).toEqual([])
  })

  it('only compares entries within the same round', () => {
    const t = para('same')
    expect(findSimilar([e('a', t, [], 'r1'), e('b', t, [], 'r2')])).toEqual([])
  })

  it('flags the same link but not just the same website', () => {
    expect(findSimilar([e('a', '', ['https://github.com/x/proj']), e('b', '', ['http://www.github.com/x/proj/'])])[0].sharedLinks).toEqual(['github.com/x/proj'])
    expect(findSimilar([e('a', '', ['https://github.com']), e('b', '', ['https://github.com'])])).toEqual([])
  })
})

describe('helpers', () => {
  it('normalizes links', () => {
    expect(normalizeLink('HTTPS://www.Site.com/a/b/?x=1#top')).toBe('site.com/a/b')
    expect(normalizeLink('https://site.com')).toBeNull()
  })
  it('builds five-word shingles', () => {
    expect(shingles('one two three four five six').size).toBe(2)
  })
})
