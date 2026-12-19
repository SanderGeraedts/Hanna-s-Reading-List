import { describe, expect, it } from 'vitest'
import { EXTRAS_BUDGET, byteSize, cleanExtras, extrasEntry, extrasOf } from '../extras'
import type { Extras } from '../extras'
import { cleanChallenges } from '../ownChallenges'
import { KINDS, MAX_BEDS, RECIPES } from '../veg/catalogue'
import { MAX_COOKED, MAX_GOT, MAX_PICKS, MAX_SOWN_AT } from '../veg/store'
import type { Veg } from '../veg/store'
import { MAX_TREE_YEARS, cleanPicks, cleanTree, foldPicks, mergeTree, picksOf, stepsOf, treeToSaveBack } from './store'
import type { Tree } from './store'

const FULL = 'pcvgpcvgpcvgpcvgpcvg'

/** The tree at its very most: this year and last year full, eight older years folded. */
const FULLEST: Tree = Object.fromEntries(
  Array.from({ length: MAX_TREE_YEARS }, (_, i) => [String(2026 - i), i < 2 ? FULL : '5555']),
)

describe('the Choice tree saved state (T-0190)', () => {
  it('keeps good picks and cuts off what is wrong', () => {
    expect(cleanPicks('pcvg')).toBe('pcvg')
    expect(cleanPicks('ppppppc')).toBe('ppppp')
    expect(cleanPicks('pcxg')).toBe('pc')
    expect(cleanPicks(FULL + 'p')).toBe(FULL)
    expect(cleanTree({ '2026': 'pc', '2025': 'vv', nope: 'p', '20x6': 'p', '2027': 5 }, 2026)).toEqual({ '2026': 'pc', '2025': 'vv' })
    expect(cleanTree({ '2026': '' }, 2026)).toBeUndefined()
    expect(cleanTree(null)).toBeUndefined()
    expect(cleanTree(['p'])).toBeUndefined()
    // a year more than one ahead of the clock is dropped
    expect(cleanTree({ '2030': 'p' }, 2026)).toBeUndefined()
  })

  it('folds years before last year into their four step counts, which keeps every step', () => {
    expect(stepsOf('pcvgpp')).toEqual([3, 1, 1, 1])
    expect(foldPicks('pcvgpp')).toBe('3111')
    expect(cleanTree({ '2026': 'pc', '2025': 'pc', '2024': 'pcvgpp' }, 2026)).toEqual({ '2026': 'pc', '2025': 'pc', '2024': '3111' })
    // a folded year reads back as letters in a fixed order: step 1 of every branch, then step 2, …
    expect(picksOf('3111')).toBe('pcvgpp')
    expect(stepsOf(picksOf('5530'))).toEqual([5, 5, 3, 0])
    expect(cleanTree({ '2024': '0000' }, 2026)).toBeUndefined()
    // at most ten years, the newest kept
    const many = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [String(2026 - i), 'p']))
    expect(Object.keys(cleanTree(many, 2026)!)).toHaveLength(MAX_TREE_YEARS)
    expect(cleanTree(many, 2026)!['2013']).toBeUndefined()
  })

  it('merges two devices without losing a pick', () => {
    // the phone picked on; the laptop had only the first two
    expect(mergeTree({ '2026': 'pcv' }, { '2026': 'pc', '2025': 'g' }, 2026)).toEqual({ '2026': 'pcv', '2025': 'g' })
    expect(mergeTree({ '2026': 'pc' }, { '2026': 'pcv' }, 2026)).toEqual({ '2026': 'pcv' })
    // both picked differently at once: the same one wins on both
    expect(mergeTree({ '2026': 'pv' }, { '2026': 'pc' }, 2026)).toEqual(mergeTree({ '2026': 'pc' }, { '2026': 'pv' }, 2026))
    // a folded year and letters: each branch's larger count
    expect(mergeTree({ '2024': '3111' }, { '2024': 'ccc' }, 2026)).toEqual({ '2024': '3311' })
    expect(mergeTree(undefined, { '2026': 'p' }, 2026)).toEqual({ '2026': 'p' })
    expect(mergeTree(undefined, undefined)).toBeUndefined()
  })

  it('sends back only what the server lacks', () => {
    expect(treeToSaveBack({ '2026': 'pc' }, { '2026': 'pc' }, 2026)).toBeUndefined()
    expect(treeToSaveBack({ '2026': 'pc' }, { '2026': 'p' }, 2026)).toBeUndefined()
    expect(treeToSaveBack({ '2026': 'pc' }, { '2026': 'pcv' }, 2026)).toEqual({ '2026': 'pcv' })
    expect(treeToSaveBack(undefined, { '2026': 'p' }, 2026)).toEqual({ '2026': 'p' })
  })

  it('rides in the extras entry and survives the challenges list being cleaned (as the server does)', () => {
    const t: Tree = { '2026': 'pcv' }
    const entry = extrasEntry({ tree: t }, 2026)
    expect(extrasOf(cleanChallenges([entry])).tree).toEqual(t)
    expect(cleanExtras({ tree: 'bad' }, 2026).tree).toBeUndefined()
  })

  it('at its very most stays under 200 bytes, and fits next to the Veg patch and her other keys a year ahead', () => {
    expect(cleanTree(FULLEST, 2026)).toEqual(FULLEST)
    const tree = byteSize(FULLEST)
    console.info(`Choice tree at its most: ${tree} bytes`)
    expect(tree).toBeLessThanOrEqual(200)
    // the Veg patch at its very most (veg/store.test.ts) and her other keys a year ahead (about
    // 4.2 kB, the Book post budget test, T-0168)
    const veg: Veg = {
      b: Array.from({ length: MAX_BEDS }, () => [MAX_SOWN_AT, MAX_PICKS, KINDS.length - 1] as [number, number, number]),
      g: KINDS.map(() => MAX_GOT),
      c: RECIPES.map(() => MAX_COOKED),
      h: 999,
      // the moonlit bed (T-0225)
      m: [MAX_SOWN_AT, MAX_PICKS, KINDS.length - 1],
    }
    const others = 4200
    const empty = byteSize(extrasEntry({ treatEvery: undefined } as Extras, 2026))
    const total = others + byteSize(extrasEntry({ veg, tree: FULLEST } as Extras, 2026)) - empty
    console.info(`extras: others ${others} B + Veg patch + Choice tree = ${total} B of ${EXTRAS_BUDGET} B`)
    expect(total).toBeLessThan(EXTRAS_BUDGET)
  })
})
