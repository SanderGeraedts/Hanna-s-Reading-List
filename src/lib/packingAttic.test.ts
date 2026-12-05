import { describe, expect, it } from 'vitest'
import { ATTIC_THINGS, atticCount, atticFullLine, atticNext, atticThings } from './packing'

const months = (n: number) => Array.from({ length: n }, (_, i) => `${2024 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`)

describe('the attic grows with her boxes (Hanna, 5 Dec 2026)', () => {
  it('brings one new thing every second box, twelve in all', () => {
    expect(ATTIC_THINGS).toHaveLength(12)
    expect(atticCount(undefined)).toBe(0)
    expect(atticCount(months(1))).toBe(0)
    expect(atticThings(months(2))).toEqual(['window'])
    expect(atticThings(months(5))).toEqual(['window', 'lights'])
    expect(atticCount(months(24))).toBe(12)
    expect(atticCount(months(40))).toBe(12)
  })

  it('says how many boxes until the next thing', () => {
    expect(atticNext(undefined)).toBe('2 more boxes for something new in the attic')
    expect(atticNext(months(3))).toBe('1 more box for something new in the attic')
    expect(atticNext(months(24))).toBeNull()
  })

  it('puts a dashboard line out when the attic is full, until Got it', () => {
    expect(atticFullLine(months(23), false)).toBeNull()
    expect(atticFullLine(months(24), false)).toBe('🎉 Your attic in Packing is full, time to ask for a new batch')
    expect(atticFullLine(months(24), true)).toBeNull()
  })
})
