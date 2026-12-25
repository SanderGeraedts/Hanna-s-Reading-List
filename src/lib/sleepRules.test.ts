import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

/**
 * The sleep-read rules Hanna grilled on 3 December 2026 (handover, TODO parts 4–10): (13) half a
 * book in the year goal, (22) darts checkouts, (24) the streak on holiday, (25) the finish card,
 * (26)/(29) never her current book or Up next, (27) the Sleep bookcase by last listened, (28)
 * "Make this a sleep read?", (30) creature wishes and (31) the dog's evening stroll.
 */

const { goalBooks, halfText, periodStats } = await import('./stats')
const { goalPaceText } = await import('./insightsMore')
const { dartsFinishes, dartsPagesByDay, SLEEP_CHECKOUT_FROM } = await import('./darts/pages')
const { play501 } = await import('./darts/game')
const { readingStreak, SLEEP_STREAK_FROM } = await import('./insights')
const { holidayCovers } = await import('./holidayStore')
const { finishCards, missingParts, finishAnswered } = await import('./finishCard')
const { awakeReading, sleepAsks, answerSleepAsk, sleepReadIds, SLEEP_ASK_TIMES } = await import('./sleepSeries')
const { currentBook } = await import('./cosyRoom')
const { morningPlan } = await import('./dayPart')
const { upNextList, isUpNext, addToUpNext, canUpNext, orderPatches } = await import('./upNext')
const { applyView, START_VIEW, byLastListened, lastListened } = await import('./shelfFilter')
const { wishOfTheDay } = await import('./creatures/personality')
const { walkOn, strollOn, STROLL_FROM, STROLL_TENTHS } = await import('./dog/walks')

const at = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12).getTime()

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Title ${id}`,
  authors: ['Someone'],
  color: '#888888',
  status: 'want',
  addedAt: at('2026-06-01'),
  pages: 300,
  ...extra,
})
const read = (id: string, finished: string[], extra: Partial<Book> = {}) => book(id, { status: 'read', finished, readCount: finished.length, ...extra })

describe('(13) a finished sleep read is half a book in the year goal, and only there', () => {
  const books = [read('a', ['2026-03-01']), read('b', ['2026-04-01']), read('s', ['2026-05-01'], { sleepRead: true })]

  it('counts a sleep read as ½ in the goal number', () => {
    expect(goalBooks(books, 2026)).toBe(2.5)
    expect(halfText(goalBooks(books, 2026))).toBe('2½')
  })

  it('leaves every other count as it was', () => {
    expect(periodStats(books, { kind: 'year', year: 2026 }).books).toBe(3)
  })

  it('a sleep series book is half too; a sleep read finished twice in a year is still one half', () => {
    const series = [
      read('x1', ['2026-01-01', '2026-02-01'], { series: 'Dreamy', seriesIndex: 1, sleepSeries: 'dreamy' }),
      read('x2', ['2026-03-01'], { series: 'Dreamy', seriesIndex: 2 }),
    ]
    const key = [...sleepReadIds(series)]
    expect(key).toHaveLength(2)
    expect(goalBooks(series, 2026)).toBe(1)
  })

  it('writes the half as ½', () => {
    expect(halfText(42.5)).toBe('42½')
    expect(halfText(0.5)).toBe('½')
    expect(halfText(42)).toBe('42')
    expect(goalPaceText({ toGo: 17.5, daysLeft: 28, perWeek: 4.4 })).toMatch(/^17½ books to go/)
    expect(goalPaceText({ toGo: 0.5, daysLeft: 28, perWeek: 0.1 })).toMatch(/^½ book to go/)
  })
})

describe('(22) darts: finishing a sleep read checks out a leg, from SLEEP_CHECKOUT_FROM', () => {
  it('lists a sleep read finished from that day, marked, and never one before it', () => {
    expect(SLEEP_CHECKOUT_FROM).toBe('2026-12-04')
    const books = [read('old', ['2026-12-03'], { sleepRead: true }), read('new', ['2026-12-04'], { sleepRead: true }), read('day', ['2026-12-02'])]
    const f = dartsFinishes(books)
    expect(f.map((x) => x.bookId)).toEqual(['day', 'new'])
    expect(f.find((x) => x.bookId === 'new')!.sleep).toBe(true)
    expect(f.find((x) => x.bookId === 'day')!.sleep).toBeUndefined()
  })

  it('wins the leg with it, its pages never doubled on a darts night', () => {
    const sleepy = read('s', ['2026-12-05'], { sleepRead: true, pages: 520, readingLog: { '2026-12-05': 1 } })
    const byDay = dartsPagesByDay([sleepy], { sleep: true })
    const game = play501(byDay, dartsFinishes([sleepy]), { from: '2026-12-05', today: '2026-12-05', isDartsNight: () => true })
    expect(game.legs[0].checkout?.bookId).toBe('s')
    // 520 pages, not 1040: the first leg's pages are the sleep read's own
    expect(game.legs[0].pages).toBe(520)
  })

  it('a sleep read finished before the day still checks out nothing', () => {
    const sleepy = read('s', ['2026-12-02'], { sleepRead: true, pages: 520, readingLog: { '2026-12-02': 1 } })
    const game = play501(dartsPagesByDay([sleepy], { sleep: true }), dartsFinishes([sleepy]), { from: '2026-12-02', today: '2026-12-02' })
    expect(game.legs[0].checkout).toBeUndefined()
  })
})

describe('(24) the streak: a sleep-read-only day keeps it only on holiday', () => {
  const now = new Date(2026, 11, 10, 12)
  const day = read('d', [], { status: 'reading', readingLog: { '2026-12-07': 0.1, '2026-12-08': 0.1, '2026-12-10': 0.1 } })
  const sleepy = book('s', { status: 'reading', sleepRead: true, readingLog: { '2026-12-09': 0.1 } })

  it('breaks on a day with only a sleep read', () => {
    expect(SLEEP_STREAK_FROM).toBe('2026-12-04')
    expect(readingStreak([day, sleepy], now).current).toBe(1)
  })

  it('keeps going on that day while holiday mode is on', () => {
    expect(readingStreak([day, sleepy], now, undefined, { f: '2026-12-09', t: '2026-12-12' }).current).toBe(4)
  })

  it('not when the holiday was ended before that day', () => {
    expect(readingStreak([day, sleepy], now, undefined, { f: '2026-12-01', t: '2026-12-12', e: '2026-12-09' }).current).toBe(1)
  })

  it('days before SLEEP_STREAK_FROM count as they always did', () => {
    const early = read('d2', [], { status: 'reading', readingLog: { '2026-12-01': 0.1, '2026-12-03': 0.1 } })
    const sleepEarly = book('s2', { sleepRead: true, status: 'reading', readingLog: { '2026-12-02': 0.1 } })
    expect(readingStreak([early, sleepEarly], new Date(2026, 11, 3, 12)).current).toBe(3)
  })

  it('a day with any other reading counts as before', () => {
    const both = book('b', { status: 'reading', readingLog: { '2026-12-09': 0.1 } })
    expect(readingStreak([day, sleepy, both], now).current).toBe(4)
  })

  it('holidayCovers follows holiday mode day by day', () => {
    expect(holidayCovers({ f: '2026-12-09', t: '2026-12-12' }, '2026-12-08')).toBe(false)
    expect(holidayCovers({ f: '2026-12-09', t: '2026-12-12' }, '2026-12-12')).toBe(true)
    expect(holidayCovers(undefined, '2026-12-12')).toBe(false)
  })
})

describe('(25) a sleep read’s finish card asks only for stars', () => {
  it('asks no stickers or spice for a sleep read', () => {
    expect(missingParts(book('s'), true)).toEqual({ stars: true })
    // since T-0263 every card asks only for stars
    expect(missingParts(book('n'))).toEqual({ stars: true })
  })

  it('a rated sleep read has no card; since T-0263 neither has a rated ordinary book', () => {
    const sleepy = read('s', ['2026-12-05'], { sleepRead: true, rating: 4 })
    const plain = read('p', ['2026-12-05'], { rating: 4 })
    expect(finishCards([sleepy, plain], '2026-12-01').map((b) => b.id)).toEqual([])
    expect(finishAnswered(sleepy, true)).toBe(true)
  })
})

describe('(26)/(29) a sleep read is never what she reads by day, nor in Up next', () => {
  const sleepy = book('s', { status: 'reading', sleepRead: true, started: ['2026-12-05'] })
  const day = book('d', { status: 'reading', started: ['2026-11-01'] })

  it('is not in the books she is reading by day', () => {
    expect(awakeReading([sleepy, day]).map((b) => b.id)).toEqual(['d'])
  })

  it('is never her current book, even when it is the only one open', () => {
    const ids = sleepReadIds([sleepy, day])
    expect(currentBook([sleepy, day], ids)?.id).toBe('d')
    expect(currentBook([sleepy], sleepReadIds([sleepy]))).toBeUndefined()
  })

  it('is not the morning plan, and Up next’s first sleep read is skipped', () => {
    expect(morningPlan([sleepy])).toBeNull()
    const queued = book('q', { sleepRead: true, upNext: 1, pileFrom: '2026-12-01' })
    const next = book('n', { upNext: 2, pileFrom: '2026-12-01' })
    expect(morningPlan([queued, next])).toBe(`Today's plan: start ${next.title}, first on Up next.`)
  })

  it('one already in Up next is skipped, and left as it was when the queue is saved', () => {
    const queued = book('q', { sleepRead: true, upNext: 1, pileFrom: '2026-12-01' })
    const next = book('n', { upNext: 2, pileFrom: '2026-12-01' })
    const books = [queued, next]
    expect(upNextList(books).map((b) => b.id)).toEqual(['n'])
    expect(isUpNext(queued, sleepReadIds(books))).toBe(false)
    expect(orderPatches(books, [next]).map(([id]) => id)).not.toContain('q')
  })

  it('cannot be added: no Up next button, and adding one adds nothing', () => {
    const sleepy2 = book('s2', { sleepRead: true })
    const plain = book('p')
    expect(canUpNext(sleepy2, [sleepy2, plain])).toBe(false)
    expect(canUpNext(plain, [sleepy2, plain])).toBe(true)
    expect(addToUpNext([sleepy2, plain], sleepy2).added).toEqual([])
  })

  it('a sleep-series book before it is not brought along into Up next', () => {
    const one = book('o1', { series: 'Dreamy', seriesIndex: 1, sleepSeries: 'dreamy' })
    const two = book('o2', { series: 'Dreamy', seriesIndex: 2 })
    const plainBefore = book('pb', { series: 'Waking', seriesIndex: 1 })
    const plainAfter = book('pa', { series: 'Waking', seriesIndex: 2 })
    expect(addToUpNext([one, two], two).added).toEqual([])
    expect(addToUpNext([plainBefore, plainAfter], plainAfter).added.map((b) => b.id)).toEqual(['pb', 'pa'])
  })
})

describe('(27) the Sleep bookcase stands in last-listened order', () => {
  it('newest listened first, whatever the shelf order; never-listened ones at the end in shelf order', () => {
    // the Sleep bookcase has the ones she listens to or has read; the waiting ones are on To read (T-0259)
    const a = book('a', { sleepRead: true, status: 'read', readingLog: { '2026-11-01': 0.2 } })
    const b = book('b', { sleepRead: true, status: 'reading', readingLog: { '2026-12-02': 0.2, '2026-10-01': 0.3 } })
    const c = book('c', { sleepRead: true, status: 'read' })
    const d = book('d', { sleepRead: true, status: 'read' })
    const plain = book('p', { readingLog: { '2026-12-09': 0.2 } })
    const shown = applyView([c, a, d, plain, b], { ...START_VIEW, bookcase: 'sleep' })
    expect(shown.map((x) => x.id)).toEqual(['b', 'a', 'c', 'd'])
    expect(lastListened(b)).toBe('2026-12-02')
    expect(byLastListened([d, c]).map((x) => x.id)).toEqual(['d', 'c'])
  })

  it('other bookcases keep the shelf order', () => {
    const a = book('a', { status: 'read', readingLog: { '2026-11-01': 0.2 } })
    const b = book('b', { status: 'read', readingLog: { '2026-12-02': 0.2 } })
    expect(applyView([a, b], { ...START_VIEW, bookcase: 'read' }).map((x) => x.id)).toEqual(['a', 'b'])
  })
})

describe('(28) "Make this a sleep read?" after a third finish, asked once', () => {
  it('asks about a book finished 3 times, not 2, not a sleep read or a wish', () => {
    expect(SLEEP_ASK_TIMES).toBe(3)
    const three = read('t', ['2026-01-01', '2026-05-01', '2026-09-01'])
    const two = read('w', ['2026-01-01', '2026-05-01'])
    const already = read('s', ['2026-01-01', '2026-05-01', '2026-09-01'], { sleepRead: true })
    const wish = read('x', ['2026-01-01', '2026-05-01', '2026-09-01'], { wish: true })
    expect(sleepAsks([three, two, already, wish]).map((a) => a.book.id)).toEqual(['t'])
  })

  it('Yes makes it a sleep read; No is remembered and never asked again', () => {
    const three = read('t', ['2026-01-01', '2026-05-01', '2026-09-01'])
    const [ask] = sleepAsks([three])
    expect(Object.fromEntries(answerSleepAsk([three], ask, true))).toEqual({ t: { sleepAsked: true, sleepRead: true } })
    const no = answerSleepAsk([three], ask, false)
    expect(Object.fromEntries(no)).toEqual({ t: { sleepAsked: true } })
    expect(sleepAsks([{ ...three, ...no.get('t') }])).toEqual([])
  })

  it('a series book asks once about its whole series; Yes marks the series', () => {
    const one = read('a1', ['2026-01-01', '2026-02-01', '2026-03-01'], { series: 'Moonlit', seriesIndex: 1 })
    const two = read('a2', ['2026-01-05', '2026-02-05', '2026-03-05'], { series: 'Moonlit', seriesIndex: 2 })
    const three = book('a3', { series: 'Moonlit', seriesIndex: 3 })
    const books = [one, two, three]
    const asks = sleepAsks(books)
    expect(asks).toHaveLength(1)
    expect(asks[0].series?.name).toBe('Moonlit')
    expect(asks[0].ids.sort()).toEqual(['a1', 'a2', 'a3'])
    const yes = answerSleepAsk(books, asks[0], true)
    const after = books.map((b) => ({ ...b, ...yes.get(b.id) }))
    expect([...sleepReadIds(after)].sort()).toEqual(['a1', 'a2', 'a3'])
    expect(sleepAsks(after)).toEqual([])
    // No on the series: never asked again for any of its books
    const no = answerSleepAsk(books, asks[0], false)
    expect(sleepAsks(books.map((b) => ({ ...b, ...no.get(b.id) })))).toEqual([])
  })
})

describe('(30) creature reading wishes count sleep reads', () => {
  it('pages of a sleep read count for "read N pages today"', () => {
    const pet = { id: 'p1', name: 'Pip', hatchDay: '2026-01-01' }
    const sleepy = book('s', { status: 'reading', sleepRead: true, pages: 400, readingLog: {} })
    // find a day whose wish is a pages wish, then read 50 pages of the sleep read that day
    for (let d = 1; d <= 28; d++) {
      const day = `2026-12-${String(d).padStart(2, '0')}`
      const w = wishOfTheDay([pet], [sleepy], day)!
      if (!/pages/.test(w.text)) continue
      expect(w.done).toBe(false)
      const done = wishOfTheDay([pet], [{ ...sleepy, readingLog: { [day]: 50 / 400 } }], day)!
      expect(done.done).toBe(true)
      return
    }
    throw new Error('no pages wish in December')
  })
})

describe('(31) the dog: a night with a sleep read adds an evening stroll', () => {
  it('adds half a km on a day with a sleep read, from STROLL_FROM', () => {
    expect(STROLL_FROM).toBe('2026-12-04')
    expect(STROLL_TENTHS).toBe(5)
    const sleepy = book('s', { sleepRead: true, status: 'reading', readingLog: { '2026-12-03': 0.1, '2026-12-05': 0.1 } })
    const byDay = dartsPagesByDay([sleepy], { sleep: true })
    expect(walkOn(byDay, '2026-12-05', 1)).toBe(5)
    // before the day: the km already walked don't change
    expect(walkOn(byDay, '2026-12-03', 1)).toBe(0)
    expect(strollOn(byDay, '2026-12-06')).toBe(0)
  })

  it('comes on top of the day’s own walk', () => {
    const day = book('d', { status: 'reading', readingLog: { '2026-12-05': 0.1 } })
    const sleepy = book('s', { sleepRead: true, status: 'reading', readingLog: { '2026-12-05': 0.1 } })
    const plain = walkOn(dartsPagesByDay([day], { sleep: true }), '2026-12-05', 1)
    expect(walkOn(dartsPagesByDay([day, sleepy], { sleep: true }), '2026-12-05', 1)).toBe(plain + 5)
  })
})
