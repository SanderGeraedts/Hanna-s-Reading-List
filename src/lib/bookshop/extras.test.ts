import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { addDays } from '../creatures/days'
import { catSpot, dogVisits, isFavourite, nextShopEvent, shopEventIn, shopEventOn, shopGrowth, staffPickCards, STAGES } from './extras'
import { EVENT_CUSTOMERS, EXTRAS_START, MAX_FAVOURITES, SHOP_START } from './numbers'
import { orderedBy, REGULARS, regularLine, regularsFor } from './regulars'
import { deriveBookshop } from './shop'
import type { Bookshop, Line } from './shop'
import { eventSentence, growthSentence, noteBoard, orderBySentence } from './words'

/** The bookshop extras Hanna chose on 29 November: all worked out, nothing saved. */

let next = 0
const book = (over: Partial<Book> = {}): Book => ({ id: `x${next++}`, title: 'A book', authors: [], color: '#333', status: 'read', addedAt: 0, ...over })
const line = (b: Book, copies = 3): Line => ({ id: b.id, book: b, copies })
const midnight = (d: string) => new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10))).getTime()

describe('her favourites: staff pick cards', () => {
  it('are the books she finished and rated 4½ stars or more', () => {
    expect(isFavourite({ rating: 5, status: 'read' })).toBe(true)
    expect(isFavourite({ rating: 4.5, finished: ['2026-01-01'], status: 'reading' })).toBe(true)
    expect(isFavourite({ rating: 4, status: 'read' })).toBe(false)
    expect(isFavourite({ rating: 5, status: 'reading' })).toBe(false)
    expect(isFavourite({ rating: 5, status: 'read', wish: true })).toBe(false)
  })

  it('stand in the window for at most three favourites with copies left, best rated first', () => {
    const shelf = [line(book({ rating: 4.5 })), line(book({ rating: 5 })), line(book({ rating: 3 })), line(book({ rating: 5 }), 9), line(book({ rating: 4.5 }))]
    const cards = staffPickCards({ shelf })
    expect(cards).toHaveLength(MAX_FAVOURITES)
    expect(cards.map((c) => c.book.rating)).toEqual([5, 5, 4.5])
    expect(cards[0].copies).toBe(9)
  })

  it('sell faster from the day the extras start, and not before', () => {
    const loved = book({ id: 'loved', title: 'Loved', rating: 5, finished: ['2020-01-01'] })
    const others = Array.from({ length: 30 }, (_, i) => book({ id: `o${String(i).padStart(2, '0')}`, finished: ['2020-01-01'] }))
    // a big pile of the loved book and of every other book, from before the shop opened
    const books = [loved, ...others].map((b) => ({ ...b, pages: 300, readingLog: { [SHOP_START]: 1 }, finished: [SHOP_START] }))
    const soldOf = (shop: Bookshop, id: string) => shop.sales.flatMap((s) => s.titles).filter((t) => t.id === id).reduce((n, t) => n + t.copies, 0)
    const plain = books.map((b) => ({ ...b, rating: 3 }))
    const at = midnight(addDays(EXTRAS_START, 6))
    const withFav = deriveBookshop(books, [], at)
    const without = deriveBookshop(plain, [], at)
    // the same number of copies sold in all; more of them were the loved book
    expect(withFav.sold).toBe(without.sold)
    expect(soldOf(withFav, 'loved')).toBeGreaterThan(soldOf(without, 'loved'))
    // before the extras started, the days are exactly as they were
    const before = midnight(EXTRAS_START)
    const shape = (shop: Bookshop) => shop.sales.map((s) => s.titles.map((t) => `${s.day}:${t.id}:${t.copies}`))
    expect(shape(deriveBookshop(books, [], before))).toEqual(shape(deriveBookshop(plain, [], before)))
  })
})

describe('shop events, about once a month', () => {
  it('is one Saturday a month, the same every time', () => {
    const e = shopEventIn('2027-03')
    expect(e).toEqual(shopEventIn('2027-03'))
    expect(new Date(midnight(e.day)).getDay()).toBe(6)
    expect(['signing', 'bookclub', 'sale', 'poetry']).toContain(e.kind)
  })

  it('joins in with the celebrations', () => {
    expect(shopEventIn('2026-10')).toMatchObject({ day: '2026-10-31', kind: 'halloween' })
    expect(shopEventIn('2026-11')).toMatchObject({ day: '2026-11-28', kind: 'sinterklaas' })
    expect(shopEventIn('2026-12')).toMatchObject({ day: '2026-12-19', kind: 'christmas' })
  })

  it('only happens from the day the extras start', () => {
    expect(shopEventOn('2026-11-28')).toBeNull()
    expect(shopEventOn('2026-12-19')?.name).toBe('Christmas story evening')
    expect(shopEventOn('2026-12-18')).toBeNull()
    expect(nextShopEvent('2026-12-02').day).toBe('2026-12-19')
    expect(nextShopEvent('2026-12-20').day.slice(0, 7)).toBe('2027-01')
  })

  it('brings more customers, and pins its own note on the board', () => {
    const books = Array.from({ length: 40 }, (_, i) => book({ id: `e${i}`, pages: 300, readingLog: { [SHOP_START]: 1 }, finished: [SHOP_START] }))
    const shop = deriveBookshop(books, [], midnight('2026-12-20'))
    const on = (d: string) => shop.recent.find((r) => r.day === d)!.copies
    expect(on('2026-12-19')).toBe(Math.floor(shop.trading.customers * EVENT_CUSTOMERS))
    expect(on('2026-12-18')).toBe(shop.trading.customers)
    const note = noteBoard(shop).find((n) => n.id === '2026-12-19:event')
    expect(note?.by).toBe('the shop')
    expect(note?.text).toMatch(/Christmas story evening/)
  })
})

describe('her dog visits, and the cat naps', () => {
  it('visits on about one day in three from the extras on, never before', () => {
    const days = Array.from({ length: 300 }, (_, i) => addDays(EXTRAS_START, i))
    const visits = days.filter(dogVisits).length
    expect(visits).toBeGreaterThan(60)
    expect(visits).toBeLessThan(140)
    expect(dogVisits('2026-11-30')).toBe(false)
  })

  it('the cat naps on the stacks on most days', () => {
    const days = Array.from({ length: 200 }, (_, i) => catSpot(addDays(EXTRAS_START, i)))
    expect(days.filter((s) => s === 'stacks').length).toBeGreaterThan(70)
    expect(new Set(days)).toEqual(new Set(['stacks', 'shelf', 'counter']))
  })
})

describe('the regulars', () => {
  it('are six made-up people, each with a genre and a story', () => {
    expect(REGULARS).toHaveLength(6)
    for (const r of REGULARS) expect(r.story.length).toBeGreaterThanOrEqual(5)
  })

  it('read their own genre, and their story goes on, then they are simply back again', () => {
    const mira = REGULARS.find((r) => r.id === 'mira')!
    expect(regularsFor({ genres: ['Fantasy'] }).map((r) => r.id)).toEqual(['mira'])
    expect(regularsFor({ genres: [] })).toEqual([])
    expect(regularLine(mira, 0)('Babel')).toMatch(/Exams start/)
    expect(regularLine(mira, 2)('Babel')).toMatch(/Last exam/)
    expect(regularLine(mira, mira.story.length)('Babel')).toMatch(/Babel/)
  })

  it('order books in their genre', () => {
    expect(orderedBy({ day: '2026-12-03', book: { genres: ['Crime', 'Thriller'] } }).id).toBe('joost')
    expect(REGULARS).toContain(orderedBy({ day: '2026-12-03', book: { genres: ['Poetry'] } }))
  })

  it('write notes from the extras on: a story note, a staff-pick note, and her dog', () => {
    const fantasy = book({ id: 'f', title: 'Dragon Days', genres: ['Fantasy'] })
    const loved = book({ id: 'l', title: 'Loved', genres: ['Romance'], rating: 5 })
    const plain = book({ id: 'p', title: 'Plain' })
    const days = Array.from({ length: 12 }, (_, i) => addDays(EXTRAS_START, i))
    const shop = { sales: days.map((day) => ({ day, titles: [line(fantasy), line(loved), line(plain)] })) } as unknown as Bookshop
    const board = noteBoard(shop)
    const mira = board.filter((n) => n.by === 'Mira')
    expect(mira.length).toBeGreaterThan(5)
    // oldest first: her story in order
    expect(mira.at(-1)!.text).toMatch(/Exams start on Monday/)
    expect(board.filter((n) => n.by === 'Noor').every((n) => /Staff pick/i.test(n.text))).toBe(true)
    const dogDays = days.filter(dogVisits)
    expect(dogDays.length).toBeGreaterThan(0)
    for (const d of dogDays) expect(board.some((n) => n.day === d && /dog/i.test(n.text))).toBe(true)
  })

  it('leave the notes before the extras exactly as they were', () => {
    const fantasy = book({ id: 'f2', title: 'Dragon Days', genres: ['Fantasy'] })
    const shop = { sales: [{ day: '2026-11-30', titles: [line(fantasy)] }] } as unknown as Bookshop
    const [note] = noteBoard(shop)
    expect(note.by).not.toBe('Mira')
  })
})

describe('the extras in her words', () => {
  it('says what the next event is, or today’s', () => {
    expect(eventSentence('2026-12-02')).toBe('Next event: Christmas story evening, Sat 19 Dec.')
    expect(eventSentence('2026-12-19')).toMatch(/^Today: Christmas story evening!/)
  })
  it('says how big the shop is and what the next room takes', () => {
    expect(growthSentence({ sold: 100, orders: [] })).toBe('A corner shop. Next: a second room, after 300 more copies sold and 2 more orders filled.')
  })
  it('says who placed an order', () => {
    expect(orderBySentence({ day: '2026-12-03', book: book({ genres: ['Mystery'] }) })).toBe('for Joost, the retired postman')
  })
})

describe('the shop grows', () => {
  const order = (filled: boolean) => ({ filled: filled ? '2026-12-01' : null }) as never
  it('from a corner shop, with what is left to the next room', () => {
    const g = shopGrowth({ sold: 100, orders: [order(true)] })
    expect(g.stage.id).toBe('corner')
    expect(g.next?.id).toBe('room')
    expect(g.toGo).toBe('300 more copies sold and 1 more order filled')
  })
  it('needs both copies sold and orders filled', () => {
    expect(shopGrowth({ sold: 5000, orders: [order(true), order(true)] }).stage.id).toBe('room')
    expect(shopGrowth({ sold: 5000, orders: Array.from({ length: 10 }, () => order(true)) }).stage.id).toBe('children')
    expect(shopGrowth({ sold: 5000, orders: Array.from({ length: 10 }, () => order(true)) }).next).toBeNull()
    expect(STAGES.map((s) => s.id)).toEqual(['corner', 'room', 'cafe', 'children'])
  })
})
