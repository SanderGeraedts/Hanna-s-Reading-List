import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_SIZE, askWindow, cleanEntries, entriesKey, readEntries, roundsFor, setEntry, sizeOf, skipped, writeEntries } from './entries'

/** "How many players?" (Hanna, 29 November): one choice per knock-out window, on this device. */

const matchplay = { code: 'm', start: '2027-07-10', end: '2027-07-31' }
const league = { code: 'p', start: '2027-07-08', end: '2027-09-30' }

afterEach(() => localStorage.clear())

describe('the choice', () => {
  it('is 32 players until she picks; a pick or "skip" is kept per window', () => {
    expect(sizeOf({}, matchplay)).toBe(DEFAULT_SIZE)
    const e = setEntry({}, matchplay, 128, '2027-07-05')
    expect(sizeOf(e, matchplay)).toBe(128)
    expect(sizeOf(e, { code: 'm', start: '2028-07-10' })).toBe(32)
    const s = setEntry(e, matchplay, 'skip', '2027-07-06')
    expect(skipped(s, matchplay)).toBe(true)
    expect(sizeOf(s, matchplay)).toBe(32)
  })

  it('can no longer change once the tournament has started', () => {
    const e = setEntry({}, matchplay, 64, '2027-07-09')
    expect(setEntry(e, matchplay, 8, '2027-07-10')).toBe(e)
  })

  it('makes 3 rounds for 8 players, 5 for 32 and 10 for 1024', () => {
    expect([8, 16, 32, 64, 128, 256, 512, 1024].map(roundsFor)).toEqual([3, 4, 5, 6, 7, 8, 9, 10])
  })

  it('drops anything odd that was stored', () => {
    expect(cleanEntries({ 'm:2027-07-10': 64, 'm:2027-07-11': 33, 'x:bad': 8, 'w:2026-12-11': 'skip', 'u:2027-03-01': 'maybe' })).toEqual({
      'm:2027-07-10': 64,
      'w:2026-12-11': 'skip',
    })
    expect(cleanEntries(null)).toEqual({})
    expect(cleanEntries([1, 2])).toEqual({})
  })

  it('lives in this device\'s storage, and broken storage gives none', () => {
    writeEntries({ 'm:2027-07-10': 256 })
    expect(readEntries()).toEqual({ 'm:2027-07-10': 256 })
    localStorage.setItem(entriesKey, '{not json')
    expect(readEntries()).toEqual({})
  })
})

describe('when the card asks', () => {
  it('from 7 days to 1 day before a knock-out, never for the Premier League', () => {
    expect(askWindow([matchplay, league], '2027-07-02')).toBeNull()
    expect(askWindow([matchplay, league], '2027-07-03')).toEqual(matchplay)
    expect(askWindow([matchplay, league], '2027-07-09')).toEqual(matchplay)
    expect(askWindow([matchplay, league], '2027-07-10')).toBeNull()
    expect(askWindow([league], '2027-07-05')).toBeNull()
  })
})
