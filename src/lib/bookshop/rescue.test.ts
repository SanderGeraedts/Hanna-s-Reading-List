import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { addDays } from '../creatures/days'
import { RESCUE_COINS, RESCUE_GAP_DAYS } from './numbers'
import { isRescue, rescues } from './rescue'
import { deriveBookshop } from './shop'

/**
 * The rescued-book bonus (T-0134, D-0102 §5): finishing a book she started before her newest
 * book, after it lay 7+ days in a row unread, earns 40 extra coins in the shop.
 */

const book = (id: string, over: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#333',
  status: 'reading',
  addedAt: 0,
  ...over,
})

/** A reading log with a share on each of these days. */
const logOn = (...days: string[]) => Object.fromEntries(days.map((d) => [d, 0.1]))

const dec = (n: number) => `2026-12-${String(n).padStart(2, '0')}`

/** Customer orders (T-0136) tip on their own; kept out so only the rescue differs. */
const NO_ORDERS = { ordersStart: '2099-01-01' }

/** Started 1 Dec, read 1–3 Dec, then `quiet` empty days, finished the day after. */
function leftLying(quiet = 9, over: Partial<Book> = {}): Book {
  const finish = addDays(dec(3), quiet + 1)
  return book('old', {
    title: 'The Hobbit',
    status: 'read',
    started: [dec(1)],
    finished: [finish],
    readingLog: { ...logOn(dec(1), dec(2), dec(3)), [finish]: 0.7 },
    ...over,
  })
}
const newer = (over: Partial<Book> = {}) => book('new', { started: [dec(5)], readingLog: logOn(dec(5), dec(6)), ...over })

describe('rescue: a book she left lying and finished', () => {
  it('a book started 1 Dec, read 1–3 Dec, nothing 4–12 Dec, another book started 5 Dec, finished 13 Dec → rescued', () => {
    const old = leftLying(9)
    expect(old.finished).toEqual([dec(13)])
    expect(isRescue(old, dec(13), [old, newer()])).toBe(true)
    expect(rescues([old, newer()]).map((r) => [r.id, r.day, r.coins])).toEqual([['old', dec(13), RESCUE_COINS]])
  })

  it('the same with only 6 empty days → not rescued', () => {
    const old = leftLying(RESCUE_GAP_DAYS - 1)
    expect(rescues([old, newer()])).toEqual([])
  })

  it('exactly 7 empty days in a row is enough', () => {
    expect(rescues([leftLying(RESCUE_GAP_DAYS), newer()])).toHaveLength(1)
  })

  it('no other book started after it → not rescued', () => {
    expect(rescues([leftLying()])).toEqual([])
    // started before it does not count either
    expect(rescues([leftLying(), newer({ started: ['2026-11-28'], readingLog: undefined })])).toEqual([])
  })

  it('the newer book a sleep read (ticked itself or through its series) → not rescued', () => {
    expect(rescues([leftLying(), newer({ sleepRead: true })])).toEqual([])
    const sleepy = [
      newer({ title: 'Dream, Book 1', series: 'Dream', sleepSeries: 'dream' }),
      book('d2', { title: 'Dream, Book 2', series: 'Dream', status: 'want', sleepSeries: 'dream' }),
    ]
    expect(rescues([leftLying(), ...sleepy])).toEqual([])
  })

  it('the finished book a sleep read → not rescued', () => {
    expect(rescues([leftLying(9, { sleepRead: true }), newer()])).toEqual([])
  })

  it('a finish before SHOP_START → not rescued', () => {
    const nov = (n: number) => `2026-11-${String(n).padStart(2, '0')}`
    const old = book('old', { status: 'read', started: [nov(1)], finished: [nov(13)], readingLog: logOn(nov(1), nov(2), nov(3)) })
    expect(rescues([old, newer({ started: [nov(5)] })])).toEqual([])
  })

  it('a book with no started uses its first readingLog day', () => {
    const old = leftLying(9, { started: undefined })
    expect(rescues([old, newer()])).toHaveLength(1)
    // with no start and no reading noted, there is nothing to measure from
    expect(rescues([leftLying(9, { started: undefined, readingLog: undefined }), newer()])).toEqual([])
  })

  it('a newer book with no started counts from its first reading-log day', () => {
    expect(rescues([leftLying(), newer({ started: undefined })])).toHaveLength(1)
  })
})

describe('shop: the rescue bonus in the bookshop', () => {
  const at = (day: string) => new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)), 23, 0).getTime()

  it('deriveBookshop with one rescued finish has earned exactly 40 higher than the same books without the gap', () => {
    const rescued = [leftLying(9), newer()]
    // the same reading, but no gap: read every day from 1 to 12 Dec
    const days = Array.from({ length: 12 }, (_, i) => dec(i + 1))
    const steady = [leftLying(9, { readingLog: { ...logOn(...days), [dec(13)]: 0.7 } }), newer()]
    // same minutes either way, so the copies (and every sale) are the same: give both the same total share
    const total = (b: Book) => Object.values(b.readingLog ?? {}).reduce((n, x) => n + x, 0)
    const pad = total(steady[0]) - total(rescued[0])
    rescued[0] = { ...rescued[0], readingLog: { ...rescued[0].readingLog, [dec(13)]: 0.7 + pad } }
    const a = deriveBookshop(rescued, [], at(dec(20)), NO_ORDERS)
    const b = deriveBookshop(steady, [], at(dec(20)), NO_ORDERS)
    expect(a.sold).toBe(b.sold)
    expect(a.earned - b.earned).toBe(RESCUE_COINS)
    expect(b.rescues).toEqual([])
  })

  it('the bonus is visible per book, and in that day’s line', () => {
    const shop = deriveBookshop([leftLying(9), newer()], [], at(dec(20)))
    expect(shop.rescues.map((r) => [r.book.title, r.day, r.coins])).toEqual([['The Hobbit', dec(13), RESCUE_COINS]])
    const day = shop.recent.find((d) => d.day === dec(13))!
    expect(day.rescues.map((r) => r.id)).toEqual(['old'])
    expect(day.coins).toBeGreaterThanOrEqual(RESCUE_COINS)
    expect(shop.recent.filter((d) => d.day !== dec(13)).every((d) => d.rescues.length === 0)).toBe(true)
  })

  it('a rescue on a day nothing sold still shows that day, with its coins', () => {
    // one second past midnight on 13 Dec: no customer has come in yet that day
    const shop = deriveBookshop([leftLying(9), newer()], [], new Date(2026, 11, 13, 0, 0, 1).getTime())
    const day = shop.recent.find((d) => d.day === dec(13))!
    expect(day.copies).toBe(0)
    expect(day.coins).toBe(RESCUE_COINS)
    expect(shop.earned).toBe(RESCUE_COINS + shop.recent.filter((d) => d.day < dec(13)).reduce((n, d) => n + d.coins, 0))
  })

  it('a rescue still to come (after today) earns nothing yet', () => {
    const shop = deriveBookshop([leftLying(9), newer()], [], at(dec(12)))
    expect(shop.rescues).toEqual([])
  })
})
