import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const {
  SOMEDAY_ORDERS,
  TIDY_SIZE,
  backToSomedayPatch,
  cloudBooks,
  dreamCountLine,
  dreamOfWeek,
  dreamShelf,
  dreamStars,
  readSomedayOrder,
  readTidy,
  searchCloud,
  sortSomeday,
  swapDream,
  tidyAnswer,
  tidySession,
  weekOf,
  writeSomedayOrder,
  writeTidy,
} = await import('./somedayDreams')
const { letGoPatch, isSomeday, stillWantIt, toPilePatch } = await import('./someday')
const { readPileOrder } = await import('./pileOrder')
const { inBookcase } = await import('./shelfFilter')

const at = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12).getTime()
/** an old want-to-read book: on Someday by rule (added before 2026-12-02) */
const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Title ${id}`, authors: ['Ann Writer'], color: '#888888', status: 'want', addedAt: at('2026-03-01'), ...extra })
const ids = (bs: readonly Book[]) => bs.map((b) => b.id)

beforeEach(() => localStorage.clear())

describe('the Someday order (T-0192)', () => {
  it('has the pile’s four orders plus By author and Newest saved', () => {
    expect(SOMEDAY_ORDERS.map((o) => o.label)).toEqual(['Shortest first', 'Longest first', 'Waiting longest', 'Series order', 'By author', 'Newest saved'])
  })

  it('sorts by surname, newest added, length and longest on Someday', () => {
    const books = [
      book('a', { authors: ['Zoe Adams'], pages: 300, addedAt: at('2025-01-01') }),
      book('b', { authors: ['Bea Zander'], pages: 100, addedAt: at('2026-02-01'), someday: { since: '2026-12-05' } }),
      book('c', { authors: ['Carl Moss'], minutes: 60, addedAt: at('2024-06-01') }),
      book('d', { authors: [], addedAt: at('2026-01-01') }),
    ]
    expect(ids(sortSomeday(books, 'author'))).toEqual(['a', 'c', 'b', 'd'])
    expect(ids(sortSomeday(books, 'newest'))).toEqual(['b', 'd', 'a', 'c'])
    expect(ids(sortSomeday(books, 'shortest'))).toEqual(['c', 'b', 'a', 'd'])
    expect(ids(sortSomeday(books, 'longest'))).toEqual(['a', 'b', 'c', 'd'])
    // waiting longest: the day it went to Someday, else the day she added it
    expect(ids(sortSomeday(books, 'waiting'))).toEqual(['c', 'a', 'd', 'b'])
  })

  it('series order puts the next Someday book of a series first', () => {
    const books = [
      book('s2', { title: 'Moon 2', series: 'Moon', seriesIndex: 2 }),
      book('x', { title: 'Loose' }),
      book('s1', { title: 'Moon 1', series: 'Moon', seriesIndex: 1 }),
    ]
    expect(ids(sortSomeday(books, 'series', books, '2026-12-10'))).toEqual(['s1', 'x', 's2'])
  })

  it('is kept on this device, apart from the pile’s order', () => {
    expect(readSomedayOrder()).toBeNull()
    writeSomedayOrder('author')
    expect(readSomedayOrder()).toBe('author')
    expect(readPileOrder()).toBeNull()
    writeSomedayOrder(null)
    expect(readSomedayOrder()).toBeNull()
  })
})

describe('the Someday corner counts what is on the Someday shelves (T-0259)', () => {
  it('leaves out the month’s Someday guest, who stands on the pile, like the bookcase’s sign', async () => {
    const { splitToRead, partSign } = await import('./toRead')
    const books = [book('a', { someday: { since: '2026-04-01' } }), book('b', { someday: { since: '2026-04-02' } }), book('guest', { someday: { since: '2026-04-03' } }), book('pile', { addedAt: Date.now() })]
    const sleep = new Set<string>()
    const corner = dreamShelf(books, sleep, 'guest')
    const parts = splitToRead(books, sleep, 'guest')
    expect(ids(corner)).toEqual(['a', 'b'])
    expect(ids(parts.someday)).toEqual(ids(corner))
    expect(partSign('someday', parts.someday.length)).toBe('☁️ Someday · 2')
    // without a guest this month the guest's book is back on Someday in both
    expect(dreamShelf(books, sleep)).toHaveLength(splitToRead(books, sleep).someday.length)
  })
})

describe('the Let go cloud (T-0192)', () => {
  const gone = (id: string, since: string, extra: Partial<Book> = {}) => book(id, { someday: { since, letGo: true }, ...extra })

  it('a let-go book is off the Someday bookcase but stays on Someday (never on the pile)', () => {
    const b = gone('g', '2026-12-05')
    expect(isSomeday(b)).toBe(true)
    expect(inBookcase(b, 'someday')).toBe(false)
    expect(inBookcase(b, 'want')).toBe(false)
    expect(dreamShelf([b, book('k')]).map((x) => x.id)).toEqual(['k'])
  })

  it('lists let-go books newest let go first, this device’s let-go day before the Someday day', () => {
    const books = [gone('old', '2026-01-01'), gone('new', '2026-12-08'), book('kept'), gone('mid', '2026-06-01')]
    expect(ids(cloudBooks(books))).toEqual(['new', 'mid', 'old'])
    expect(ids(cloudBooks(books, { old: '2026-12-09' }))).toEqual(['old', 'new', 'mid'])
  })

  it('searches title and author, every word, without accents', () => {
    const cloud = [gone('a', '2026-12-01', { title: 'The Café Garden', authors: ['Lena Brook'] }), gone('b', '2026-12-01', { title: 'Night Ferry', authors: ['Ola Sand'] })]
    expect(ids(searchCloud(cloud, 'cafe'))).toEqual(['a'])
    expect(ids(searchCloud(cloud, 'sand night'))).toEqual(['b'])
    expect(ids(searchCloud(cloud, '  '))).toEqual(['a', 'b'])
    expect(searchCloud(cloud, 'nothing')).toEqual([])
  })

  it('Back to Someday puts it on the bookcase again and is never asked "Still want it?" again', () => {
    const b = gone('s', '2026-11-01', { someday: { since: '2026-11-01', storytel: true, letGo: true } })
    const back = { ...b, ...backToSomedayPatch(b, '2026-12-10') }
    expect(back.someday).toEqual({ since: '2026-11-01' })
    expect(inBookcase(back, 'someday')).toBe(true)
    expect(stillWantIt([back], '2026-12-10')).toEqual([])
  })

  it('To my pile takes it out of the cloud', () => {
    const b = gone('p', '2026-12-01')
    const moved = { ...b, ...toPilePatch('2026-12-10') }
    expect(cloudBooks([moved])).toEqual([])
    expect(isSomeday(moved)).toBe(false)
  })
})

describe('Tidy Someday (T-0192)', () => {
  const shelf = Array.from({ length: 14 }, (_, i) => book(`b${String(i).padStart(2, '0')}`, { addedAt: at(`2025-01-${String(i + 1).padStart(2, '0')}`) }))

  it('a session is 10 covers, longest on Someday first', () => {
    const s = tidySession(shelf, { left: [], kept: [] })
    expect(s.left).toHaveLength(TIDY_SIZE)
    expect(s.left[0]).toBe('b00')
  })

  it('keep, let go and to my pile each take the cover out; a kept book isn’t shown again this round', () => {
    let s = tidySession(shelf, { left: [], kept: [] })
    s = tidyAnswer(s, 'b00', 'keep')
    s = tidyAnswer(s, 'b01', 'letgo')
    s = tidyAnswer(s, 'b02', 'pile')
    expect(s.left).toHaveLength(7)
    expect(s.kept).toEqual(['b00'])
    // the rest of this session, then the next starts after the kept one
    for (const id of [...s.left]) s = tidyAnswer(s, id, 'keep')
    const next = tidySession(shelf.filter((b) => !['b01', 'b02'].includes(b.id)), s)
    expect(next.left).toEqual(['b10', 'b11', 'b12', 'b13'])
  })

  it('resumes where she left off, on this device; books that left Someday are skipped', () => {
    let s = tidySession(shelf, { left: [], kept: [] })
    s = tidyAnswer(s, 'b00', 'keep')
    writeTidy(s)
    const resumed = tidySession(shelf.filter((b) => b.id !== 'b01'), readTidy())
    expect(resumed.left[0]).toBe('b02')
    expect(resumed.left).toHaveLength(8)
  })

  it('starts a new round once every book was kept', () => {
    const small = shelf.slice(0, 2)
    const s = tidySession(small, { left: [], kept: ['b00', 'b01'] })
    expect(s).toEqual({ left: ['b00', 'b01'], kept: [] })
  })

  it('Let go is the existing let-go patch: off the bookcase, into the cloud', () => {
    const b = shelf[3]
    const gone = { ...b, ...letGoPatch(b, '2026-12-10') }
    expect(cloudBooks([gone]).map((x) => x.id)).toEqual([b.id])
  })
})

describe('Dream of the week (T-0192)', () => {
  const shelf = Array.from({ length: 30 }, (_, i) => book(`d${i}`))

  it('weeks start on Monday', () => {
    expect(weekOf('2026-12-07')).toBe('2026-12-07')
    expect(weekOf('2026-12-10')).toBe('2026-12-07')
    expect(weekOf('2026-12-13')).toBe('2026-12-07')
    expect(weekOf('2026-12-14')).toBe('2026-12-14')
  })

  it('is the same all week and on every device, whatever order the books come in', () => {
    const a = dreamOfWeek(shelf, '2026-12-07')!
    expect(dreamOfWeek([...shelf].reverse(), '2026-12-07')!.id).toBe(a.id)
  })

  it('is random: different weeks pick different books', () => {
    const weeks = ['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11']
    expect(new Set(weeks.map((w) => dreamOfWeek(shelf, w)!.id)).size).toBeGreaterThan(2)
  })

  it('is never a let-go book, a sleep read, a wish or a pile book; adding another book rarely changes it', () => {
    const dream = dreamOfWeek(shelf, '2026-12-07')!
    const without = shelf.map((b) => (b.id === dream.id ? { ...b, someday: { since: '2026-12-01', letGo: true as const } } : b))
    expect(dreamOfWeek(without, '2026-12-07')!.id).not.toBe(dream.id)
    const asSleep = shelf.map((b) => (b.id === dream.id ? { ...b, sleepRead: true } : b))
    expect(dreamOfWeek(asSleep, '2026-12-07')!.id).not.toBe(dream.id)
    expect(dreamOfWeek([book('w', { wish: true }), book('p', { pileFrom: '2026-12-03' })], '2026-12-07')).toBeUndefined()
    // a book added after Monday isn't in that week's draw: the dream stays
    expect(dreamOfWeek([...shelf, book('late', { addedAt: at('2026-12-09') })], '2026-12-07')!.id).toBe(dream.id)
  })

  it('one swap a week: "Dream of another" skips this one, a second swap does nothing', () => {
    const dream = dreamOfWeek(shelf, '2026-12-07')!
    let m = swapDream({ swaps: {}, seen: [] }, '2026-12-07', dream.id)
    const other = dreamOfWeek(shelf, '2026-12-07', m.swaps['2026-12-07'])!
    expect(other.id).not.toBe(dream.id)
    m = swapDream(m, '2026-12-07', other.id)
    expect(m.swaps['2026-12-07']).toBe(dream.id)
    // next week swaps again
    expect(swapDream(m, '2026-12-14', 'x').swaps['2026-12-14']).toBe('x')
  })

  it('stays the dream once she starts it that week, and then gives a gold star', () => {
    const dream = dreamOfWeek(shelf, '2026-12-07')!
    const started = shelf.map((b) => (b.id === dream.id ? { ...b, status: 'reading' as const, started: ['2026-12-09'] } : b))
    expect(dreamOfWeek(started, '2026-12-07')!.id).toBe(dream.id)
    const stars = dreamStars(started, {}, '2026-12-10')
    expect(stars).toEqual([{ book: started.find((b) => b.id === dream.id), kind: 'gold', day: '2026-12-09' }])
  })

  it('no gold star when the dream is started in a later week, or when it was swapped away', () => {
    const dream = dreamOfWeek(shelf, '2026-12-07')!
    const later = shelf.map((b) => (b.id === dream.id ? { ...b, status: 'reading' as const, started: ['2026-12-15'] } : b))
    expect(dreamStars(later, {}, '2026-12-16').filter((s) => s.kind === 'gold' && s.book.id === dream.id)).toEqual([])
    const now = shelf.map((b) => (b.id === dream.id ? { ...b, status: 'reading' as const, started: ['2026-12-09'] } : b))
    expect(dreamStars(now, { '2026-12-07': dream.id }, '2026-12-10').some((s) => s.kind === 'gold')).toBe(false)
  })

  it('a swapped-in dream started that week is gold (on this device)', () => {
    const dream = dreamOfWeek(shelf, '2026-12-07')!
    const other = dreamOfWeek(shelf, '2026-12-07', dream.id)!
    const started = shelf.map((b) => (b.id === other.id ? { ...b, status: 'reading' as const, started: ['2026-12-08'] } : b))
    expect(dreamStars(started, { '2026-12-07': dream.id }, '2026-12-10').map((s) => [s.book.id, s.kind])).toEqual([[other.id, 'gold']])
  })
})

describe('silver stars and the count line (T-0192)', () => {
  it('silver: any other Someday book finished from 10 December on; not a pile book, not before', () => {
    const books = [
      // started from Someday and finished
      book('s1', { status: 'read', started: ['2026-12-03'], finished: ['2026-12-11'] }),
      // moved from Someday to the pile, then read
      book('s2', { status: 'read', pileFrom: '2026-12-04', started: ['2026-12-05'], finished: ['2026-12-12'] }),
      // finished before the sky began
      book('early', { status: 'read', started: ['2026-12-03'], finished: ['2026-12-09'] }),
      // a pile book (added by hand after the big move)
      book('pile', { addedAt: at('2026-12-04'), status: 'read', started: ['2026-12-05'], finished: ['2026-12-11'] }),
    ]
    const stars = dreamStars(books, {}, '2026-12-20')
    expect(stars.map((s) => [s.book.id, s.kind, s.day])).toEqual([
      ['s1', 'silver', '2026-12-11'],
      ['s2', 'silver', '2026-12-12'],
    ])
  })

  it('says "48 dreams on Someday · 6 came true this year", this year’s stars only', () => {
    const star = (day: string) => ({ book: book(day), kind: 'silver' as const, day })
    expect(dreamCountLine(48, [star('2026-12-11'), star('2026-12-12'), star('2025-12-30')], '2026-12-20')).toBe('48 dreams on Someday · 2 came true this year')
    expect(dreamCountLine(1, [], '2026-12-20')).toBe('1 dream on Someday · 0 came true this year')
  })
})
