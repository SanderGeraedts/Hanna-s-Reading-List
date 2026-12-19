import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { KINDS, MAX_BEDS, MOON_FIRST, MOON_KINDS, RECIPES, STARTER_KINDS, kindIndex } from './catalogue'
import {
  GUESS_PAGES,
  MOON_BED,
  moonBedOf,
  moonPages,
  moonSeed,
  pickMoon,
  sleepPagesInAll,
  allCooked,
  bedLine,
  bedsOf,
  bedsOpen,
  canCook,
  celebrationDue,
  cook,
  cookedRecipes,
  needsText,
  pagesReadInAll,
  pagesReadOn,
  pantry,
  pick,
  recipesToNextBed,
  sawCelebration,
  seasonOfDay,
  seedBox,
  seedContext,
  surpriseSeed,
} from './patch'
import type { SeedContext } from './patch'
import type { Veg } from './store'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#cc4466', status: 'reading', addedAt: 0, ...extra })
const quiet: SeedContext = { day: '2026-12-10', pagesToday: 0, pagesYesterday: 0 }
const k = kindIndex
/** cooked these recipes once each */
const cookedAll = (n: number): number[] => Array.from({ length: n }, () => 1)

describe('pages read grow the beds (T-0189)', () => {
  it('counts the reading log as share × pages; audiobooks by minutes; a percentage-only book by a guess', () => {
    const paper = book('p', { pages: 400, readingLog: { '2026-12-09': 0.25, '2026-12-10': 0.1 } })
    const audio = book('a', { formats: ['audiobook'], minutes: 600, pages: 600, readingLog: { '2026-12-10': 0.5 } })
    const percent = book('x', { readingLog: { '2026-12-10': 0.1 } })
    expect(pagesReadInAll([paper])).toBe(140)
    expect(pagesReadInAll([audio])).toBe(300)
    expect(pagesReadInAll([percent])).toBe(GUESS_PAGES / 10)
    expect(pagesReadOn([paper, audio, percent], '2026-12-10')).toBe(40 + 300 + 30)
    expect(pagesReadOn([paper], '2026-12-08')).toBe(0)
  })

  it('starts with 3 bare beds before any reading, each with a starter seed', () => {
    const beds = bedsOf(undefined, 0)
    expect(beds).toHaveLength(3)
    expect(beds.every((b) => b.stage === 'bare' && STARTER_KINDS.includes(b.kindIndex))).toBe(true)
    expect(bedLine(beds[0])).toBe('A surprise seed')
  })

  it('a bed sprouts, grows and ripens with the pages read since it was sown', () => {
    const v: Veg = { b: [[1000, 1, k('carrot')]] }
    const at = (total: number) => bedsOf(v, total)[0]
    expect(at(1000).stage).toBe('bare')
    expect(at(1020).stage).toBe('sprout')
    expect(bedLine(at(1020))).toBe('A surprise: 20 of 100 pages')
    expect(at(1060).stage).toBe('growing')
    expect(bedLine(at(1060))).toBe('Carrots: 60 of 100 pages')
    expect(at(1100).stage).toBe('ripe')
    expect(bedLine(at(1100))).toBe('Carrots: ripe, tap to pick')
    // reading taken off the log never makes it go backwards past bare
    expect(at(900).stage).toBe('bare')
  })

  it('radishes ripen after about 50 pages and a pumpkin after about 300', () => {
    expect(KINDS[k('radish')].pages).toBe(50)
    expect(KINDS[k('pumpkin')].pages).toBe(300)
    for (const kind of KINDS) expect(kind.pages).toBeGreaterThanOrEqual(50), expect(kind.pages).toBeLessThanOrEqual(300)
  })
})

describe('surprise seeds are stable (T-0189)', () => {
  it('the same bed and pick count always give the same seed', () => {
    const v: Veg = { c: [1] }
    for (let bed = 0; bed < 9; bed++)
      for (let picks = 1; picks < 30; picks++) expect(surpriseSeed(v, bed, picks, quiet)).toBe(surpriseSeed(structuredClone(v), bed, picks, { ...quiet }))
  })

  it('only sows what is in her seed box, and no rare seed before her first recipe', () => {
    const box = seedBox(undefined)
    expect(box).toEqual([...STARTER_KINDS].sort((a, b) => a - b))
    for (let bed = 0; bed < 9; bed++) for (let picks = 1; picks < 200; picks++) expect(box).toContain(surpriseSeed(undefined, bed, picks, { ...quiet, pagesToday: 500 }))
  })

  it('after her first recipe about 1 seed in 20 is rare, more after a 100-page day', () => {
    const v: Veg = { c: [1] }
    const rareShare = (ctx: SeedContext) => {
      let rare = 0
      let n = 0
      for (let bed = 0; bed < 9; bed++)
        for (let picks = 1; picks <= 400; picks++, n++) if (KINDS[surpriseSeed(v, bed, picks, ctx)].rare) rare++
      return rare / n
    }
    const usual = rareShare(quiet)
    const big = rareShare({ ...quiet, pagesYesterday: 120 })
    expect(usual).toBeGreaterThan(0.03)
    expect(usual).toBeLessThan(0.07)
    expect(big).toBeGreaterThan(usual)
  })

  it('leans to the season: in summer most seeds are summer ones, when her box has them', () => {
    const v: Veg = { c: cookedAll(15) }
    let summer = 0
    let n = 0
    for (let bed = 0; bed < 9; bed++)
      for (let picks = 1; picks <= 200; picks++, n++) {
        const s = KINDS[surpriseSeed(v, bed, picks, { ...quiet, day: '2026-07-01' })]
        if (s.seasons.includes('summer')) summer++
      }
    expect(summer / n).toBeGreaterThan(0.6)
    expect(seasonOfDay('2026-04-02')).toBe('spring')
    expect(seasonOfDay('2026-12-10')).toBe('winter')
    expect(seasonOfDay('2026-10-10')).toBe('autumn')
  })

  it('reads a long reading day from her books', () => {
    const b = book('b', { pages: 300, readingLog: { '2026-12-09': 0.5 } })
    expect(seedContext([b], '2026-12-10')).toEqual({ day: '2026-12-10', pagesToday: 0, pagesYesterday: 150 })
  })
})

describe('picking (T-0189)', () => {
  it('a ripe bed goes into the pantry and a surprise seed is sown from now on', () => {
    // bed 0's first seed is radishes (50 pages), ripe from the reading so far
    const before = bedsOf(undefined, 80)[0]
    expect(before.kind.id).toBe('radish')
    expect(before.stage).toBe('ripe')
    const v = pick(undefined, 0, 80, quiet)!
    expect(pantry(v)[k('radish')]).toBe(3)
    const bed = v.b![0]!
    expect(bed[0]).toBe(80)
    expect(bed[1]).toBe(1)
    expect(bed[2]).toBe(surpriseSeed(undefined, 0, 1, quiet))
    expect(bedsOf(v, 80)[0].stage).toBe('bare')
  })

  it('does nothing for a bed that is not ripe or not open', () => {
    const v: Veg = { b: [[100, 2, k('pumpkin')]] }
    expect(pick(v, 0, 200, quiet)).toBe(v)
    expect(pick(v, 5, 9999, quiet)).toBe(v)
  })

  it('the vegetables never go bad: a ripe bed stays ripe however long she waits', () => {
    expect(bedsOf(undefined, 100_000)[0].stage).toBe('ripe')
  })
})

describe('cooking (T-0189)', () => {
  const salad = RECIPES.findIndex((r) => r.id === 'gardensalad')

  it('uses up what the recipe needs and adds its card', () => {
    const v: Veg = { g: Object.assign(Array(KINDS.length).fill(0), { [k('lettuce')]: 3, [k('radish')]: 4 }) }
    expect(canCook(v, salad)).toBe(true)
    const after = cook(v, salad)!
    expect(cookedRecipes(after)).toEqual([salad])
    expect(pantry(after)[k('lettuce')]).toBe(1)
    expect(pantry(after)[k('radish')]).toBe(1)
    expect(canCook(after, salad)).toBe(false)
  })

  it("can't cook without enough", () => {
    const v: Veg = { g: Object.assign(Array(KINDS.length).fill(0), { [k('lettuce')]: 2, [k('radish')]: 2 }) }
    expect(canCook(v, salad)).toBe(false)
    expect(cook(v, salad)).toBe(v)
    expect(cook(undefined, salad)).toBeUndefined()
  })

  it('says what a recipe needs in words', () => {
    expect(needsText(RECIPES[salad])).toBe('2 lettuces and 3 radishes')
  })

  it('opens a bed for every 3 recipes cooked, up to 9, and each recipe adds 1–2 seed kinds', () => {
    expect(bedsOpen(undefined)).toBe(3)
    expect(recipesToNextBed(undefined)).toBe(3)
    expect(bedsOpen({ c: cookedAll(3) })).toBe(4)
    expect(bedsOpen({ c: cookedAll(17) })).toBe(8)
    expect(bedsOpen({ c: cookedAll(18) })).toBe(MAX_BEDS)
    expect(recipesToNextBed({ c: cookedAll(18) })).toBeNull()
    expect(bedsOpen({ c: cookedAll(20) })).toBe(MAX_BEDS)
    for (const r of RECIPES.filter((r) => !r.special && !r.night)) expect(r.unlocks.length).toBeGreaterThanOrEqual(1), expect(r.unlocks.length).toBeLessThanOrEqual(2)
  })

  it('has about 20 recipes: about 15 everyday ones and about 5 special ones that need a rare vegetable', () => {
    // and 3 bedtime ones from the moonlit bed (T-0225)
    expect(RECIPES).toHaveLength(23)
    expect(RECIPES.filter((r) => r.special)).toHaveLength(5)
    expect(RECIPES.filter((r) => r.night)).toHaveLength(3)
    for (const r of RECIPES.filter((r) => !r.night)) expect(r.needs.some(([kk]) => KINDS[kk].rare)).toBe(!!r.special)
    // a bedtime recipe needs only what the moonlit bed grows, and unlocks nothing
    for (const r of RECIPES.filter((r) => r.night)) expect(r.needs.every(([kk]) => MOON_KINDS.includes(kk)) && r.unlocks.length === 0).toBe(true)
    // every rare vegetable is used by a special recipe
    for (const [i, kind] of KINDS.entries()) if (kind.rare) expect(RECIPES.some((r) => r.needs.some(([kk]) => kk === i))).toBe(true)
    // ids are unique
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(RECIPES.length)
    expect(new Set(KINDS.map((x) => x.id)).size).toBe(KINDS.length)
  })

  it('has no dead end: each everyday recipe only needs the starter kinds and kinds earlier recipes unlock, and every kind gets unlocked', () => {
    const box = new Set(STARTER_KINDS)
    for (const r of RECIPES.filter((r) => !r.night)) {
      for (const [kk] of r.needs) if (!KINDS[kk].rare) expect(box.has(kk), `${r.name} needs ${KINDS[kk].id}`).toBe(true)
      for (const u of r.unlocks) box.add(u)
    }
    // the night kinds only grow in the moonlit bed (T-0225)
    expect([...box].sort((a, b) => a - b)).toEqual(KINDS.map((x, i) => (x.rare || x.night ? -1 : i)).filter((i) => i >= 0))
    // the first recipe needs only the starter box
    expect(RECIPES[0].needs.every(([kk]) => STARTER_KINDS.includes(kk))).toBe(true)
  })

  it('playing it through (picking every ripe bed, cooking whatever she can) reaches every recipe', () => {
    let v: Veg | undefined
    let total = 0
    let sleepTotal = 0
    const days = ['2026-03-10', '2026-06-10', '2026-09-10', '2026-12-10']
    for (let step = 0; step < 6000 && !allCooked(v); step++) {
      total += 25
      // a few sleep-read pages every night grow the moonlit bed (T-0225)
      sleepTotal += 5
      const ctx = { day: days[Math.floor(step / 60) % 4], pagesToday: step % 7 === 0 ? 120 : 25, pagesYesterday: 25 }
      for (const b of bedsOf(v, total)) if (b.stage === 'ripe') v = pick(v, b.index, total, ctx)
      v = pickMoon(v, sleepTotal)
      // first what was never cooked, then anything
      for (const i of RECIPES.keys()) if (!(v?.c?.[i] ?? 0) && canCook(v, i)) v = cook(v, i)
    }
    expect(cookedRecipes(v)).toHaveLength(RECIPES.length)
    expect(allCooked(v)).toBe(true)
  })
})

describe('every recipe cooked (T-0189)', () => {
  it('celebrates once, and the reminder clears by itself when the cookbook grows', () => {
    const v: Veg = { c: cookedAll(RECIPES.length) }
    expect(allCooked(v)).toBe(true)
    expect(celebrationDue(v)).toBe(true)
    const seen = sawCelebration(v)!
    expect(seen.h).toBe(RECIPES.length)
    expect(celebrationDue(seen)).toBe(false)
    expect(allCooked(seen)).toBe(true)
    // one recipe short is not all
    expect(allCooked({ c: cookedAll(RECIPES.length - 1) })).toBe(false)
  })
})

describe('the Choice tree on the Veg patch (T-0190)', () => {
  const none = { pages: 0, rare: 0, kinds: 0, harvest: 0, beds: 0 }

  it('a bonus bed opens one more bed, never past the last', () => {
    expect(bedsOpen(undefined, { ...none, beds: 1 })).toBe(bedsOpen(undefined) + 1)
    expect(bedsOf(undefined, 0, { ...none, beds: 1 })).toHaveLength(bedsOpen(undefined) + 1)
    expect(bedsOpen({ c: cookedAll(RECIPES.length) }, { ...none, beds: 2 })).toBe(MAX_BEDS)
    expect(recipesToNextBed({ c: cookedAll(15) }, { ...none, beds: 1 })).toBeNull()
  })

  it('a bonus seed kind adds the first kind not in her box yet', () => {
    const plain = seedBox(undefined)
    const more = seedBox(undefined, { ...none, kinds: 1 })
    expect(more).toHaveLength(plain.length + 1)
    const added = more.find((i) => !plain.includes(i))!
    expect(KINDS[added].rare).toBeFalsy()
  })

  it('a giant harvest puts starter vegetables in the pantry, enough to cook with', () => {
    const have = pantry(undefined, { ...none, harvest: 3 })
    for (const s of STARTER_KINDS) expect(have[s]).toBe(3)
    expect(have.reduce((a, b) => a + b, 0)).toBe(3 * STARTER_KINDS.length)
    const salad = RECIPES.findIndex((r) => r.needs.every(([kk, n]) => STARTER_KINDS.includes(kk) && n <= 3))
    expect(salad).toBeGreaterThanOrEqual(0)
    expect(canCook(undefined, salad)).toBe(false)
    expect(canCook(undefined, salad, { ...none, harvest: 3 })).toBe(true)
    expect(cook(undefined, salad, { ...none, harvest: 3 })?.c?.[salad]).toBe(1)
  })

  it('the rare-seed chance makes rare seeds clearly more likely', () => {
    const v: Veg = { c: [1] }
    const share = (rare: number) => {
      let n = 0
      let got = 0
      for (let bed = 0; bed < 9; bed++) for (let picks = 1; picks <= 400; picks++, n++) if (KINDS[surpriseSeed(v, bed, picks, quiet, { ...none, rare })].rare) got++
      return got / n
    }
    expect(share(0.1)).toBeGreaterThan(share(0) + 0.06)
  })
})

describe('the moonlit bed (T-0225)', () => {
  const sleepy = book('s1', { pages: 100, sleepRead: true, readingLog: { '2026-12-01': 0.1, '2026-12-02': 0.15 } })
  const awake = book('a1', { pages: 300, readingLog: { '2026-12-01': 0.5 } })

  it('grows only from sleep-read pages', () => {
    expect(sleepPagesInAll([sleepy, awake], new Set(['s1']))).toBe(25)
    expect(sleepPagesInAll([sleepy, awake], new Set())).toBe(0)
    // the other beds still grow from every page
    expect(pagesReadInAll([sleepy, awake])).toBe(175)
  })

  it('starts with a sprig of lavender sown at nothing, and needs a third of its pages', () => {
    const lavender = KINDS[MOON_FIRST]
    expect(lavender.night).toBe(true)
    expect(moonPages(lavender)).toBe(20)
    const b = moonBedOf(undefined, 0)
    expect(b).toMatchObject({ index: MOON_BED, kindIndex: MOON_FIRST, stage: 'bare', moon: true, picks: 0 })
    expect(bedLine(b)).toBe('A night seed: sleep reads grow it')
    expect(moonBedOf(undefined, 5).stage).toBe('sprout')
    expect(bedLine(moonBedOf(undefined, 12))).toBe('Sprigs of lavender: 12 of 20 sleep-read pages')
    expect(moonBedOf(undefined, 20).stage).toBe('ripe')
  })

  it('a pick fills the pantry and sows a night seed at the sleep-read pages so far; nothing before it is ripe', () => {
    expect(pickMoon(undefined, 10)).toBeUndefined()
    const v = pickMoon(undefined, 30)!
    expect(pantry(v)[MOON_FIRST]).toBe(KINDS[MOON_FIRST].yield)
    expect(v.m).toEqual([30, 1, moonSeed(1)])
    expect(moonBedOf(v, 30).stage).toBe('bare')
    // the other beds are untouched
    expect(v.b).toBeUndefined()
  })

  it('only sows night kinds, the same on every device, and every one of them in time', () => {
    const seen = new Set<number>()
    for (let p = 1; p < 60; p++) {
      expect(MOON_KINDS).toContain(moonSeed(p))
      seen.add(moonSeed(p))
    }
    expect(moonSeed(7)).toBe(moonSeed(7))
    expect(seen.size).toBe(MOON_KINDS.length)
  })

  it('never puts a night kind in the seed box, not even as a Choice tree bonus kind', () => {
    const all = seedBox({ c: RECIPES.map(() => 1) }, { pages: 0, rare: 0, kinds: 40, harvest: 0, beds: 0 })
    expect(all.some((kk) => KINDS[kk].night)).toBe(false)
    for (let p = 0; p < 200; p++) expect(KINDS[surpriseSeed({ c: [1] }, 0, p, quiet)].night).toBeFalsy()
  })

  it('a bedtime recipe cooks from the moonlit bed', () => {
    const milk = RECIPES.findIndex((r) => r.id === 'warmmilk')
    let v = pickMoon(undefined, 20)
    expect(canCook(v, milk)).toBe(true)
    v = cook(v, milk)
    expect(v?.c?.[milk]).toBe(1)
    expect(pantry(v)[MOON_FIRST]).toBe(0)
  })
})
