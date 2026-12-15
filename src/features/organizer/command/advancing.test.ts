import { describe, expect, it } from 'vitest'
import { selectAdvancing } from './advancing'

const rows = [
  { id: 'a', name: 'A', score: 90 },
  { id: 'b', name: 'B', score: 70 },
  { id: 'c', name: 'C', score: 50 },
]

describe('selectAdvancing', () => {
  it('advances nobody until a rule is set', () => {
    expect(selectAdvancing(rows, null, null)).toEqual([])
  })
  it('uses a pass mark', () => {
    expect(selectAdvancing(rows, 60, null).map((r) => r.id)).toEqual(['a', 'b'])
  })
  it('uses a top limit', () => {
    expect(selectAdvancing(rows, null, 1).map((r) => r.id)).toEqual(['a'])
  })
  it('needs both when both are set', () => {
    expect(selectAdvancing(rows, 60, 1).map((r) => r.id)).toEqual(['a'])
    expect(selectAdvancing(rows, 95, 3)).toEqual([])
  })
})
