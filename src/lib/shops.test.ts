import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  PIECES_PER_SHOP,
  SHOPS,
  SHOP_PIECES,
  nextShopPiece,
  readShopSeen,
  shopNextLine,
  shopOf,
  shopOpenedLine,
  shopPalette,
  shopPop,
  shopSteps,
  shopStripLine,
  shopkeeperOf,
  shops,
  writeShopSeen,
} from './shops'
import { village } from './cottage'
import { forestOf } from './podcasts/treehouse'
import { villageLane } from './villagePage'

const TODAY = '2026-12-10'

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A'],
  color: '#ff0000',
  status: 'want',
  addedAt: 0,
  ...extra,
})
const read = (id: string, days: string[], extra: Partial<Book> = {}) =>
  book(id, { status: 'read', readCount: days.length, finished: days, ...extra })
/** `n` books finished one a day in `month` (YYYY-MM), from the 1st */
const finishes = (n: number, month = '2026-11', prefix = 'f', extra: Partial<Book> = {}) =>
  Array.from({ length: n }, (_, i) => read(`${prefix}${String(i).padStart(3, '0')}`, [`${month}-${String(1 + (i % 28)).padStart(2, '0')}`], { addedAt: i, ...extra }))

describe('shop pieces and order (T-0187)', () => {
  it('has ten pieces, from the foundation to the shopkeeper moving in', () => {
    expect(PIECES_PER_SHOP).toBe(10)
    expect(SHOP_PIECES.map((p) => p.id)).toEqual(['foundation', 'walls', 'door', 'window', 'awning', 'sign', 'display', 'lamp', 'flowers', 'keeper'])
  })

  it('builds a different shop each time in a fixed order, then repeats in a new round', () => {
    expect(SHOPS.map((s) => s.kind)).toEqual(['bakery', 'bookshop', 'tearoom', 'florist', 'toyshop', 'icecream', 'cheese', 'sweets', 'hats', 'music'])
    expect(shopOf(0)).toEqual({ kind: 'bakery', round: 0 })
    expect(shopOf(9)).toEqual({ kind: 'music', round: 0 })
    expect(shopOf(10)).toEqual({ kind: 'bakery', round: 1 })
    expect(new Set(SHOPS.map((s) => s.keeper.animal)).size).toBeGreaterThanOrEqual(8)
  })

  it('gives a repeat shop new colours and a new shopkeeper', () => {
    expect(shopPalette(10)).not.toEqual(shopPalette(0))
    expect(shopkeeperOf('bakery', 0).name).toBe('Bruno the bear')
    expect(shopkeeperOf('bookshop', 0).name).toBe('Ottilie the owl')
    expect(shopkeeperOf('bakery', 1).first).not.toBe('Bruno')
    expect(shopOpenedLine({ kind: 'bakery', round: 0 })).toBe('Bruno the bear opened the bakery!')
  })
})

describe('counting finishes (T-0187)', () => {
  it('counts every finish day of every book: pile, Someday, re-reads and audiobooks', () => {
    const books = [
      read('pile', ['2026-11-02'], { pileFrom: '2026-11-01' }),
      read('someday', ['2026-11-03']),
      read('again', ['2025-05-01', '2026-11-04']),
      read('audio', ['2026-11-05'], { format: 'audiobook' } as Partial<Book>),
      book('reading', { status: 'reading' }),
    ]
    const steps = shopSteps(books, TODAY)
    expect(steps.map((s) => `${s.book.id}@${s.day}`)).toEqual(['again@2025-05-01', 'pile@2026-11-02', 'someday@2026-11-03', 'again@2026-11-04', 'audio@2026-11-05'])
    expect(shops(books, TODAY).current.pieces).toBe(4)
  })

  it('leaves out finishes after today and days that cannot be read', () => {
    const books = [read('a', ['2026-12-11', 'soon', '2026-12-01'])]
    expect(shopSteps(books, TODAY).map((s) => s.day)).toEqual(['2026-12-01'])
  })

  it('finishes a shop at ten books, and the next one starts', () => {
    const s = shops(finishes(13), TODAY)
    expect(s.done).toHaveLength(1)
    expect(s.done[0]).toMatchObject({ kind: 'bakery', pieces: 10, done: true, finishedOn: '2026-11-10', year: 2026 })
    expect(s.done[0].steps).toHaveLength(10)
    expect(s.current).toMatchObject({ kind: 'bookshop', pieces: 3, done: false, index: 1 })
    expect(s.total).toBe(13)
  })

  it('counts a sleep read as half a piece: a piece shows once a whole piece is reached', () => {
    const sleepy = finishes(3, '2026-11', 's', { sleepRead: true })
    const one = shops(sleepy.slice(0, 1), TODAY).current
    expect(one).toMatchObject({ pieces: 0, half: true })
    const three = shops(sleepy, TODAY).current
    expect(three).toMatchObject({ pieces: 1, half: true })
    expect(shopStripLine(three)).toBe('The bakery: 1½ of 10 pieces')
    // twenty sleep reads build one whole shop
    const twenty = shops(finishes(20, '2026-11', 's', { sleepRead: true }), TODAY)
    expect(twenty.done).toHaveLength(1)
    expect(twenty.done[0].steps).toHaveLength(20)
    expect(twenty.current.pieces).toBe(0)
  })

  it('lets a book that crosses the line after a half finish that shop, and carries the half over', () => {
    const books = [...finishes(1, '2026-10', 's', { sleepRead: true }), ...finishes(10, '2026-11')]
    const s = shops(books, TODAY)
    expect(s.done).toHaveLength(1)
    expect(s.done[0].steps).toHaveLength(11)
    expect(s.current).toMatchObject({ pieces: 0, half: true })
  })

  it('restarts the count on 1 January: past years keep only their finished shops', () => {
    const books = [...finishes(23, '2025-03', 'a'), ...finishes(4, '2026-02', 'b')]
    const s = shops(books, TODAY)
    expect(s.streets.map((st) => [st.year, st.done.length])).toEqual([[2025, 2]])
    expect(s.done.map((d) => d.year)).toEqual([2025, 2025])
    // the three left over in 2025 don't carry into 2026
    expect(s.current).toMatchObject({ year: 2026, pieces: 4, index: 2, kind: 'tearoom' })
    expect(s.total).toBe(24)
  })

  it('starts this year with a fresh plot when nothing was finished yet', () => {
    const s = shops(finishes(10, '2025-03'), '2026-01-01')
    expect(s.current).toMatchObject({ year: 2026, pieces: 0, half: false, index: 1 })
    expect(shopStripLine(s.current)).toBe('The bookshop: a fresh plot')
  })

  it('says which piece is next', () => {
    expect(nextShopPiece({ pieces: 0 }).label).toBe('the foundation')
    expect(shopNextLine({ pieces: 4, half: false })).toBe('Next: a striped awning. 6 books to go.')
    expect(shopNextLine({ pieces: 9, half: false })).toBe('Next: the shopkeeper moving in. 1 book to go.')
    expect(shopNextLine({ pieces: 9, half: true })).toBe('Next: the shopkeeper moving in. Half a book to go.')
    expect(shopNextLine({ pieces: 2, half: true })).toBe('Next: the door. 7½ books to go.')
  })
})

describe('the pop-in (T-0187)', () => {
  const s = (n: number) => shops(finishes(n), TODAY)
  it('remembers quietly the first time', () => {
    expect(shopPop(undefined, s(4))).toEqual({ seen: { total: 4, done: 0 } })
  })
  it('pops the newest piece in once', () => {
    expect(shopPop({ total: 3, done: 0 }, s(4)).piece).toBe(3)
    expect(shopPop({ total: 4, done: 0 }, s(4)).piece).toBeUndefined()
  })
  it('lets the shopkeeper wave when a shop was finished since', () => {
    expect(shopPop({ total: 9, done: 0 }, s(11))).toEqual({ opened: 0, seen: { total: 11, done: 1 } })
  })
  it('plays nothing when fewer pieces stand (a new year, or a finish undone)', () => {
    expect(shopPop({ total: 6, done: 0 }, s(4))).toEqual({ seen: { total: 4, done: 0 } })
  })
  it('keeps the mark on this device', () => {
    writeShopSeen({ total: 12, done: 1 })
    expect(readShopSeen()).toEqual({ total: 12, done: 1 })
    localStorage.setItem('shops.seen', 'nonsense')
    expect(readShopSeen()).toBeUndefined()
  })
})

describe('shops along the village lane (T-0187)', () => {
  it('puts a signpost at the top of each year, this year first with its shop in progress', () => {
    const books = [...finishes(10, '2025-03', 'a'), ...finishes(14, '2026-02', 'b')]
    const lane = villageLane(village(books, TODAY), forestOf(undefined), shops(books, TODAY))
    expect(lane.map((s) => s.key)).toEqual(['y2026', 's2', 's1', 'y2025', 's0'])
    const progress = lane[1]
    expect(progress.kind === 'shop' && progress.shop.done).toBe(false)
  })

  it('mixes shops with cottages and treehouses by finish day, newest first', () => {
    const books = finishes(10, '2026-11', 'p', { pileFrom: '2026-10-01' })
    const v = village(books, TODAY)
    const forest = forestOf({ n: 40, f: ['2026-11-05', '2026-12-01'] })
    const lane = villageLane(v, forest, shops(books, TODAY))
    // the bakery finished on 10 November; the treehouses on 5 November and 1 December
    expect(lane.map((s) => s.key)).toEqual(['y2026', 's1', 't1', 's0', 't0'])
  })

  it('stands undated treehouses at the old end, after the shops', () => {
    const books = finishes(10, '2026-11')
    const forest = forestOf({ n: 20 })
    const lane = villageLane(village(books, TODAY), forest, shops(books, TODAY))
    expect(lane.map((s) => s.key)).toEqual(['y2026', 's1', 's0', 't0'])
  })
})

describe('the Choice tree builds shop pieces too (T-0190)', () => {
  it('adds its pieces after that day finishes, in the year of the pick; a gift without its book builds nothing', () => {
    const books = finishes(3, '2026-11')
    expect(shops(books, TODAY).current.pieces).toBe(3)
    const gifts = [{ day: '2026-11-02', pieces: 2, book: books[1] }, { day: '2026-11-03', pieces: 1 }]
    const s = shops(books, TODAY, gifts)
    expect(s.current.pieces).toBe(5)
    expect(s.current.steps.map((x) => `${x.book.id}${x.bonus ? `+${x.bonus}` : ''}`)).toEqual(['f000', 'f001', 'f001+2', 'f002'])
  })

  it('a big gift can finish a shop and carry on into the next', () => {
    const books = finishes(8, '2026-11')
    const s = shops(books, TODAY, [{ day: '2026-11-08', pieces: 5, book: books[7] }])
    expect(s.done).toHaveLength(1)
    expect(s.current.pieces).toBe(3)
  })
})
