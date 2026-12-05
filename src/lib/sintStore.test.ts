import { describe, expect, it } from 'vitest'
import {
  cleanSint,
  mergeSint,
  pepernootCollected,
  pepernotenIn,
  shoeOffsets,
  shoeOutOn,
  sintFor,
  sintToSaveBack,
  withBookUnwrapped,
  withPepernoot,
  withShoeOut,
} from './sintStore'
import { byteSize, cleanExtras, extrasEntry, extrasEmpty, extrasOf } from './extras'

/** Her Sinterklaas weeks in the synced extras (Hanna, 5 December 2026). */

describe('the sint record', () => {
  it('keeps her shoe evenings as bits from the intocht, each once', () => {
    let r = withShoeOut(undefined, 2026, 0)
    r = withShoeOut(r, 2026, 3)
    r = withShoeOut(r, 2026, 3)
    expect(r).toEqual({ y: 2026, e: 0b1001 })
    expect(shoeOffsets(r, 2026)).toEqual([0, 3])
    expect(shoeOutOn(r, 2026, 3)).toBe(true)
    expect(shoeOutOn(r, 2026, 1)).toBe(false)
    // another year knows nothing of them
    expect(shoeOutOn(r, 2027, 3)).toBe(false)
    expect(withShoeOut(r, 2026, 99)).toEqual(r)
  })

  it('keeps her collected pepernoten, at most three a day, and counts them', () => {
    let r = withPepernoot(undefined, 2026, 2, 0)
    r = withPepernoot(r, 2026, 2, 2)
    r = withPepernoot(r, 2026, 0, 1)
    expect(r.p).toBe('205')
    expect(pepernootCollected(r, 2026, 2, 2)).toBe(true)
    expect(pepernootCollected(r, 2026, 2, 1)).toBe(false)
    expect(pepernotenIn(r)).toBe(3)
    expect(withPepernoot(r, 2026, 2, 3)).toEqual(r)
  })

  it('starts a new year fresh and carries last year’s pepernoten into the tally', () => {
    const last = { y: 2026, e: 7, p: '31', t: 4, b: 1 as const }
    expect(sintFor(last, 2027)).toEqual({ y: 2027, t: 7 })
    expect(withShoeOut(last, 2027, 1)).toEqual({ y: 2027, t: 7, e: 2 })
    expect(sintFor(last, 2026)).toBe(last)
  })

  it('cleans what a device sends: bad keys go, an empty year stays a year', () => {
    expect(cleanSint(null)).toBeUndefined()
    expect(cleanSint({ y: 'x' })).toBeUndefined()
    expect(cleanSint({ y: 2026, e: -1, p: '9x', t: 1.5, b: 2, extra: 1 })).toEqual({ y: 2026 })
    expect(cleanSint({ y: 2026, e: 5, p: '1200', t: 3, b: 1 })).toEqual({ y: 2026, e: 5, p: '12', t: 3, b: 1 })
  })

  it('merges two devices: bits ORed, the newer year wins with the older one carried in', () => {
    expect(mergeSint({ y: 2026, e: 1, p: '1' }, { y: 2026, e: 4, p: '02', b: 1 })).toEqual({ y: 2026, e: 5, p: '12', b: 1 })
    expect(mergeSint({ y: 2026, p: '7' }, { y: 2027, e: 1 })).toEqual({ y: 2027, e: 1, t: 3 })
    expect(mergeSint(undefined, { y: 2026, e: 1 })).toEqual({ y: 2026, e: 1 })
    // nothing new here: nothing to save back
    expect(sintToSaveBack({ y: 2026, e: 5 }, { y: 2026, e: 1 })).toBeUndefined()
    expect(sintToSaveBack({ y: 2026, e: 1 }, { y: 2026, e: 4 })).toEqual({ y: 2026, e: 5 })
    expect(withBookUnwrapped(undefined, 2026)).toEqual({ y: 2026, b: 1 })
  })

  it('rides in the extras entry and comes back the same, small', () => {
    const sint = { y: 2026, e: 2 ** 22 - 1, p: '7777777777777777777777', t: 120, b: 1 as const }
    const entry = extrasEntry({ sint }, 2026)
    expect(extrasEmpty({ sint })).toBe(false)
    const back = cleanExtras(JSON.parse(JSON.stringify(entry)), 2026)
    expect(back.sint).toEqual(sint)
    expect(extrasOf([entry]).sint).toEqual(sint)
    expect(byteSize(sint)).toBeLessThan(100)
  })
})
