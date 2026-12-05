import { describe, expect, it } from 'vitest'
import { DARTS_BANDANA, OUTFITS, door24Opened, earnedOutfits, outfitOf, winsToCelebrate, wornKey, wornOutfit } from './outfits'
import { cleanDog, mergeDog } from './store'
import { LEVEL_NAMES } from './friendship'

describe('earning her outfits', () => {
  it('gives the bandanas at friendship levels, lilac first and pink at Best friend', () => {
    expect(earnedOutfits({ level: 1, routesFinished: 0, door24: false })).toEqual([])
    expect(earnedOutfits({ level: 2, routesFinished: 0, door24: false })).toEqual(['l'])
    expect(earnedOutfits({ level: 5, routesFinished: 0, door24: false })).toEqual(['l', 'm'])
    expect(earnedOutfits({ level: 10, routesFinished: 0, door24: false })).toEqual(['l', 'm', 'p', 'u', 'k'])
  })

  it('names the right level on every locked bandana', () => {
    const levels: Record<string, number> = { l: 2, m: 4, p: 6, u: 8, k: 10 }
    for (const o of OUTFITS.filter((x) => x.kind === 'bandana')) expect(o.how).toBe(`At ${LEVEL_NAMES[levels[o.letter] - 1]}`)
  })

  it('gives the raincoat after the first finished route and the sweater after door 24', () => {
    expect(earnedOutfits({ level: 1, routesFinished: 1, door24: false })).toEqual(['r'])
    expect(earnedOutfits({ level: 1, routesFinished: 0, door24: true })).toEqual(['x'])
  })

  it('opens door 24 with a reading day on or after 24 December, never before or in the future', () => {
    expect(door24Opened(['2026-12-23', '2026-11-30'], '2026-12-31')).toBe(false)
    expect(door24Opened(['2026-12-24'], '2026-12-31')).toBe(true)
    expect(door24Opened(['2026-12-27'], '2026-12-31')).toBe(true)
    expect(door24Opened(['2026-12-24'], '2026-12-20')).toBe(false)
    // a year later it is still hers
    expect(door24Opened(['2026-12-25', '2027-03-01'], '2027-06-01')).toBe(true)
  })
})

describe('what she wears', () => {
  const all = ['l', 'm', 'p', 'u', 'k', 'r', 'x']
  it('wears her pick, and nothing she has not earned', () => {
    expect(wornOutfit({ pick: 'm', earned: all, rainyWalk: false, dartsDay: false })).toEqual({ bandana: outfitOf('m')!.colour })
    expect(wornOutfit({ pick: 'x', earned: all, rainyWalk: false, dartsDay: false })).toEqual({ coat: 'sweater' })
    expect(wornOutfit({ pick: 'k', earned: ['l'], rainyWalk: false, dartsDay: false })).toEqual({})
    expect(wornOutfit({ earned: all, rainyWalk: false, dartsDay: false })).toEqual({})
  })

  it('puts the raincoat on by itself on a rainy walk, once earned', () => {
    expect(wornOutfit({ earned: all, rainyWalk: true, dartsDay: false })).toEqual({ coat: 'raincoat' })
    expect(wornOutfit({ pick: 'x', earned: all, rainyWalk: true, dartsDay: false })).toEqual({ coat: 'raincoat' })
    // her bandana stays on with it
    expect(wornOutfit({ pick: 'l', earned: all, rainyWalk: true, dartsDay: false })).toEqual({ coat: 'raincoat', bandana: outfitOf('l')!.colour })
    expect(wornOutfit({ earned: ['l'], rainyWalk: true, dartsDay: false })).toEqual({})
  })

  it('puts the darts bandana on on a darts day, earned or not, in place of a bandana', () => {
    expect(wornOutfit({ earned: [], rainyWalk: false, dartsDay: true })).toEqual({ darts: true })
    expect(wornOutfit({ pick: 'p', earned: all, rainyWalk: false, dartsDay: true })).toEqual({ darts: true })
    expect(wornOutfit({ pick: 'x', earned: all, rainyWalk: false, dartsDay: true })).toEqual({ coat: 'sweater', darts: true })
    expect(DARTS_BANDANA.colour).toMatch(/^#[0-9a-f]{6}$/)
  })

  it('keys what she wears so a view redraws only on a change', () => {
    expect(wornKey({})).toBe(wornKey({}))
    expect(wornKey({ darts: true })).not.toBe(wornKey({}))
  })
})

describe('her happy spin after a match win', () => {
  it('celebrates each new win once, and nothing on a new device', () => {
    expect(winsToCelebrate(4, null)).toBe(0)
    expect(winsToCelebrate(4, 4)).toBe(0)
    expect(winsToCelebrate(5, 4)).toBe(1)
    expect(winsToCelebrate(12, 4)).toBe(3)
  })
})

describe('her pick in the dog key', () => {
  it('keeps a known outfit letter and drops anything else', () => {
    expect(cleanDog({ n: 'Pip', o: 'l' })?.o).toBe('l')
    expect(cleanDog({ n: 'Pip', o: 'z' })?.o).toBeUndefined()
    expect(cleanDog({ n: 'Pip', o: 'lm' })?.o).toBeUndefined()
    expect(cleanDog({ n: 'Pip', o: 3 })?.o).toBeUndefined()
  })

  it('still loads a dog saved before outfits', () => {
    expect(cleanDog({ n: 'Pip', p: 120 })).toEqual({ n: 'Pip', p: 120 })
  })

  it('takes the newer copy’s pick, so None can be chosen', () => {
    expect(mergeDog({ n: 'Pip', o: 'l' }, { n: 'Pip' })?.o).toBeUndefined()
    expect(mergeDog({ n: 'Pip' }, { n: 'Pip', o: 'x' })?.o).toBe('x')
  })
})

describe('the Piet cap on 5 December (Hanna, 5 December 2026)', () => {
  it('goes on by itself on 5 December, with whatever else she wears, and changes the look key', () => {
    expect(wornOutfit({ pick: 'x', earned: ['x'], rainyWalk: false, dartsDay: false, sinterklaasEve: true })).toEqual({ coat: 'sweater', pietCap: true })
    expect(wornOutfit({ earned: [], rainyWalk: false, dartsDay: true, sinterklaasEve: true })).toEqual({ darts: true, pietCap: true })
    expect(wornOutfit({ earned: [], rainyWalk: false, dartsDay: false })).toEqual({})
    expect(wornKey({ pietCap: true })).not.toBe(wornKey({}))
  })
})

describe('the bow tie on her concert days (Hanna, 5 December 2026)', () => {
  it('goes on by itself in place of a bandana, keeps a coat, and changes the look key', () => {
    expect(wornOutfit({ pick: 'l', earned: ['l'], rainyWalk: false, dartsDay: true, concertDay: true })).toEqual({ bowTie: true })
    expect(wornOutfit({ pick: 'x', earned: ['x'], rainyWalk: false, dartsDay: false, concertDay: true, sinterklaasEve: true })).toEqual({ coat: 'sweater', bowTie: true, pietCap: true })
    expect(wornKey({ bowTie: true })).not.toBe(wornKey({}))
  })
})
