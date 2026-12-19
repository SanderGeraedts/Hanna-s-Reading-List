import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { PILE_CAP, isSomeday, pileFill } = await import('./someday')
const { applyView, START_VIEW } = await import('./shelfFilter')
const { candidates, ensureSdMonth, findBook, guestId, monthPick, prevMonth, repick, yearStars } = await import('./somedayMonth')
const { ID_CHARS, MAX_PICKS, cleanSdMonth, mergeSdMonth, sdMonthToSaveBack } = await import('./somedayMonth/store')
type SdMonth = import('./somedayMonth/store').SdMonth
const { EXTRAS_BUDGET, byteSize, cleanExtras, extrasEntry, extrasOf } = await import('./extras')
const { cleanChallenges } = await import('./ownChallenges')

const at = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12).getTime()
const uuid = (n: number) => `${String(n).padStart(8, '0')}-d9cb-469f-a165-70867728950e`

const book = (id: string, added: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Title ${id}`,
  authors: ['Someone'],
  color: '#888888',
  status: 'want',
  addedAt: at(added),
  pages: 300,
  ...extra,
})

/** five Someday books (added before the big move), a pile book, one she reads, a wish and a let-go one */
const shelf = (): Book[] => [
  ...[1, 2, 3, 4, 5].map((n) => book(uuid(n), '2026-06-01')),
  book(uuid(10), '2026-12-05'), // on the pile: added by hand after the move
  book(uuid(11), '2026-06-01', { status: 'reading', started: ['2026-11-20'] }),
  book(uuid(12), '2026-06-01', { wish: true }),
  book(uuid(13), '2026-06-01', { someday: { since: '2026-12-02', letGo: true } }),
]
const DEC = '2026-12-11'
const NOW = Date.UTC(2026, 11, 11, 10)

describe('the Someday book of the month: the pick (T-0198)', () => {
  it('draws one book from her Someday bookcase on the first run of the month, and keeps it', () => {
    const books = shelf()
    const sd = ensureSdMonth(undefined, books, DEC, NOW)!
    const pick = sd.p!['2026-12']
    expect(pick.u).toBe(NOW)
    expect(pick.r).toBeUndefined()
    const picked = findBook(books, pick.b)!
    // never a pile book, a book she reads, a wish or a let-go one
    expect(candidates(books).map((b) => b.id)).toContain(picked.id)
    expect([uuid(10), uuid(11), uuid(12), uuid(13)]).not.toContain(picked.id)
    // the saved id is short, and still finds the book
    expect(pick.b).toHaveLength(ID_CHARS)
    // the saved pick is the truth: nothing changes on the next run, even if Someday changes
    expect(ensureSdMonth(sd, books, DEC, NOW + 1000)).toBeNull()
    expect(ensureSdMonth(sd, books.filter((b) => b.id !== uuid(1)), '2026-12-28', NOW + 1000)).toBeNull()
  })

  it('draws the same book on two devices that pick at once (seeded by the month)', () => {
    const a = ensureSdMonth(undefined, shelf(), DEC, NOW)!
    const b = ensureSdMonth(undefined, [...shelf()].reverse(), '2026-12-01', NOW + 5)!
    expect(a.p!['2026-12'].b).toBe(b.p!['2026-12'].b)
  })

  it('starts in December 2026: no pick for an earlier month', () => {
    expect(ensureSdMonth(undefined, shelf(), '2026-11-30', NOW)).toBeNull()
  })

  it('with an empty Someday: no pick saved, the card has nothing, and it picks once there is a book', () => {
    const empty = [book(uuid(10), '2026-12-05'), book(uuid(11), '2026-06-01', { status: 'reading' })]
    expect(candidates(empty)).toEqual([])
    expect(ensureSdMonth(undefined, empty, DEC, NOW)).toBeNull()
    expect(monthPick(undefined, empty, DEC)).toBeNull()
    expect(guestId(undefined, empty, DEC)).toBeUndefined()
    const later = ensureSdMonth(undefined, [...empty, book(uuid(20), '2026-06-01')], '2026-12-20', NOW)!
    expect(later.p!['2026-12'].b).toBe(uuid(20).slice(0, ID_CHARS))
  })
})

describe('Pick another, once a month (T-0198)', () => {
  it('draws a different Someday book, and is gone for the month once used', () => {
    const books = shelf()
    const sd = ensureSdMonth(undefined, books, DEC, NOW)!
    const first = sd.p!['2026-12'].b
    expect(monthPick(sd, books, DEC)!.canRepick).toBe(true)
    const again = repick(sd, books, DEC, NOW + 60_000)!
    const second = again.p!['2026-12']
    expect(second.b).not.toBe(first)
    expect(second.r).toBe(1)
    expect(candidates(books).map((b) => b.id)).toContain(findBook(books, second.b)!.id)
    const pick = monthPick(again, books, DEC)!
    expect(pick.repicked).toBe(true)
    expect(pick.canRepick).toBe(false)
    expect(repick(again, books, DEC, NOW + 120_000)).toBeNull()
  })

  it('is not offered when there is no other Someday book', () => {
    const books = [book(uuid(1), '2026-06-01')]
    const sd = ensureSdMonth(undefined, books, DEC, NOW)!
    expect(monthPick(sd, books, DEC)!.canRepick).toBe(false)
    expect(repick(sd, books, DEC, NOW)).toBeNull()
  })
})

describe('a free guest on the pile (T-0198)', () => {
  it('stands on To read, not on Someday, and never counts toward the pile cap or the meter', () => {
    const books = shelf()
    const before = pileFill(books)
    const sd = ensureSdMonth(undefined, books, DEC, NOW)!
    const guest = guestId(sd, books, DEC)!
    const g = books.find((b) => b.id === guest)!
    // still a Someday book by rule: nothing is written on it
    expect(isSomeday(g)).toBe(true)
    expect(g.pileFrom).toBeUndefined()
    // the meter and the cap don't see it
    expect(pileFill(books)).toEqual(before)
    expect(before.count).toBe(1)
    expect(PILE_CAP).toBe(15)
    // the shelf: on To read (and All) with the guest, not on Someday
    const want = applyView(books, { ...START_VIEW, bookcase: 'want' }, guest).map((b) => b.id)
    expect(want).toContain(guest)
    expect(want).toContain(uuid(10))
    expect(applyView(books, { ...START_VIEW, bookcase: 'someday' }, guest).map((b) => b.id)).not.toContain(guest)
    expect(applyView(books, { ...START_VIEW, bookcase: 'all' }, guest).map((b) => b.id)).toContain(guest)
    // without a guest it is a plain Someday book
    expect(applyView(books, { ...START_VIEW, bookcase: 'want' }).map((b) => b.id)).not.toContain(guest)
  })

  it('a full pile stays full at 15 with the guest: it never asks for a swap', () => {
    const pile = Array.from({ length: PILE_CAP }, (_, i) => book(uuid(100 + i), '2026-12-05'))
    const books = [...shelf().filter((b) => b.id !== uuid(10)), ...pile]
    const sd = ensureSdMonth(undefined, books, DEC, NOW)!
    expect(guestId(sd, books, DEC)).toBeDefined()
    expect(pileFill(books)).toMatchObject({ count: PILE_CAP, over: false })
  })

  it('is no guest once she reads it, and the month after it is simply Someday again', () => {
    const books = shelf()
    const sd = ensureSdMonth(undefined, books, DEC, NOW)!
    const id = guestId(sd, books, DEC)!
    const reading = books.map((b) => (b.id === id ? { ...b, status: 'reading' as const, started: ['2026-12-12'] } : b))
    expect(guestId(sd, reading, '2026-12-12')).toBeUndefined()
    // January: December's book is no guest any more
    expect(guestId(sd, books, '2027-01-02')).toBeUndefined()
    expect(applyView(books, { ...START_VIEW, bookcase: 'someday' }, guestId(sd, books, '2027-01-02')).map((b) => b.id)).toContain(id)
  })
})

describe('the stars (T-0198)', () => {
  it('lights a month finished within its month; a later finish, an empty month or a miss stays dim', () => {
    const books = shelf()
    const dec = ensureSdMonth(undefined, books, DEC, NOW)!
    const decId = findBook(books, dec.p!['2026-12'].b)!.id
    const finish = (list: Book[], id: string, day: string) => list.map((b) => (b.id === id ? { ...b, status: 'read' as const, finished: [day] } : b))
    // December, not finished yet: this month
    expect(yearStars(dec, books, 2026, DEC)).toEqual([...Array(11).fill('off'), 'now'])
    // finished on 30 December: a star
    const done = finish(books, decId, '2026-12-30')
    expect(yearStars(dec, done, 2026, '2026-12-30')[11]).toBe('star')
    expect(monthPick(dec, done, '2026-12-30')!.done).toBe(true)
    // finished on 2 January instead: no star for December
    const late = finish(books, decId, '2027-01-02')
    expect(yearStars(dec, late, 2026, '2027-01-02')[11]).toBe('missed')
    // 2027: January has its own pick; February to December still to come
    const jan = ensureSdMonth(dec, late, '2027-01-02', NOW + 1)!
    expect(Object.keys(jan.p!)).toEqual(['2026-12', '2027-01'])
    expect(yearStars(jan, late, 2027, '2027-01-02')).toEqual(['now', ...Array(11).fill('future')])
  })

  it('folds months older than last month into their star, and the star stays', () => {
    const books = shelf()
    const dec = ensureSdMonth(undefined, books, DEC, NOW)!
    const decId = findBook(books, dec.p!['2026-12'].b)!.id
    const read = books.map((b) => (b.id === decId ? { ...b, status: 'read' as const, finished: ['2026-12-20'] } : b))
    const jan = ensureSdMonth(dec, read, '2027-01-05', NOW + 1)!
    const feb = ensureSdMonth(jan, read, '2027-02-03', NOW + 2)!
    expect(feb.p!['2026-12']).toBeUndefined()
    expect(feb.y!['2026']).toBe('-----------1')
    // January is last month: kept in full
    expect(feb.p!['2027-01']).toBeDefined()
    expect(yearStars(feb, read, 2026, '2027-02-03')[11]).toBe('star')
    expect(prevMonth('2027-01')).toBe('2026-12')
  })
})

describe('two devices (T-0198)', () => {
  // u: seconds after NOW, kept as ms
  const pick = (b: string, u: number, r?: 1): SdMonth => ({ p: { '2026-12': { b, u: NOW + u, ...(r && { r }) } } })

  it('the newest change for a month wins; a used Pick another wins over a pick without it', () => {
    expect(mergeSdMonth(pick('aaaaaaaa', 10), pick('bbbbbbbb', 20))!.p!['2026-12'].b).toBe('bbbbbbbb')
    expect(mergeSdMonth(pick('bbbbbbbb', 20), pick('aaaaaaaa', 10))!.p!['2026-12'].b).toBe('bbbbbbbb')
    // a late first pick on a device that hadn't heard of the re-pick doesn't undo it
    expect(mergeSdMonth(pick('cccccccc', 30, 1), pick('dddddddd', 99))!.p!['2026-12']).toEqual({ b: 'cccccccc', r: 1, u: NOW + 30 })
    // the same moment: the same one wins on both
    expect(mergeSdMonth(pick('aaaaaaaa', 5), pick('bbbbbbbb', 5))).toEqual(mergeSdMonth(pick('bbbbbbbb', 5), pick('aaaaaaaa', 5)))
  })

  it('keeps months from both, a lit star winning in a folded year', () => {
    const a: SdMonth = { p: { '2027-02': { b: 'aaaaaaaa', u: NOW + 50 } }, y: { '2026': '-----------0' } }
    const b: SdMonth = { p: { '2027-01': { b: 'bbbbbbbb', u: NOW + 40 }, '2026-12': { b: 'cccccccc', u: NOW + 30 } }, y: { '2026': '-----------1' } }
    const m = mergeSdMonth(a, b)!
    expect(m.y).toEqual({ '2026': '-----------1' })
    // December is folded, so its full pick goes
    expect(Object.keys(m.p!)).toEqual(['2027-02', '2027-01'])
  })

  it('sends back only what the server lacks', () => {
    expect(sdMonthToSaveBack(pick('aaaaaaaa', 10), pick('aaaaaaaa', 10))).toBeUndefined()
    expect(sdMonthToSaveBack(pick('aaaaaaaa', 20), pick('bbbbbbbb', 10))).toBeUndefined()
    expect(sdMonthToSaveBack(pick('aaaaaaaa', 10), pick('bbbbbbbb', 20, 1))).toEqual(pick('bbbbbbbb', 20, 1))
    expect(sdMonthToSaveBack(undefined, pick('aaaaaaaa', 10))).toEqual(pick('aaaaaaaa', 10))
  })
})

describe('the sdMonth extras key (T-0198)', () => {
  it('cleans what is wrong and keeps at most three months and two years', () => {
    expect(cleanSdMonth('x')).toBeUndefined()
    expect(cleanSdMonth({ p: { '2026-13': { b: 'aaaaaaaa', u: NOW } } })).toBeUndefined()
    expect(cleanSdMonth({ p: { '2026-12': { b: 'a b', u: NOW } } })).toBeUndefined()
    expect(cleanSdMonth({ p: { '2026-12': { b: 'aaaaaaaa', u: NOW, r: 2 } } })).toEqual({ p: { '2026-12': { b: 'aaaaaaaa', u: NOW } } })
    expect(cleanSdMonth({ y: { '2026': '1' } })).toBeUndefined()
    const p = Object.fromEntries(['2027-01', '2027-02', '2027-03', '2027-04', '2027-05'].map((m) => [m, { b: 'aaaaaaaa', u: NOW }]))
    expect(Object.keys(cleanSdMonth({ p })!.p!)).toHaveLength(MAX_PICKS)
    const y = { '2024': '000000000000', '2025': '111111111111', '2026': '-----------1' }
    expect(Object.keys(cleanSdMonth({ y })!.y!).sort()).toEqual(['2025', '2026'])
  })

  it('rides in the extras entry and survives the challenges list being cleaned (as the server does)', () => {
    const sd: SdMonth = { p: { '2026-12': { b: 'aaaaaaaa', r: 1, u: NOW } } }
    const entry = extrasEntry({ sdMonth: sd }, 2026)
    expect(extrasOf(cleanChallenges([entry])).sdMonth).toEqual(sd)
    expect(cleanExtras({ sdMonth: 'bad' }, 2026).sdMonth).toBeUndefined()
  })

  it('at its very most stays under 250 bytes, and fits next to her other keys', () => {
    const p = Object.fromEntries(['2028-12', '2028-11', '2028-10'].map((m) => [m, { b: 'abcdefgh', r: 1 as const, u: Date.UTC(2099, 0, 1) }]))
    const fullest: SdMonth = { p, y: { '2028': '111111111---', '2027': '111111111111' } }
    expect(cleanSdMonth(fullest)).toEqual(fullest)
    const empty = byteSize(extrasEntry({ treatEvery: undefined }, 2026))
    const size = byteSize(extrasEntry({ sdMonth: fullest }, 2026)) - empty
    console.info(`Someday book of the month at its most: ${size} bytes`)
    expect(size).toBeLessThan(250)
    // her other keys a year ahead (about 4.2 kB, the Book post budget test, T-0168), the Veg patch
    // and the Choice tree at their most (about 630 B together with the moonlit bed of T-0225, tree/store.test.ts)
    const total = 4827 + size
    console.info(`extras: others with the Veg patch and the Choice tree 4827 B + Someday month ${size} B = ${total} B of ${EXTRAS_BUDGET} B`)
    expect(total).toBeLessThan(EXTRAS_BUDGET)
  })
})

describe('only standalones and a series’ first or next book (Hanna, 11 December 2026)', () => {
  const s = (n: number, title: string, extra: Partial<Book> = {}) => book(uuid(100 + n), '2026-06-01', { title, ...extra })
  const read = { status: 'read' as const, finished: ['2026-05-01'] }
  it('draws a standalone and book 1 of a series she has not begun, never book 2', () => {
    const books = [s(1, 'A Quiet Lake'), s(2, 'Moon Saga, Book 1: Dawn'), s(3, 'Moon Saga, Book 2: Dusk')]
    expect(candidates(books).map((b) => b.title)).toEqual(['A Quiet Lake', 'Moon Saga, Book 1: Dawn'])
  })
  it('draws the next book after the furthest she has read, not the one after that', () => {
    const books = [s(1, 'Moon Saga, Book 1: Dawn', read), s(2, 'Moon Saga, Book 2: Dusk'), s(3, 'Moon Saga, Book 3: Night')]
    expect(candidates(books).map((b) => b.title)).toEqual(['Moon Saga, Book 2: Dusk'])
  })
  it('waits while she is reading a book of the series', () => {
    const books = [s(1, 'Moon Saga, Book 1: Dawn', read), s(2, 'Moon Saga, Book 2: Dusk', { status: 'reading' }), s(3, 'Moon Saga, Book 3: Night')]
    expect(candidates(books)).toEqual([])
  })
})
