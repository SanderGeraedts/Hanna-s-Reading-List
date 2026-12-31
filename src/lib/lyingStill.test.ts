import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { statusByHand } from './library'
import { mergeBooks } from './merge'
import { cleanStillShown, lyingStill, movedOn, stillAnswered, withShown } from './lyingStill'
import { cleanSlow, mergeSlow, setSlow, slowOn, slowToSaveBack } from './slowBooksStore'

/** "Still in the mood for this one?" (T-0294), and the two switches of Slow books. */

const NO = new Set<string>()
const book = (id: string, over: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#123456', status: 'reading', addedAt: 1, ...over })
const still = book('still', { started: ['2026-06-01'], readingLog: { '2026-06-10': 0.2 }, progress: 0.2 })
const other = book('other', { started: ['2026-06-01'], readingLog: { '2026-06-19': 0.1, '2026-06-30': 0.1 } })
const ask = (books: Book[], today: string, more = {}) => lyingStill(books, NO, { today, ...more })?.book.id ?? null

describe('the book that lies still', () => {
  it('comes on day 10, not on day 9', () => {
    expect(ask([still, other], '2026-06-19')).toBeNull()
    expect(ask([still, other], '2026-06-20')).toBe('still')
  })
  it('counts from the start when nothing was logged, and stays away when neither is known', () => {
    expect(ask([book('new', { started: ['2026-06-10'] }), other], '2026-06-20')).toBe('new')
    expect(ask([book('old'), other], '2026-06-20')).toBeNull()
  })
  it('only when she read something else in those 10 days', () => {
    expect(ask([still], '2026-06-20')).toBeNull()
    // the other book's last day was the 19th: on the 29th it is out of the 10 days (20 to 29 June)
    const quiet = { ...other, readingLog: { '2026-06-19': 0.1 } }
    expect(ask([still, quiet], '2026-06-28')).toBe('still')
    expect(ask([still, quiet], '2026-06-29')).toBeNull()
  })
  it('a sleep read is not asked about, and is not something else', () => {
    const asleep = { ...still, id: 'asleep' }
    expect(lyingStill([asleep, other], new Set(['asleep']), { today: '2026-06-20' })).toBeNull()
    expect(lyingStill([still, other], new Set(['other']), { today: '2026-06-20' })).toBeNull()
  })
  it('only books on Reading, and one at a time: the longest', () => {
    const longer = { ...still, id: 'longer', readingLog: { '2026-06-05': 0.1 } }
    expect(ask([still, longer, other], '2026-06-25')).toBe('longer')
    for (const status of ['paused', 'want', 'read', 'dnf'] as const) expect(ask([{ ...still, status }, other], '2026-06-25')).toBeNull()
  })
  it('holiday days do not count', () => {
    const holiday = { f: '2026-06-12', t: '2026-06-16' }
    expect(ask([still, other], '2026-06-24', { holiday })).toBeNull()
    expect(ask([still, { ...other, readingLog: { '2026-06-25': 0.1 } }], '2026-06-25', { holiday })).toBe('still')
  })
  it('an answer is for this read; a read again may be asked once more', () => {
    const answered = { ...still, ...stillAnswered(still) }
    expect(answered.stillAsked).toBe('2026-06-01')
    expect(ask([answered, other], '2026-06-30')).toBeNull()
    expect(ask([{ ...answered, started: ['2026-06-01', '2026-06-15'] }, other], '2026-06-30')).toBe('still')
  })
  it('a book picked up after a pause: 10 days from then', () => {
    for (const status of ['paused', 'dnf'] as const) {
      const back = { ...still, status, ...statusByHand({ ...still, status }, 'reading', '2026-06-20') }
      expect(ask([back, other], '2026-06-20')).toBeNull()
      expect(ask([back, other], '2026-06-29')).toBeNull()
      expect(ask([back, other], '2026-06-30')).toBe('still')
      // her answer takes the place of the resume, also when two copies meet
      const answered = { ...back, ...stillAnswered(back) }
      expect(ask([answered, other], '2026-06-30')).toBeNull()
      expect(mergeBooks(back, answered).stillAsked).toBe('2026-06-01')
    }
  })
  it('an answered read is not asked about again after a pause, a read again is', () => {
    const paused = { ...still, ...stillAnswered(still), status: 'paused' as const }
    const back = { ...paused, ...statusByHand(paused, 'reading', '2026-06-12') }
    expect(back.stillAsked).toBe('2026-06-01')
    expect(ask([back, other], '2026-06-30')).toBeNull()
    expect(statusByHand(book('w', { status: 'want' }), 'reading', '2026-06-12')).toEqual({ status: 'reading', started: ['2026-06-12'] })
  })
  it('around New Year', () => {
    const b = book('b', { started: ['2026-12-22'] })
    const o = book('o', { readingLog: { '2026-12-30': 0.1 } })
    expect([ask([b, o], '2026-12-31'), ask([b, o], '2027-01-01')]).toEqual([null, 'b'])
  })
  it('progress logged elsewhere is an answer too, on the device that asked', () => {
    const l = lyingStill([still, other], NO, { today: '2026-06-20' })!
    const shown = cleanStillShown(JSON.parse(JSON.stringify(withShown({ gone: 'x|y' }, l, [still, other]))))
    expect(shown).toEqual({ still: '2026-06-01|2026-06-10' })
    expect(movedOn(shown, l)).toBe(false)
    expect(movedOn(shown, { ...l, since: '2026-06-21' })).toBe(true)
    expect(movedOn(shown, { book: { ...still, started: ['2026-08-01'] }, since: '2026-08-01' })).toBe(false)
    expect(cleanStillShown('x')).toEqual({})
  })
  it('two copies merged into one keep the answer', () => {
    expect(mergeBooks(book('a'), book('b', { stillAsked: '2026-06-01' })).stillAsked).toBe('2026-06-01')
  })
})

describe('the switches', () => {
  it('are on until she turns one off', () => {
    expect([slowOn(undefined, 'h'), slowOn(undefined, 'q')]).toEqual([true, true])
    const off = setSlow(undefined, 'h', false, 100)
    expect(off).toEqual({ h: 0, u: 100 })
    expect(setSlow(off, 'h', true, 50)).toEqual({ u: 101 })
  })
  it('the newest change wins; one the server lost goes back up', () => {
    const old = { h: 0 as const, u: 1 }
    const on = { u: 2 }
    expect(mergeSlow(old, on)).toEqual(on)
    expect(slowToSaveBack(undefined, on)).toEqual(on)
    expect(slowToSaveBack(old, on)).toEqual(on)
    expect(slowToSaveBack(on, old)).toBeUndefined()
    expect(slowToSaveBack(undefined, undefined)).toBeUndefined()
  })
  it('reads bad values as nothing', () => {
    for (const x of [null, 1, 'x', {}, { h: 0 }, { u: -1 }]) expect(cleanSlow(x)).toBeUndefined()
    expect(cleanSlow({ h: 1, q: 0, u: 5, z: 1 })).toEqual({ q: 0, u: 5 })
  })
})
