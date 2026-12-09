import { describe, expect, it } from 'vitest'
import { EMPTY_PREDICT, activeTop, cleanPredict, cleanTop, flagOf, newBracket, predictBytes, seedOf, setFlag, setName, setSeed, topSource } from './predict'
import { TOP32 } from './top32'

/** T-0172 (D-0137): a newer PDC top 32 saved with the brackets; the newer of it and the built-in one is used. */

const later = (d: number) => `2027-01-${String(d).padStart(2, '0')}`
const list = (updated: string) => ({
  updated,
  players: Array.from({ length: 32 }, (_, i): [string, string] => [i === 0 ? 'New Number One' : `Player ${'x'.repeat(18)}${i}`, 'nl']),
})

describe('the saved top 32 (D-0137)', () => {
  it('the cleaner keeps only a day and exactly 32 different names with known countries', () => {
    expect(cleanTop(list(later(1)))).toEqual(list(later(1)))
    expect(cleanTop({ ...list(later(1)), updated: 'soon' })).toBeNull()
    expect(cleanTop({ ...list(later(1)), players: list(later(1)).players.slice(1) })).toBeNull()
    const dup = list(later(1))
    dup.players[5] = ['new  number ONE', 'nl']
    expect(cleanTop(dup)).toBeNull()
    const bad = list(later(1))
    bad.players[3] = ['Someone', 'xx']
    expect(cleanTop(bad)).toBeNull()
    expect(cleanPredict({ ...EMPTY_PREDICT, top: list(later(1)) }).top).toEqual(list(later(1)))
    expect(cleanPredict({ ...EMPTY_PREDICT, top: { updated: later(1) } }).top).toBeUndefined()
  })

  it('the newer wins: the saved list from the built-in day on, else the built-in one', () => {
    expect(activeTop(EMPTY_PREDICT)).toBe(TOP32)
    expect(topSource(EMPTY_PREDICT)).toBe('built-in')
    expect(topSource({ top: cleanTop(list(later(1)))! })).toBe('saved')
    expect(topSource({ top: cleanTop(list(TOP32.updated))! })).toBe('saved')
    expect(activeTop({ top: cleanTop(list('2025-01-01'))! })).toBe(TOP32)
  })

  it('seeds and flags follow the list in use; her typed seeds and chosen flags still win', () => {
    const top = cleanTop(list(later(1)))!
    const p = { ...EMPTY_PREDICT, top }
    let b = setName(setName(newBracket('w', '2026-12-11', { size: 32 }), 0, 'New Number One'), 1, 'Luke Littler')
    expect(seedOf(b, 0, activeTop(p))).toBe(1)
    expect(seedOf(b, 1, activeTop(p))).toBeNull()
    // the built-in list still gives Littler seed 1
    expect(seedOf(b, 1)).toBe(1)
    expect(flagOf(p, 'New Number One')).toBe('nl')
    expect(flagOf(p, 'Luke Littler')).toBeNull()
    expect(flagOf(setFlag(p, 'New Number One', 'be'), 'New Number One')).toBe('be')
    b = setSeed(b, 0, 5, top)
    expect(seedOf(b, 0, top)).toBe(5)
    b = setSeed(b, 0, null, top)
    expect(seedOf(b, 0, top)).toBeNull()
  })

  it('is small: well under 2 kB of the budget', () => {
    expect(predictBytes(cleanTop(list(later(1))))).toBeLessThan(2 * 1024)
  })
})
