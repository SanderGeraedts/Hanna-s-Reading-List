import { beforeEach, describe, expect, it } from 'vitest'
import { BLOCK_USE_KEY, cleanUses, daysFrom, foldedAway, loadUses, noteShown, noteUsed, saveUses, type BlockUses } from './blockFold'

/** a day `n` days after 1 Dec 2026 */
const day = (n: number) => new Date(Date.UTC(2026, 11, 1 + n)).toISOString().slice(0, 10)

/** shown every day from day 0 to day `to` (as opening the dashboard daily does) */
const daily = (ids: Parameters<typeof noteShown>[1], to: number, from = 0, uses: BlockUses = {}) => {
  for (let d = from; d <= to; d++) uses = noteShown(uses, ids, day(d))
  return uses
}

describe('blocks fold away by themselves after 14 days untapped', () => {
  it('counts whole days', () => {
    expect(daysFrom('2026-12-01', '2026-12-15')).toBe(14)
    expect(daysFrom('2026-12-31', '2027-01-01')).toBe(1)
  })

  it('a brand-new block starts its 14 days on the first day it is shown: nothing folds on day one', () => {
    expect(foldedAway({}, ['fact'], day(0))).toEqual([])
    const uses = noteShown({}, ['fact'], day(0))
    expect(uses.fact).toEqual({ from: day(0), seen: day(0) })
    expect(foldedAway(uses, ['fact'], day(0))).toEqual([])
  })

  it('folds on day 14 without a tap, not on day 13', () => {
    expect(foldedAway(daily(['fact'], 13), ['fact'], day(13))).toEqual([])
    expect(foldedAway(daily(['fact'], 14), ['fact'], day(14))).toEqual(['fact'])
  })

  it('a tap starts the two weeks again', () => {
    let uses = daily(['fact', 'pile'], 10)
    uses = noteUsed(uses, 'fact', day(10))
    uses = daily(['fact', 'pile'], 14, 11, uses)
    expect(foldedAway(uses, ['fact', 'pile'], day(14))).toEqual(['pile'])
    expect(foldedAway(daily(['fact', 'pile'], 24, 15, uses), ['fact', 'pile'], day(24))).toEqual(['fact', 'pile'])
  })

  it('bringing a block back from More (a tap) unfolds it straight away', () => {
    let uses = daily(['fact'], 20)
    expect(foldedAway(uses, ['fact'], day(20))).toEqual(['fact'])
    uses = noteUsed(uses, 'fact', day(20))
    expect(foldedAway(uses, ['fact'], day(20))).toEqual([])
  })

  it('never folds Waiting for you, nor a block kept (her favourites)', () => {
    const uses = daily(['waiting', 'fact', 'pile'], 30)
    expect(foldedAway(uses, ['waiting', 'fact', 'pile'], day(30), ['pile'])).toEqual(['fact'])
  })

  it('a block that was away two weeks or more starts fresh when it comes back', () => {
    // shown for a week, then quiet (nothing to say) for three weeks
    let uses = daily(['lent'], 6)
    expect(foldedAway(uses, ['lent'], day(27))).toEqual([])
    uses = noteShown(uses, ['lent'], day(27))
    expect(uses.lent).toEqual({ from: day(27), seen: day(27) })
    expect(foldedAway(daily(['lent'], 40, 28, uses), ['lent'], day(40))).toEqual([])
    expect(foldedAway(daily(['lent'], 41, 28, uses), ['lent'], day(41))).toEqual(['lent'])
  })

  it('a folded block stays folded while it keeps being noted as shown (in the More row)', () => {
    const uses = daily(['fact'], 60)
    expect(foldedAway(uses, ['fact'], day(60))).toEqual(['fact'])
  })

  it('a few days without opening the app do not reset the clock', () => {
    let uses = daily(['fact'], 3)
    uses = daily(['fact'], 14, 12, uses)
    expect(foldedAway(uses, ['fact'], day(14))).toEqual(['fact'])
  })

  it('noteShown and noteUsed give back the same object when nothing changes', () => {
    const uses = noteShown({}, ['fact'], day(0))
    expect(noteShown(uses, ['fact'], day(0))).toBe(uses)
    expect(noteUsed(uses, 'fact', day(0))).toBe(uses)
  })

  it('odd saved marks are dropped, so old or broken data still loads', () => {
    expect(cleanUses(null)).toEqual({})
    expect(cleanUses([1, 2])).toEqual({})
    expect(cleanUses({ fact: { from: day(0), seen: day(1) }, pile: { from: 'x', seen: day(1) }, lent: 3 })).toEqual({
      fact: { from: day(0), seen: day(1) },
    })
  })
})

describe('kept per device', () => {
  beforeEach(() => localStorage.clear())

  it('saves and loads', () => {
    saveUses({ fact: { from: day(0), seen: day(2) } })
    expect(loadUses()).toEqual({ fact: { from: day(0), seen: day(2) } })
  })

  it('loads nothing from broken storage', () => {
    localStorage.setItem(BLOCK_USE_KEY, '{nope')
    expect(loadUses()).toEqual({})
  })
})
