import { describe, expect, it } from 'vitest'
import { THEMES, mapLine, mapState, pastMaps, themeOf } from './treasureMap'

const days = (month: string, n: number) => Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)

describe('the treasure map month (T-0180)', () => {
  it('has a map for every month, themed to it', () => {
    expect(THEMES).toHaveLength(12)
    expect(themeOf('2026-12').name).toBe('The snowy island')
    expect(themeOf('2027-04').name).toBe('The blossom valley')
  })

  it('takes a step per reading day, reaches stops on days 4, 8, 12, 16 and the chest on day 20', () => {
    expect(mapState(days('2026-12', 3), '2026-12')).toMatchObject({ steps: 3, stops: 0, chest: false })
    expect(mapState(days('2026-12', 8), '2026-12')).toMatchObject({ steps: 8, stops: 2, chest: false })
    expect(mapState(days('2026-12', 20), '2026-12')).toMatchObject({ stops: 4, chest: true, sparkle: 0 })
    expect(mapState(days('2026-12', 23), '2026-12').sparkle).toBe(3)
    // only this month's days count
    expect(mapState([...days('2026-11', 30), '2026-12-01'], '2026-12').steps).toBe(1)
  })

  it('says how far the next stop or the chest is', () => {
    expect(mapLine(mapState(days('2026-12', 3), '2026-12'))).toBe('3 of 20 steps. 1 more reading day to a pine grove.')
    expect(mapLine(mapState(days('2026-12', 17), '2026-12'))).toBe('17 of 20 steps. 3 more reading days to the chest.')
    expect(mapLine(mapState(days('2026-12', 21), '2026-12'))).toBe('You dug up the chest! 1 more day made the trail sparkle.')
  })

  it('keeps the past maps from the first one on, newest first', () => {
    expect(pastMaps([], '2026-12')).toEqual([])
    const past = pastMaps(days('2026-12', 20), '2027-02')
    expect(past.map((p) => p.month)).toEqual(['2027-01', '2026-12'])
    expect(past[1].chest).toBe(true)
  })
})
