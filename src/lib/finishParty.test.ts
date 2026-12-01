import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { earnedLine, earnedParts, fanBooks, finishCopies, finishedSeries, partyFinishes, partyHeading, partySaid } = await import('./finishParty')
const { pendingRatings, askedPatch } = await import('./ratingAsk')
const { statusPatch } = await import('./library')

/** The finishing party (T-0134, D-0102 §1–4). */

const TODAY = '2026-12-01'

const book = (id: string, over: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#333',
  status: 'reading',
  addedAt: 0,
  ...over,
})
const finished = (b: Book, day = TODAY): Book => ({ ...b, ...statusPatch(b, 'read', day) })
const wot = (n: number, over: Partial<Book> = {}) =>
  book(`w${n}`, { title: `Wheel of Time ${n}`, series: 'Wheel of Time', seriesIndex: n, status: 'want', ...over })
const readWot = (n: number, over: Partial<Book> = {}) => wot(n, { status: 'read', finished: ['2026-11-20'], readCount: 1, ...over })

describe('party: which finishes get one', () => {
  it('is exactly the rating question’s list, earliest first, including a book she marked Read herself', () => {
    const synced = finished(book('a'), '2026-11-20')
    const herself = finished(book('b'), TODAY)
    const older = book('c', { status: 'read', finished: ['2026-01-01'] })
    const shelf = [herself, synced, older, book('d')]
    expect(partyFinishes(shelf).map((b) => b.id)).toEqual(pendingRatings(shelf).map((b) => b.id))
    expect(partyFinishes(shelf).map((b) => b.id)).toEqual(['a', 'b'])
  })

  it('a finish already asked about (ratingAsked) gets none', () => {
    const b = finished(book('a'))
    expect(partyFinishes([{ ...b, ...askedPatch(b) }])).toEqual([])
  })

  it('a sleep read gets none, ticked itself or through its series (Hanna, 28 Nov 2026)', () => {
    expect(partyFinishes([finished(book('a', { sleepRead: true }))])).toEqual([])
    const series = [finished(wot(1, { status: 'reading', sleepSeries: 'wheel of time' })), wot(2, { sleepSeries: 'wheel of time' })]
    expect(pendingRatings(series).map((b) => b.id)).toEqual(['w1'])
    expect(partyFinishes(series)).toEqual([])
  })
})

describe('party: the earned line', () => {
  it('lists only parts with something to say, in their order', () => {
    expect(earnedParts({ copies: 0, rescued: false, egg: null })).toEqual([])
    expect(earnedLine(earnedParts({ copies: 34, rescued: true, egg: { kind: 'next', line: 'Next egg: 2 more books' } }))).toBe(
      '📚 34 copies in your shop · 🛟 Rescued! +40 coins · 🥚 Next egg: 2 more books',
    )
    expect(earnedLine(earnedParts({ copies: 1, rescued: false, egg: { kind: 'new' } }))).toBe('📚 1 copy in your shop · 🥚 New egg!')
    expect(earnedLine(earnedParts({ copies: 0, rescued: false, egg: { kind: 'next', line: 'Next egg: 1 more book' } }))).toBe('🥚 Next egg: 1 more book')
  })

  it('names the gold stone a finish lays on the garden path, and the lantern of the big party (T-0135 Done when 7)', () => {
    expect(earnedLine(earnedParts({ copies: 34, rescued: false, goldStone: true }))).toBe('📚 34 copies in your shop · ✨ A gold stone')
    expect(earnedLine(earnedParts({ copies: 0, rescued: false, goldStone: true, lantern: true }))).toBe('✨ A gold stone · 🏮 A lantern')
    // no gold stone (a finish with no day): no lantern either
    expect(earnedParts({ copies: 0, rescued: false, goldStone: false, lantern: true })).toEqual([])
    const b = book('h', { title: 'The Hobbit', status: 'read', readCount: 1 })
    expect(partySaid(b, null, earnedParts({ copies: 0, rescued: false, goldStone: true, lantern: true }))).toBe(
      'Finished: The Hobbit. A gold stone in your garden. A lantern in your garden.',
    )
  })

  it('counts the copies the finish put on sale that day: banked minutes plus twenty', () => {
    // 60 pages read over two days: 90 minutes = 15 copies, banked until the finish, plus 20
    const b = book('a', { status: 'read', pages: 60, finished: [TODAY], readingLog: { '2026-11-30': 0.5, [TODAY]: 0.5 } })
    expect(finishCopies(b, [b], TODAY)).toBe(35)
    // before the shop opened: nothing
    const early = { ...b, finished: ['2026-11-01'], readingLog: { '2026-11-01': 1 } }
    expect(finishCopies(early, [early], '2026-11-01')).toBe(0)
  })

  it('reads once for a screen reader, without emoji', () => {
    const b = book('h', { title: 'The Hobbit', status: 'read', readCount: 1 })
    const parts = earnedParts({ copies: 34, rescued: true, egg: { kind: 'next', line: 'Next egg: 2 more books' } })
    expect(partySaid(b, null, parts)).toBe('Finished: The Hobbit. 34 copies in your shop. Rescued, 40 coins. Next egg: 2 more books.')
    expect(partyHeading(b, null)).toBe('Finished!')
    expect(partyHeading({ ...b, readCount: 2 }, null)).toBe('Read again!')
  })
})

describe('party: the bigger party for the last book of a series', () => {
  it('the last book of a series (every book that is out read, 2+ books) is the big party', () => {
    const shelf = [readWot(1), readWot(2), readWot(3)]
    const row = finishedSeries(shelf[2], shelf, TODAY)
    expect(row?.name).toBe('Wheel of Time')
    expect(partyHeading(shelf[2], row)).toBe('Series finished!')
    expect(partySaid(shelf[2], row, earnedParts({ copies: 34, rescued: false }))).toBe(
      'Series finished: Wheel of Time. Finished: Wheel of Time 3. 34 copies in your shop.',
    )
  })

  it('a middle book is not', () => {
    const shelf = [readWot(1), readWot(2), wot(3)]
    expect(finishedSeries(shelf[1], shelf, TODAY)).toBeNull()
  })

  it('a book of the series not out yet does not stop it; a number missing in between does', () => {
    const shelf = [readWot(1), readWot(2), wot(3, { releaseDate: '2027-05-01' })]
    expect(finishedSeries(shelf[1], shelf, TODAY)).not.toBeNull()
    const gap = [readWot(1), readWot(3)]
    expect(finishedSeries(gap[1], gap, TODAY)).toBeNull()
  })

  it('a standalone and a sleep series are never the big party', () => {
    const alone = book('x', { status: 'read', finished: [TODAY] })
    expect(finishedSeries(alone, [alone], TODAY)).toBeNull()
    const sleepy = [readWot(1, { sleepSeries: 'wheel of time' }), readWot(2, { sleepSeries: 'wheel of time' })]
    expect(finishedSeries(sleepy[1], sleepy, TODAY)).toBeNull()
  })

  it('fans at most seven covers: the first six and the last', () => {
    const shelf = Array.from({ length: 9 }, (_, i) => readWot(i + 1))
    const row = finishedSeries(shelf[8], shelf, TODAY)!
    expect(fanBooks(row).map((b) => b.id)).toEqual(['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w9'])
  })
})
