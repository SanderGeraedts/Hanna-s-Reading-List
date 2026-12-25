import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const {
  SLEEP_SHELF_FROM,
  isSomeday,
  pileBooks,
  pileFinishDays,
  pileJoins,
  pileStateAt,
  sleepFinishDays,
  sleepJoins,
  sleepMoveUpPatch,
  sleepShelfIds,
  somedayBooks,
  stillOnPile,
  stillWantIt,
  storytelSavePatch,
  totalBalance,
  monthBalance,
} = await import('./someday')
const { markSleepSeries } = await import('./sleepSeries')
const { readNextChoices, somedayChoices } = await import('./readNext')
const { inBookcase, applyView, START_VIEW, BOOKCASES } = await import('./shelfFilter')
const { pileHeights } = await import('./pileHeight')
const { wantPile } = await import('./insights')
const { pileProgress } = await import('./moreGoals')
const { materialCount, buildSteps } = await import('./cottage')

/** a local moment on yyyy-mm-dd, as addedAt is kept */
const at = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12).getTime()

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
const apply = (b: Book, patch: Partial<Book>): Book => ({ ...b, ...patch })
/** the same shelf as the app had it before the sleep shelf: nothing is a sleep read */
const withoutSleep = (books: Book[]) => books.map((b) => ({ ...b, sleepRead: undefined, sleepSeries: undefined }))
const view = (bookcase: (typeof BOOKCASES)[number]['id']) => ({ ...START_VIEW, bookcase })

describe('the sleep shelf bookcase (Hanna, 3 December 2026)', () => {
  it('comes right after Someday', () => {
    expect(BOOKCASES.map((b) => b.id)).toEqual(['all', 'read', 'want', 'someday', 'sleep', 'digital', 'wish'])
    expect(BOOKCASES.find((b) => b.id === 'sleep')!.label).toBe('🌙 Sleep')
  })

  it('has every sleep read, and from 4 Dec 2026 a read one only there too', () => {
    const waiting = book('waiting', '2026-06-01', { sleepRead: true, formats: ['audiobook'] })
    const done = book('done', '2026-06-01', { sleepRead: true, status: 'read', finished: ['2026-07-01'] })
    const pile = book('pile', '2026-12-05')
    const shelf = [waiting, done, pile]
    const sleep = sleepShelfIds(shelf)
    // from 24 December 2026 (T-0259) a waiting one stands on To read's moonlit shelf instead
    expect(inBookcase(waiting, 'sleep', sleep)).toBe(false)
    for (const c of ['all', 'read', 'want', 'someday', 'digital', 'wish'] as const) expect(inBookcase(waiting, c, sleep)).toBe(false)
    expect(inBookcase(done, 'sleep', sleep)).toBe(true)
    expect(inBookcase(done, 'read', sleep)).toBe(false)
    expect(inBookcase(done, 'all', sleep)).toBe(false)
    expect(inBookcase(pile, 'sleep', sleep)).toBe(false)
    expect(applyView(shelf, view('sleep')).map((b) => b.id)).toEqual(['done'])
    expect(applyView(shelf, view('all')).map((b) => b.id)).toEqual(['pile'])
    expect(applyView(shelf, view('want')).map((b) => b.id)).toEqual(['pile'])
    expect(applyView(shelf, view('someday')).map((b) => b.id)).toEqual([])
  })

  it('takes a whole marked series, by rule', () => {
    const shelf = [1, 2, 3].map((i) => book(`p${i}`, '2026-06-01', { series: 'Percy Jackson', seriesIndex: i }))
    const marked = shelf.map((b) => ({ ...b, ...markSleepSeries(shelf, 'percy jackson', true).get(b.id) }))
    expect(sleepShelfIds(marked).size).toBe(3)
    // all three wait: on To read's moonlit shelf (T-0259), not on Sleep or Someday
    expect(applyView(marked, view('sleep'))).toHaveLength(0)
    expect(applyView(marked, view('someday'))).toHaveLength(0)
  })
})

describe('sleep reads leave the pile and Someday', () => {
  const oldSleep = book('old-sleep', '2026-06-01', { sleepRead: true })
  const pileSleep = book('pile-sleep', '2026-06-01', { sleepRead: true, upNext: 1 })
  const save = book('save', '2026-11-01', { sleepRead: true, ...storytelSavePatch('2026-11-01') })
  const yearOld = book('year', '2025-06-01', { sleepRead: true, pileFrom: '2025-06-01' })
  const old = book('old', '2026-06-01')
  const mine = book('mine', '2026-12-05')
  const shelf = [oldSleep, pileSleep, save, yearOld, old, mine]

  it('is on neither by rule, with nothing written on the book', () => {
    expect(isSomeday(oldSleep)).toBe(true) // what the fields alone say
    expect(somedayBooks(shelf).map((b) => b.id)).toEqual(['old'])
    expect(pileBooks(shelf).map((b) => b.id)).toEqual(['mine'])
    expect(oldSleep.someday).toBeUndefined()
    expect(oldSleep.pileFrom).toBeUndefined()
  })

  it('never counts in the pile numbers, the cottage materials, suggestions or the tournaments', () => {
    expect(pileHeights(shelf).counts.all).toBe(1)
    expect(wantPile(shelf, new Date(2026, 11, 6)).books).toBe(1)
    expect(materialCount(shelf)).toBe(1)
    // a finished sleep read builds no cottage piece
    const slept = { ...pileSleep, status: 'read' as const, started: ['2026-12-05'], finished: ['2026-12-05'] }
    expect(buildSteps([slept, mine], '2026-12-06')).toEqual([])
    expect(readNextChoices(shelf, '2026-12-06').map((b) => b.id)).toEqual(['mine'])
    expect(somedayChoices(shelf, '2026-12-06').map((b) => b.id)).toEqual(['old'])
    expect(stillWantIt(shelf, '2026-12-06')).toEqual([])
    expect(stillOnPile(shelf, '2026-12-06')).toEqual([])
  })

  it("doesn't make the pile goal look smaller", () => {
    const before = pileProgress(withoutSleep([pileSleep, mine]).filter((b) => b.id !== 'pile-sleep'), 2026, '2026-12-06')
    expect(pileProgress([pileSleep, mine], 2026, '2026-12-06')).toEqual(before)
  })
})

describe('tokens on the sleep shelf', () => {
  /**
   * A shelf with everything that counted before the sleep shelf: sleep reads on Someday, on the
   * pile, one started on Someday on 2 December and finished that day, and one added by hand then.
   */
  const shelf = (): Book[] => [
    book('s-someday', '2026-06-01', { sleepRead: true }),
    book('s-upnext', '2026-06-01', { sleepRead: true, upNext: 1 }),
    book('s-started', '2026-06-01', { sleepRead: true, status: 'read', started: ['2026-12-02'], finished: ['2026-12-02'] }),
    book('s-hand', '2026-12-02', { sleepRead: true }),
    book('s-reread', '2026-03-01', { sleepRead: true, status: 'read', finished: ['2026-03-10', '2026-12-02'], readCount: 2 }),
    book('plain', '2026-12-02'),
    book('plain-done', '2026-06-01', { status: 'read', started: ['2026-12-02'], finished: ['2026-12-02'] }),
  ]

  it('her count on 3 December is exactly what it was before the switch', () => {
    const books = shelf()
    for (const day of ['2026-12-02', SLEEP_SHELF_FROM]) {
      expect(pileJoins(books, day).map((j) => [j.book.id, j.day])).toEqual(pileJoins(withoutSleep(books), day).map((j) => [j.book.id, j.day]))
      expect(totalBalance(books, day)).toEqual(totalBalance(withoutSleep(books), day))
      expect(monthBalance(books, day)).toEqual(monthBalance(withoutSleep(books), day))
    }
    // and nothing she did before it moved to the sleep shelf's side
    expect(sleepJoins(books, SLEEP_SHELF_FROM)).toEqual([])
    expect(sleepFinishDays(books, SLEEP_SHELF_FROM)).toEqual([])
  })

  it('keeps where a sleep read was before 3 December', () => {
    const b = book('s', '2026-06-01', { sleepRead: true })
    expect(pileStateAt(b, '2026-12-02', true)).toBe('someday')
    expect(pileStateAt(b, SLEEP_SHELF_FROM, true)).toBe('sleep')
    expect(pileStateAt(b, SLEEP_SHELF_FROM)).toBe('someday')
  })

  it('moves the sleep reads from Someday over for free', () => {
    const books = shelf()
    expect(pileJoins(books, '2026-12-20')).toEqual(pileJoins(books, SLEEP_SHELF_FROM))
  })

  it('a new sleep read waiting on the shelf never joins the pile; its first finish from there counts once a month (Hanna, 3 Dec)', () => {
    const added = book('new', '2026-12-05', { sleepRead: true })
    expect(sleepJoins([added], '2026-12-20').map((j) => j.day)).toEqual(['2026-12-05'])
    expect(pileJoins([added], '2026-12-20')).toEqual([])

    const read = apply(added, { status: 'read', started: ['2026-12-08'], finished: ['2026-12-10'] })
    expect(sleepFinishDays([read], '2026-12-20').map((f) => f.day)).toEqual(['2026-12-10'])
    expect(pileFinishDays([read], '2026-12-20')).toEqual([])

    const again = apply(read, { finished: ['2026-12-10', '2026-12-15'], readCount: 2 })
    expect(sleepFinishDays([again], '2026-12-20').map((f) => f.day)).toEqual(['2026-12-10'])
  })

  it('from 5 Dec a re-read earns ½ too, at most once a calendar month per book (Hanna, 5 Dec)', () => {
    const old = book('loved', '2026-06-01', { sleepRead: true, status: 'read', readCount: 5, finished: ['2026-11-20', '2026-12-03', '2026-12-06', '2026-12-20', '2027-01-04', '2027-01-30'] })
    // 20 Nov and 3 Dec come before the rule; 6 Dec earns (20 Dec is the same month); 4 Jan earns (30 Jan the same month)
    expect(sleepFinishDays([old], '2027-02-01').map((f) => f.day)).toEqual(['2026-12-06', '2027-01-04'])
    // nothing after today counts yet
    expect(sleepFinishDays([old], '2026-12-31').map((f) => f.day)).toEqual(['2026-12-06'])
  })

  it('an old sleep read from Someday earns ½ when she finishes it for the first time', () => {
    const old = book('old', '2026-06-01', { sleepRead: true, status: 'read', started: ['2026-12-06'], finished: ['2026-12-08'] })
    expect(sleepJoins([old], '2026-12-20')).toEqual([])
    expect(sleepFinishDays([old], '2026-12-20').map((f) => f.day)).toEqual(['2026-12-08'])
  })

  it('a Storytel save and a book that becomes a sleep read later come in free', () => {
    const save = book('save', '2026-12-05', { sleepRead: true, ...storytelSavePatch('2026-12-05') })
    expect(sleepJoins([save], '2026-12-20')).toEqual([])
    // a pile book she ticks as a sleep read: it leaves the pile's joins
    const hand = book('hand', '2026-12-05')
    expect(pileJoins([hand], '2026-12-20')).toHaveLength(1)
    expect(pileJoins([apply(hand, { sleepRead: true })], '2026-12-20')).toEqual([])
  })
})

describe('sleep series move up by themselves', () => {
  const series = (i: number, extra: Partial<Book> = {}) => book(`p${i}`, '2026-06-01', { series: 'Percy Jackson', seriesIndex: i, sleepSeries: 'percy jackson', ...extra })

  it('the next book joins the sleep shelf for free, never the pile', () => {
    const shelf = [series(1, { status: 'read', finished: ['2026-12-06'] }), series(2), series(3)]
    const sleep = sleepShelfIds(shelf)
    const patch = sleepMoveUpPatch(shelf[1], sleep, '2026-12-06')
    expect(patch).toEqual({ pileFrom: '2026-12-06', someday: undefined })
    const moved = [shelf[0], apply(shelf[1], patch!), shelf[2]]
    expect(sleepJoins(moved, '2026-12-06').map((j) => j.book.id)).toEqual(['p2'])
    expect(pileJoins(moved, '2026-12-06')).toEqual([])
    expect(pileBooks(moved)).toEqual([])
    expect(applyView(moved, view('sleep')).map((b) => b.id)).toEqual(['p1'])
    expect(applyView(moved, view('want'))).toEqual([])
    // only once
    expect(sleepMoveUpPatch(moved[1], sleep, '2026-12-07')).toBeUndefined()
  })

  it("doesn't charge again for a book that already joined, or move a book that isn't a sleep read", () => {
    const hand = book('hand', '2026-12-05', { series: 'Percy Jackson', seriesIndex: 2, sleepSeries: 'percy jackson' })
    expect(sleepMoveUpPatch(hand, new Set(['hand']), '2026-12-08')).toBeUndefined()
    expect(sleepMoveUpPatch(book('x', '2026-06-01'), new Set(), '2026-12-08')).toBeUndefined()
  })
})
