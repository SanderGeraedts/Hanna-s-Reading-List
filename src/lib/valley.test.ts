import { afterEach, describe, expect, it } from 'vitest'
import type { LaneStop } from './villagePage'
import {
  MAX_HOUSES,
  MAX_WANDERERS,
  creatureLabel,
  forgetValley,
  isValleyPart,
  keepScroll,
  keepYear,
  keptScroll,
  keptYear,
  laneOfYear,
  pondLabel,
  stepYear,
  valleyHouses,
  valleyLabel,
  valleyYears,
  wanderSpots,
  wanderers,
} from './valley'

afterEach(forgetValley)

const sign = (year: number): LaneStop => ({ kind: 'signpost', key: `y${year}`, year })
const house = (i: number, day: string): LaneStop => ({ kind: 'building', key: `c${i}`, day, cottage: { index: i } as never })

describe('the valley model (T-0231)', () => {
  it('knows its five parts', () => {
    for (const p of ['village', 'aquarium', 'creatures', 'garden', 'tree']) expect(isValleyPart(p)).toBe(true)
    for (const p of ['valley', 'night', 'veg', '', null]) expect(isValleyPart(p)).toBe(false)
  })

  it('her years are oldest first, always with this year, without repeats', () => {
    expect(valleyYears([2026, 2025, 2025], 2026)).toEqual([2025, 2026])
    expect(valleyYears([], 2026)).toEqual([2026])
    expect(valleyYears([2024], 2026)).toEqual([2024, 2026])
  })

  it('the year switch stops at either end', () => {
    const years = [2024, 2025, 2026]
    expect(stepYear(years, 2026, -1)).toBe(2025)
    expect(stepYear(years, 2024, -1)).toBe(2024)
    expect(stepYear(years, 2026, 1)).toBe(2026)
    expect(stepYear(years, 2025, 1)).toBe(2026)
    expect(stepYear(years, 1999, 1)).toBe(1999)
  })

  it('takes one year\'s street out of the lane, and nothing for a year without one', () => {
    const lane = [sign(2026), house(3, '2026-05-01'), house(2, '2026-02-01'), sign(2025), house(1, '2025-06-01')]
    expect(laneOfYear(lane, 2026).map((s) => s.key)).toEqual(['y2026', 'c3', 'c2'])
    expect(laneOfYear(lane, 2025).map((s) => s.key)).toEqual(['y2025', 'c1'])
    expect(laneOfYear(lane, 2024)).toEqual([])
  })

  it('draws at most seven buildings of the chosen year, never a signpost', () => {
    const lane = [sign(2026), ...Array.from({ length: 10 }, (_, i) => house(10 - i, '2026-05-01'))]
    const drawn = valleyHouses(lane, 2026)
    expect(drawn).toHaveLength(MAX_HOUSES)
    expect(drawn.every((s) => s.kind !== 'signpost')).toBe(true)
    expect(valleyHouses(lane, 2025)).toEqual([])
  })

  it('lets at most six creatures wander: the current one first, then the newest', () => {
    const pets = Array.from({ length: 9 }, (_, i) => ({ id: `p${i}`, hatchedAt: i }))
    const out = wanderers(pets, 'p2')
    expect(out).toHaveLength(MAX_WANDERERS)
    expect(out.map((p) => p.id)).toEqual(['p2', 'p8', 'p7', 'p6', 'p5', 'p4'])
    expect(wanderers([], null)).toEqual([])
    expect(wanderers(pets.slice(0, 2), null).map((p) => p.id)).toEqual(['p1', 'p0'])
  })

  it('stands creatures apart, on the grass below the houses', () => {
    const spots = Array.from({ length: 6 }, (_, i) => wanderSpots(i, 6))
    expect(new Set(spots.map((s) => `${s.x},${s.y}`)).size).toBe(6)
    for (const s of spots) expect(s.y).toBeGreaterThan(440)
  })

  it('words its labels for a screen reader', () => {
    expect(pondLabel(2026, 14)).toBe('Pond, 2026, 14 fish')
    expect(creatureLabel('Bobbel')).toBe('Creature: Bobbel, tap to visit')
    expect(valleyLabel(2026)).toBe('Valley of 2026')
  })

  it('keeps the year and the scroll while she moves around, and forgets them after', () => {
    expect(keptYear()).toBeNull()
    keepYear(2025)
    keepScroll(120)
    expect(keptYear()).toBe(2025)
    expect(keptScroll()).toBe(120)
    forgetValley()
    expect(keptYear()).toBeNull()
    expect(keptScroll()).toBe(-1)
  })
})
