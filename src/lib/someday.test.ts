import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const {
  KEPT_ON_PILE,
  SOMEDAY_FROM,
  PILE_CAP,
  balanceLine,
  fullPileAddPatch,
  isSomeday,
  leaveUpNextPatch,
  letGoPatch,
  monthBalance,
  onThePile,
  pileFill,
  pileFinishDays,
  pileJoinDay,
  pileJoins,
  pileMeterText,
  stillWantIt,
  storytelSavePatch,
  swapLine,
  swapPatches,
  toPilePatch,
  toSomedayPatch,
} = await import('./someday')
const { readNextChoices, somedayChoices } = await import('./readNext')
const { inBookcase, applyView, START_VIEW } = await import('./shelfFilter')
const { orderPatches } = await import('./upNext')
const { pileHeights } = await import('./pileHeight')
const { wantPile } = await import('./insights')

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

describe('which side a book is on (D-0133)', () => {
  it('moves the old pile to Someday by rule, without writing anything', () => {
    const old = book('old', '2026-06-01')
    expect(isSomeday(old)).toBe(true)
    expect(onThePile(old)).toBe(false)
    // nothing was written on the book
    expect(old.someday).toBeUndefined()
    expect(old.pileFrom).toBeUndefined()
  })

  it('keeps Up next books on the pile', () => {
    expect(isSomeday(book('u', '2026-06-01', { upNext: 2 }))).toBe(false)
    expect(onThePile(book('u', '2026-06-01', { upNext: 2 }))).toBe(true)
  })

  it('puts a book added by hand from SOMEDAY_FROM on straight onto the pile', () => {
    expect(isSomeday(book('new', SOMEDAY_FROM))).toBe(false)
    expect(onThePile(book('new', '2026-12-09'))).toBe(true)
  })

  it('puts a Storytel save on Someday first', () => {
    const save = book('save', '2026-12-09', { storytelId: 's1', ...storytelSavePatch('2026-12-09') })
    expect(isSomeday(save)).toBe(true)
  })

  it('never puts a wish, a read book or one she is reading on Someday', () => {
    expect(isSomeday(book('w', '2026-01-01', { wish: true }))).toBe(false)
    expect(isSomeday(book('r', '2026-01-01', { status: 'read', finished: ['2026-02-01'] }))).toBe(false)
    expect(isSomeday(book('g', '2026-01-01', { status: 'reading' }))).toBe(false)
  })

  it('moves a book both ways with one field each, and Move to Someday takes it out of Up next', () => {
    const old = book('old', '2026-06-01')
    const onPile = apply(old, toPilePatch('2026-12-05'))
    expect(isSomeday(onPile)).toBe(false)
    const back = apply({ ...onPile, upNext: 1 }, toSomedayPatch('2026-12-06'))
    expect(back.upNext).toBeUndefined()
    expect(isSomeday(back)).toBe(true)
    // its earlier join is kept, so the token isn't given back
    expect(back.pileFrom).toBe('2026-12-05')
    expect(isSomeday(apply(back, toPilePatch('2026-12-07')))).toBe(false)
  })

  it('keeps a book on the pile that leaves Up next after being in it at the big move, without a token', () => {
    const u = book('u', '2026-06-01', { upNext: 1 })
    const left = apply(u, { upNext: undefined, ...leaveUpNextPatch(u) })
    expect(left.pileFrom).toBe(KEPT_ON_PILE)
    expect(isSomeday(left)).toBe(false)
    expect(pileJoinDay(left)).toBeUndefined()
    // a book added by hand needs no mark
    expect(leaveUpNextPatch(book('n', '2026-12-05', { upNext: 1 }))).toEqual({})
  })
})

describe('Someday counts nowhere as pile', () => {
  const shelf = [book('old', '2026-06-01', { pages: 400 }), book('new', '2026-12-05', { pages: 200 }), book('u', '2026-03-01', { upNext: 1, pages: 100 })]

  it('is only in the Someday bookcase', () => {
    const old = shelf[0]
    expect(inBookcase(old, 'someday')).toBe(true)
    for (const c of ['all', 'want', 'digital', 'read', 'wish'] as const) expect(inBookcase(old, c)).toBe(false)
    expect(inBookcase(shelf[1], 'someday')).toBe(false)
    expect(applyView(shelf, START_VIEW).map((b) => b.id)).toEqual(['new', 'u'])
    expect(applyView(shelf, { ...START_VIEW, bookcase: 'someday' }).map((b) => b.id)).toEqual(['old'])
  })

  it('is not in the pile height, the pile count or the read-next choices', () => {
    expect(pileHeights(shelf).counts.all).toBe(2)
    expect(wantPile(shelf).books).toBe(2)
    expect(readNextChoices(shelf, '2026-12-10').map((b) => b.id).sort()).toEqual(['new', 'u'])
    expect(somedayChoices(shelf, '2026-12-10').map((b) => b.id)).toEqual(['old'])
  })

  it('gives Someday choices in series order (never book 3 before book 2), without the ones let go', () => {
    const series = [
      book('s1', '2026-01-01', { status: 'read', series: 'Moon', seriesIndex: 1, finished: ['2026-02-01'] }),
      book('s2', '2026-01-01', { series: 'Moon', seriesIndex: 2 }),
      book('s3', '2026-01-01', { series: 'Moon', seriesIndex: 3 }),
      book('gone', '2026-01-01', { someday: { since: '2026-12-03', storytel: true, letGo: true } }),
    ]
    expect(somedayChoices(series, '2026-12-10').map((b) => b.id)).toEqual(['s2'])
  })
})

describe('Up next and the pile', () => {
  it('adding a Someday book to Up next moves it to the pile', () => {
    const old = book('old', '2026-06-01')
    const patches = orderPatches([old], [old])
    expect(patches[0][1]).toMatchObject({ upNext: 1, someday: undefined })
    expect(patches[0][1].pileFrom).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe('Still want it?', () => {
  const save = (id: string, since: string, extra: Partial<Book> = {}) => book(id, since, { storytelId: id, ...storytelSavePatch(since), ...extra })

  it('asks about a Storytel save after 2 weeks on Someday, oldest first', () => {
    const shelf = [save('a', '2026-12-05'), save('b', '2026-12-03'), save('c', '2026-12-10'), book('moved', '2026-01-01', toSomedayPatch('2026-12-03'))]
    expect(stillWantIt(shelf, '2026-12-18').map((b) => b.id)).toEqual(['b'])
    expect(stillWantIt(shelf, '2026-12-19').map((b) => b.id)).toEqual(['b', 'a'])
  })

  it('Yes puts it on the pile; No lets it go, on Someday, and it is not asked again', () => {
    const a = save('a', '2026-12-03')
    const yes = apply(a, toPilePatch('2026-12-20'))
    expect(isSomeday(yes)).toBe(false)
    const no = apply(a, letGoPatch(a, '2026-12-20'))
    expect(isSomeday(no)).toBe(true)
    expect(stillWantIt([no], '2027-02-01')).toEqual([])
    expect(no.someday).toEqual({ since: '2026-12-03', storytel: true, letGo: true })
  })
})

describe('joins and finishes from the pile (the balance counts them; tokens are gone, D-0138)', () => {
  it('counts a finish from the pile and every book joining it', () => {
    const shelf = [
      book('hand', '2026-12-04'), // joins
      book('moved', '2026-03-01', { pileFrom: '2026-12-06' }), // joins
      book('upnext', '2026-03-01', { upNext: 1, status: 'read', started: ['2026-12-03'], finished: ['2026-12-08'] }), // a finish
      book('fromSomeday', '2026-03-01', { status: 'read', started: ['2026-12-03'], finished: ['2026-12-09'] }), // started while on Someday: joins, and a finish
      book('save', '2026-12-05', { storytelId: 'x', ...storytelSavePatch('2026-12-05') }), // neither
      book('loggedRead', '2026-12-07', { status: 'read', finished: ['2026-12-07'] }), // neither: never waited
    ]
    expect(pileJoins(shelf, '2026-12-10').map((j) => j.book.id).sort()).toEqual(['fromSomeday', 'hand', 'moved'])
    expect(pileFinishDays(shelf, '2026-12-10').map((f) => f.book.id).sort()).toEqual(['fromSomeday', 'upnext'])
  })
})

describe('the pile cap (Hanna, 10 December 2026, D-0138)', () => {
  const pile = (n: number, from = 0) => Array.from({ length: n }, (_, i) => book(`p${from + i}`, '2026-12-04'))

  it('holds 15: Up next counts, Someday, wishes and sleep reads don’t', () => {
    expect(PILE_CAP).toBe(15)
    const shelf = [
      ...pile(12),
      book('queued', '2026-03-01', { upNext: 1 }), // Up next: on the pile
      book('someday', '2026-03-01'), // the big move: Someday
      book('wish', '2026-12-04', { wish: true }),
      book('sleep', '2026-12-04', { sleepRead: true }),
    ]
    expect(pileFill(shelf)).toEqual({ count: 13, cap: 15, room: true, over: false })
    expect(pileMeterText(pileFill(shelf))).toBe('Pile 13 / 15')
  })

  it('has room below 15, is full at 15 and over above it', () => {
    expect(pileFill(pile(14)).room).toBe(true)
    expect(pileFill(pile(15))).toMatchObject({ count: 15, room: false, over: false })
    expect(pileFill(pile(17))).toMatchObject({ count: 17, room: false, over: true })
    expect(swapLine(pileFill(pile(15)))).toBe('Your pile is full: 15 of 15.')
    expect(swapLine(pileFill(pile(17)))).toMatch(/^Your pile has 17 of 15\. A swap keeps it at 17/)
  })

  it('a new want-to-read book on a full pile waits on Someday; with room it stays', () => {
    const fresh = book('new', '2026-12-10')
    expect(fullPileAddPatch([...pile(14), fresh], fresh, '2026-12-10')).toBeUndefined()
    const patch = fullPileAddPatch([...pile(15), fresh], fresh, '2026-12-10')
    expect(patch).toEqual({ someday: { since: '2026-12-10' } })
    const waiting = apply(fresh, patch!)
    expect(isSomeday(waiting)).toBe(true)
    expect(pileFill([...pile(15), waiting]).count).toBe(15)
  })

  it('over the cap nothing moves by itself, and adding stays blocked until it is below 15', () => {
    const over = pile(17)
    const fresh = book('new', '2026-12-10')
    expect(fullPileAddPatch([...over, fresh], fresh, '2026-12-10')).toBeDefined()
    // finishing three brings it to 14: then a book joins freely
    const after = over.map((b, i) => (i < 3 ? { ...b, status: 'read' as const, finished: ['2026-12-10'] } : b))
    expect(pileFill(after).count).toBe(14)
    expect(fullPileAddPatch([...after, fresh], fresh, '2026-12-10')).toBeUndefined()
  })

  it('never asks about a book that doesn’t land on the pile', () => {
    const shelf = pile(15)
    for (const b of [
      book('read', '2026-12-10', { status: 'read', finished: ['2026-12-10'] }),
      book('save', '2026-12-10', storytelSavePatch('2026-12-10')),
      book('wish', '2026-12-10', { wish: true }),
      book('sleep', '2026-12-10', { sleepRead: true }),
    ])
      expect(fullPileAddPatch([...shelf, b], b, '2026-12-10')).toBeUndefined()
  })

  it('the swap sends one back to Someday and lets the other join: the pile stays the same size', () => {
    const shelf = pile(15)
    const incoming = book('dream', '2026-03-01') // on Someday
    const out = shelf[0]
    const patches = swapPatches(incoming, out, '2026-12-10')
    expect(patches).toEqual([
      [out.id, { someday: { since: '2026-12-10' }, upNext: undefined }],
      [incoming.id, { pileFrom: '2026-12-10', someday: undefined }],
    ])
    const after = [...shelf, incoming].map((b) => {
      const p = patches.find(([id]) => id === b.id)
      return p ? apply(b, p[1]) : b
    })
    expect(pileFill(after).count).toBe(15)
    expect(isSomeday(after.find((b) => b.id === out.id)!)).toBe(true)
    expect(onThePile(after.find((b) => b.id === 'dream')!)).toBe(true)
  })
})

describe('this month’s balance', () => {
  it('counts books added to the pile and read from it this month', () => {
    const shelf = [
      book('hand', '2026-12-04'),
      book('upnext', '2026-03-01', { upNext: 1, status: 'read', started: ['2026-12-03'], finished: ['2026-12-08'] }),
      book('jan', '2027-01-03'),
    ]
    expect(monthBalance(shelf, '2026-12-20')).toEqual({ added: 1, read: 1 })
    expect(monthBalance(shelf, '2027-01-05')).toEqual({ added: 1, read: 0 })
  })

  it('says it plainly', () => {
    expect(balanceLine({ added: 0, read: 0 })).toMatch(/fresh start/)
    expect(balanceLine({ added: 1, read: 3 })).toBe('Your pile is 2 smaller than at the start of the month 🎉')
    expect(balanceLine({ added: 2, read: 2 })).toBe('In balance: as many out as in.')
    expect(balanceLine({ added: 3, read: 1 })).toMatch(/grew by 2/)
  })
})

describe('the balance scale (Hanna, 2 December)', () => {
  it('tips to the heavier side, 6° a book, at most 18°', async () => {
    const { scaleTilt } = await import('./someday')
    expect(scaleTilt({ added: 1, read: 1 })).toBe(0)
    expect(scaleTilt({ added: 0, read: 2 })).toBe(12)
    expect(scaleTilt({ added: 5, read: 0 })).toBe(-18)
  })
})

describe('a Someday book she starts (on Storytel) counts like a pile book (Hanna, 2 December)', () => {
  const at = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12).getTime()
  const base = { title: 'T', authors: ['A'], color: '#888888' }
  it('an old pile book resting on Someday: starting joins the pile, finishing counts as read from it', async () => {
    const { pileJoins, pileFinishDays } = await import('./someday')
    const b = { ...base, id: 'old', status: 'read' as const, addedAt: at('2025-05-01'), started: ['2026-12-05'], finished: ['2026-12-20'], readCount: 1 }
    expect(pileJoins([b], '2026-12-31').map((j) => j.day)).toEqual(['2026-12-05'])
    expect(pileFinishDays([b], '2026-12-31').map((f) => f.day)).toEqual(['2026-12-20'])
  })
  it('a new Storytel save she starts in its wait joins the pile that day and is never asked about', async () => {
    const { pileJoins, stillWantIt } = await import('./someday')
    const b = { ...base, id: 'save', status: 'reading' as const, addedAt: at('2026-12-03'), someday: { since: '2026-12-03', storytel: true as const }, started: ['2026-12-04'] }
    expect(stillWantIt([b], '2026-12-30')).toEqual([])
    expect(pileJoins([b], '2026-12-30').map((j) => j.day)).toEqual(['2026-12-04'])
  })
})

describe('the balance scale keeps running (Hanna, 2 December)', () => {
  it('counts every join and pile finish since the start, not just this month', async () => {
    const { totalBalance } = await import('./someday')
    const at = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12).getTime()
    const b = (id: string, extra: object) => ({ id, title: id, authors: ['A'], color: '#888888', status: 'want' as const, ...extra })
    const shelf = [b('dec', { addedAt: at('2026-12-05') }), b('jan', { addedAt: at('2027-01-05') })]
    expect(totalBalance(shelf as never, '2027-01-20')).toEqual({ added: 2, read: 0 })
  })
})

describe('a year on the pile (Hanna, 3 December 2026)', () => {
  const t = (d: string) => new Date(`${d}T12:00:00`).getTime()
  const pile = (extra: Partial<Book>): Book => ({ id: 'x', title: 'X', authors: [], status: 'want', addedAt: t('2027-01-05'), ...extra }) as Book
  it('asks about a pile book after 12 months, not before, and never one in Up next', async () => {
    const { stillOnPile, keepOnPilePatch } = await import('./someday')
    expect(stillOnPile([pile({})], '2028-01-04')).toEqual([])
    expect(stillOnPile([pile({})], '2028-01-05').map((b) => b.id)).toEqual(['x'])
    expect(stillOnPile([pile({ upNext: 1 })], '2028-06-01')).toEqual([])
    expect(stillOnPile([pile({ ...keepOnPilePatch('2028-01-05') })], '2028-06-01')).toEqual([])
    expect(stillOnPile([pile({ someday: { since: '2027-02-01' } })], '2028-06-01')).toEqual([])
  })
  it('counts from the day a Someday book moved to the pile', async () => {
    const { stillOnPile } = await import('./someday')
    const moved = pile({ addedAt: t('2025-01-01'), pileFrom: '2027-03-01' })
    expect(stillOnPile([moved], '2028-02-28')).toEqual([])
    expect(stillOnPile([moved], '2028-03-01')).toHaveLength(1)
  })
})
