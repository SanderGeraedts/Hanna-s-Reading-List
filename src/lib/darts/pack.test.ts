import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { dartsPack } from './pack'
import type { PackInput } from './pack'
import { DARTS_GROUPS, dartsGroupOf, dartsGroups, oneEightyBooks } from './arrange'
import { RAINBOW, bestBarrel, chosenFlight, earnedBarrels, earnedFlights, nextFlights } from './rewards'
import type { DartsRecord } from './rewards'

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: id,
  authors: ['A'],
  color: '#888',
  status: 'read',
  addedAt: 0,
  ...extra,
})

function run(over: Partial<PackInput>) {
  const input: PackInput = {
    books: [],
    sleep: new Set(),
    year: 2026,
    from: '2026-01-01',
    upTo: '2026-12-31',
    pagesOn: () => 0,
    usualOn: () => 30,
    checkouts: [],
    ...over,
  }
  return Object.fromEntries(dartsPack(input).map((c) => [c.id, c.on]))
}

describe('darts challenge pack', () => {
  it('Double Top: two books in one Saturday–Sunday weekend', () => {
    // 2026-12-05 is a Saturday
    const books = [book('a', { finished: ['2026-12-05'] }), book('b', { finished: ['2026-12-06'] })]
    expect(run({ books })['double-top']).toBe('2026-12-06')
    // Sunday then the next Saturday is two weekends
    const apart = [book('a', { finished: ['2026-12-06'] }), book('b', { finished: ['2026-12-12'] })]
    expect(run({ books: apart })['double-top']).toBeUndefined()
  })

  it('Robin Hood: two books on the same day', () => {
    const books = [book('a', { finished: ['2026-03-04'] }), book('b', { finished: ['2026-03-04'] })]
    expect(run({ books })['robin-hood']).toBe('2026-03-04')
  })

  it('Madhouse: a finish on a day she read 2 pages or fewer of it', () => {
    const books = [book('a', { pages: 200, finished: ['2026-02-10'], readingLog: { '2026-02-09': 0.99, '2026-02-10': 0.01 } })]
    expect(run({ books }).madhouse).toBe('2026-02-10')
    const more = [book('a', { pages: 200, finished: ['2026-02-10'], readingLog: { '2026-02-10': 0.5 } })]
    expect(run({ books: more }).madhouse).toBeUndefined()
  })

  it('Bed and Breakfast: exactly 26 pages in a day', () => {
    expect(run({ pagesOn: (d) => (d === '2026-06-01' ? 26 : d === '2026-06-02' ? 27 : 0) })['bed-and-breakfast']).toBe('2026-06-01')
  })

  it('Big Fish: a 170+ page checkout', () => {
    expect(run({ checkouts: [{ day: '2026-07-01', pages: 169 }, { day: '2026-07-09', pages: 170 }] })['big-fish']).toBe('2026-07-09')
  })

  it('Maximum: 3 × her usual day', () => {
    expect(run({ pagesOn: (d) => (d === '2026-08-01' ? 89 : d === '2026-08-02' ? 90 : 0) }).maximum).toBe('2026-08-02')
  })

  it('a sleep read never counts, nor a day before the kick-off or another year', () => {
    const books = [
      book('a', { finished: ['2026-03-04'] }),
      book('z', { finished: ['2026-03-04'] }),
      book('b', { finished: ['2025-03-04', '2026-01-04'] }),
      book('c', { finished: ['2026-01-04'] }),
    ]
    const got = run({ books, sleep: new Set(['z']), from: '2026-02-01' })
    expect(got['robin-hood']).toBeUndefined()
    expect(Object.values(got).every((v) => v === undefined)).toBe(true)
  })
})

describe('Arrange by darts', () => {
  const info = {
    bullseye: new Set(['b1']),
    checkout: new Set(['b1', 'c1']),
    bookOfTheMatch: new Set(['c1', 'm1']),
    oneEighty: new Set(['m1', 'x1']),
    tournament: new Set(['x1', 't1']),
    scored: new Set(['b1', 'c1', 'm1', 'x1', 't1', 'g1']),
  }
  it('puts each book in the first group that fits, in order', () => {
    expect(['b1', 'c1', 'm1', 'x1', 't1', 'g1', 'n1'].map((id) => dartsGroupOf(id, info))).toEqual([...DARTS_GROUPS])
    const groups = dartsGroups([book('n1'), book('b1')], info)
    expect(groups.get('n1')).toEqual({ key: 'darts-6', name: 'Not in a game yet', index: 6 })
    expect(groups.get('b1')?.index).toBe(0)
  })

  it('a 180 book is the book with the most pages that day', () => {
    const books = [book('a'), book('b')]
    const pages = (b: Book, d: string) => (d === '2026-12-01' ? (b.id === 'a' ? 40 : 60) : 0)
    expect([...oneEightyBooks(books, ['2026-12-01', '2026-12-02'], pages)]).toEqual(['b'])
  })
})

describe('flights and barrels', () => {
  const rec = (over: Partial<DartsRecord> = {}): DartsRecord => ({ legsWon: 0, matchesWon: 0, had180: false, nineDarter: false, ...over })

  it('the pastel rainbow with nothing earned', () => {
    expect(earnedFlights(rec()).map((f) => f.id)).toEqual([RAINBOW])
    expect(chosenFlight('mint-stripes', rec()).id).toBe(RAINBOW)
    expect(nextFlights(rec()).map((n) => n.hint)).toEqual(['5 more legs won', '10 more legs won'])
    expect(earnedBarrels(rec()).map((b) => b.id)).toEqual(['standard'])
  })

  it('a new flight at 5 and 10 legs won', () => {
    expect(earnedFlights(rec({ legsWon: 4 })).map((f) => f.id)).toEqual([RAINBOW])
    expect(earnedFlights(rec({ legsWon: 5 })).map((f) => f.id)).toEqual([RAINBOW, 'lilac-swirl'])
    expect(earnedFlights(rec({ legsWon: 10 })).map((f) => f.id)).toEqual([RAINBOW, 'lilac-swirl', 'mint-stripes'])
    expect(chosenFlight('mint-stripes', rec({ legsWon: 12 })).id).toBe('mint-stripes')
    expect(nextFlights(rec({ legsWon: 12 }))[0].hint).toBe('3 more legs won')
  })

  it('the Maximum flight from a 180, the gold barrel from a nine-darter', () => {
    expect(earnedFlights(rec({ had180: true })).map((f) => f.id)).toContain('maximum')
    expect(bestBarrel(rec({ matchesWon: 1 })).id).toBe('match-winner')
    expect(bestBarrel(rec({ matchesWon: 1, nineDarter: true })).id).toBe('nine-darter')
  })

  it('every flight id fits the f key', () => {
    for (const f of earnedFlights(rec({ legsWon: 99, had180: true, tournamentWins: ['worlds', 'premier', 'matchplay'] })).slice(1))
      expect(f.id).toMatch(/^[a-z0-9-]{1,12}$/)
  })
})

describe('part 2 from the 501 timeline', () => {
  it('reads the record, checkouts and shelf groups from legs and matches', async () => {
    const { dartsRecord, dartsCheckouts, shelfInfo, cabinetTrophies, nookTrophyNames } = await import('./part2')
    const leg = (n: number, winner: 'her' | 'worm', bookId: string, moments: Array<{ day: string; kind: string }> = []) =>
      ({ number: n, winner, end: `2026-12-0${n}`, checkout: { bookId, title: bookId, pages: 100 + n * 40 }, moments }) as never
    const game = {
      legs: [leg(1, 'her', 'x', [{ day: '2026-12-01', kind: 'bullseye' }]), leg(2, 'worm', 'y'), leg(3, 'her', 'z', [{ day: '2026-12-02', kind: '180' }, { day: '2026-12-03', kind: 'big-fish' }])],
      matches: [{ number: 1, winner: 'her', end: '2026-12-03', start: '2026-12-01', her: 3, worm: 1, bookOfMatch: { bookId: 'm', pages: 300 } }],
    } as never
    expect(dartsRecord(game)).toEqual({ legsWon: 2, matchesWon: 1, had180: true, nineDarter: false, checkout: { won: 0, of: 0 } })
    expect(dartsCheckouts(game)).toEqual([{ day: '2026-12-01', pages: 140 }, { day: '2026-12-03', pages: 220 }])
    const byDay = { '2026-12-02': { pages: 90, books: { p: 60, q: 30 } }, '2026-11-01': { pages: 5, books: { old: 5 } } }
    const info = shelfInfo(game, byDay, [book('p'), book('q')], '2026-12-01')
    expect([...info.bullseye]).toEqual(['x'])
    expect([...info.checkout]).toEqual(['x', 'z'])
    expect([...info.bookOfTheMatch]).toEqual(['m'])
    expect([...info.oneEighty]).toEqual(['p'])
    expect([...info.scored].sort()).toEqual(['p', 'q'])
    expect(cabinetTrophies(game)).toMatchObject([{ shelf: 'match', match: 1, her: 3, worm: 1, bookId: 'm' }])
    expect(nookTrophyNames(game)).toEqual(['Match 1', 'Big fish'])
  })
})
