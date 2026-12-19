import { describe, expect, it } from 'vitest'
import { EXTRAS_BUDGET, byteSize, cleanExtras, extrasEntry, extrasOf } from '../extras'
import type { Extras } from '../extras'
import { cleanChallenges } from '../ownChallenges'
import { KINDS, MAX_BEDS, RECIPES } from './catalogue'
import { MAX_COOKED, MAX_GOT, MAX_PICKS, MAX_SOWN_AT, cleanVeg, mergeVeg, vegToSaveBack } from './store'
import type { Veg } from './store'

/** The Veg patch at its very most: 9 beds with the largest numbers, every vegetable and recipe counted to the cap. */
const FULLEST: Veg = {
  b: Array.from({ length: MAX_BEDS }, () => [MAX_SOWN_AT, MAX_PICKS, KINDS.length - 1] as [number, number, number]),
  g: KINDS.map(() => MAX_GOT),
  c: RECIPES.map(() => MAX_COOKED),
  h: 999,
  // the moonlit bed (T-0225)
  m: [MAX_SOWN_AT, MAX_PICKS, KINDS.length - 1],
}

describe('the Veg patch saved state (T-0189)', () => {
  it('keeps a good state as it is, and drops what is wrong', () => {
    const v: Veg = { b: [[120, 2, 3], null, [0, 1, 0]], g: [3, 0, 2], c: [1], h: 20 }
    expect(cleanVeg(v)).toEqual(v)
    expect(cleanVeg({ b: [[1, 2], 'x', [-1, 0, 0], [0, 0, 999]], g: [0, 0], c: 'no', h: -3, other: 1 })).toBeUndefined()
    expect(cleanVeg({ g: [1, 2.5, -1, 'x', 4, 0, 0] })).toEqual({ g: [1, 0, 0, 0, 4] })
    expect(cleanVeg({ b: Array.from({ length: 12 }, () => [0, 1, 0]) })!.b).toHaveLength(MAX_BEDS)
    expect(cleanVeg(null)).toBeUndefined()
    expect(cleanVeg([])).toBeUndefined()
  })

  it('merges two devices without losing a pick or a recipe', () => {
    // this phone picked bed 0 twice and cooked the salad; the laptop picked bed 1 and cooked jam
    const phone: Veg = { b: [[300, 2, 4], [0, 0, 1]], g: [6, 2], c: [1] }
    const laptop: Veg = { b: [[100, 1, 2], [250, 1, 5]], g: [3, 4], c: [0, 1] }
    expect(mergeVeg(phone, laptop)).toEqual({ b: [[300, 2, 4], [250, 1, 5]], g: [6, 4], c: [1, 1] })
    expect(mergeVeg(laptop, phone)).toEqual(mergeVeg(phone, laptop))
    expect(mergeVeg(undefined, phone)).toEqual(phone)
    expect(mergeVeg(undefined, undefined)).toBeUndefined()
  })

  it('keeps and merges the moonlit bed (T-0225), and a patch saved before it loads unchanged', () => {
    const before: Veg = { b: [[120, 2, 3]], g: [3, 0, 2], c: [1], h: 20 }
    expect(cleanVeg(before)).toEqual(before)
    expect(cleanVeg({ m: [40, 1, 33] })).toEqual({ m: [40, 1, 33] })
    expect(cleanVeg({ m: [40, 1] })).toBeUndefined()
    const phone: Veg = { m: [60, 2, 32] }
    const laptop: Veg = { m: [20, 1, 33], c: [1] }
    expect(mergeVeg(phone, laptop)).toEqual({ c: [1], m: [60, 2, 32] })
    expect(mergeVeg(laptop, phone)).toEqual(mergeVeg(phone, laptop))
    expect(mergeVeg(before, phone)).toEqual({ ...before, m: [60, 2, 32] })
    expect(vegToSaveBack(before, phone)).toEqual({ ...before, m: [60, 2, 32] })
  })

  it('sends back only what the server lacks', () => {
    const server: Veg = { b: [[300, 2, 4]], g: [6], c: [1] }
    expect(vegToSaveBack(server, server)).toBeUndefined()
    expect(vegToSaveBack(server, { b: [[100, 1, 2]], g: [3] })).toBeUndefined()
    expect(vegToSaveBack(server, { b: [[350, 3, 1]], g: [9] })).toEqual({ b: [[350, 3, 1]], g: [9], c: [1] })
    expect(vegToSaveBack(undefined, { c: [1] })).toEqual({ c: [1] })
  })

  it('rides in the extras entry and survives the challenges list being cleaned (as the server does)', () => {
    const v: Veg = { b: [[120, 2, 3]], g: [3, 0, 2], c: [1] }
    const entry = extrasEntry({ veg: v }, 2026)
    const back = cleanChallenges([entry])
    expect(extrasOf(back).veg).toEqual(v)
    expect(cleanExtras({ veg: { b: 'bad' } }, 2026).veg).toBeUndefined()
  })

  it('at its very most stays about 450 bytes (with the moonlit bed, T-0225), and fits next to her other keys a year ahead', () => {
    expect(cleanVeg(FULLEST)).toEqual(FULLEST)
    const veg = byteSize(FULLEST)
    console.info(`Veg patch at its most: ${veg} bytes`)
    expect(veg).toBeLessThanOrEqual(450)
    // her other keys a year ahead are about 4.2 kB (the Book post budget test, T-0168); Bookbinding
    // and Book post live in the games field since T-0171
    const others = 4200
    const total = others + byteSize(extrasEntry({ veg: FULLEST } as Extras, 2026)) - byteSize(extrasEntry({ treatEvery: undefined } as Extras, 2026))
    console.info(`extras: others ${others} B + Veg patch = ${total} B of ${EXTRAS_BUDGET} B`)
    expect(total).toBeLessThan(EXTRAS_BUDGET)
  })
})
