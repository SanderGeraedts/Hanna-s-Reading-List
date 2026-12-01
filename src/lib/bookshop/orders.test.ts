import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { addDays } from '../creatures/days'
import { seededHash } from '../creatures/hash'
import { daysToFinish } from '../finishEstimate'
import { ORDER_DAYS, ORDER_TIP, ORDER_TIP_FAST, ORDERS_START } from './numbers'
import * as numbers from './numbers'
import { deriveOrders, openOrder, orderCandidates, orderDaysLeft } from './orders'
import { deriveBookshop } from './shop'

/**
 * Customer orders (T-0136, D-0104 §1–5): one at a time, replayed from her books, for a book she
 * would finish within a week at her pace; a bigger tip within the week.
 */

const S = ORDERS_START
const day = (n: number) => addDays(S, n)
const at = (d: string) => new Date(`${d}T21:00:00`).getTime()

const book = (id: string, over: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['Someone'], color: '#333', status: 'reading', addedAt: 0, ...over })

/** Read `share` of the book on each of the six days before the start: 6 × 0.09 → 5 days left, 6 × 0.07 → 9. */
function reading(id: string, share: number, over: Partial<Book> = {}): Book {
  const log = Object.fromEntries([-6, -5, -4, -3, -2, -1].map((n) => [day(n), share]))
  return book(id, { started: [day(-6)], readingLog: log, progress: share * 6, pages: 300, ...over })
}

/** Like `reading`, and a little more on the first three days after the start, so it stays a candidate. */
function stillReading(id: string, over: Partial<Book> = {}): Book {
  const b = reading(id, 0.09, over)
  return { ...b, readingLog: { ...b.readingLog, [day(0)]: 0.02, [day(1)]: 0.02, [day(2)]: 0.02 }, progress: 0.6 }
}

/** The book as it stood at the end of the day before the start, as the order sees it. */
const leftAtStart = (b: Book) => daysToFinish(b, S)

describe('orders, choosing', () => {
  it('orders a reading book she would finish in 5 days, on ORDERS_START', () => {
    const a = reading('a', 0.09)
    expect(leftAtStart(a)).toBe(5)
    const orders = deriveOrders([a], S)
    expect(orders).toHaveLength(1)
    expect(orders[0]).toMatchObject({ day: S, id: 'a', filled: null, ended: null, tip: 0, lastFastDay: day(ORDER_DAYS) })
    expect(openOrder(orders)?.id).toBe('a')
  })

  it('does not order the same book at 9 days that day', () => {
    const a = reading('a', 0.07)
    expect(leftAtStart(a)).toBe(9)
    expect(orderCandidates([a], S)).toEqual([])
    expect(deriveOrders([a], S)).toEqual([])
  })

  it('can order the next book of a series she is in, when its length fits 7 days at her pace', () => {
    const one = book('s1', {
      title: 'Saga 1',
      series: 'Saga',
      seriesIndex: 1,
      status: 'read',
      pages: 300,
      started: [day(-10)],
      finished: [day(-3)],
      readingLog: Object.fromEntries([-10, -9, -8, -7, -6, -5, -4, -3].map((n) => [day(n), 0.125])),
    })
    // 300 pages over 14 days ≈ 21 pages a day: 100 pages fit a week, 400 don't
    const two = book('s2', { title: 'Saga 2', series: 'Saga', seriesIndex: 2, status: 'want', pages: 100 })
    expect(orderCandidates([one, two], S).map((b) => b.id)).toEqual(['s2'])
    expect(orderCandidates([one, { ...two, pages: 400 }], S)).toEqual([])
    // listened only: its minutes against her listening pace
    const heard = { ...one, minutes: 600, formats: ['storytel' as const] }
    const next = { ...two, pages: undefined, minutes: 120, formats: ['storytel' as const] }
    expect(orderCandidates([heard, next], S).map((b) => b.id)).toEqual(['s2'])
  })

  it('never orders a sleep read, a wish, a did-not-finish book or a book not out yet', () => {
    const edited = at(day(-20))
    expect(deriveOrders([reading('a', 0.09, { sleepRead: true })], day(5))).toEqual([])
    expect(deriveOrders([reading('a', 0.09, { wish: true, editedAt: edited })], day(5))).toEqual([])
    expect(deriveOrders([reading('a', 0.09, { status: 'dnf', editedAt: edited })], day(5))).toEqual([])
    expect(deriveOrders([reading('a', 0.09, { releaseDate: '2030-01-01' })], day(5))).toEqual([])
  })

  it('picks the same one of two candidates on every run, seeded by the day', () => {
    const books = [reading('a', 0.09), reading('b', 0.09)]
    const first = deriveOrders(books, S)
    expect(deriveOrders(books, S)).toEqual(first)
    expect(first[0].id).toBe(['a', 'b'][seededHash(`order:${S}`) % 2])
  })

  it('sends no customer on a day without a candidate, and tries again the next day', () => {
    // started two days before: only two reading days by the start, three the day after
    const b = book('b', { started: [day(-2)], readingLog: { [day(-2)]: 0.15, [day(-1)]: 0.15, [day(0)]: 0.15 }, progress: 0.45 })
    expect(orderCandidates([b], S)).toEqual([])
    const orders = deriveOrders([b], day(1))
    expect(orders.map((o) => o.day)).toEqual([day(1)])
  })
})

describe('orders, filling', () => {
  const finishedOn = (b: Book, d: string): Book => ({ ...b, status: 'read', progress: 1, finished: [d], readingLog: { ...b.readingLog, [d]: 1 - (b.progress ?? 0) } })

  it('tips ORDER_TIP_FAST for a finish 4 days after the order day', () => {
    const orders = deriveOrders([finishedOn(reading('a', 0.09), day(4))], day(6))
    expect(orders[0]).toMatchObject({ filled: day(4), tip: ORDER_TIP_FAST })
  })

  it('tips ORDER_TIP for a finish 10 days after, with no other order in between', () => {
    const orders = deriveOrders([finishedOn(reading('a', 0.09), day(10))], day(12))
    expect(orders).toHaveLength(1)
    expect(orders[0]).toMatchObject({ filled: day(10), tip: ORDER_TIP })
  })

  it('sends the next customer the day after the fill, not the same day', () => {
    const books = [stillReading('a'), stillReading('b')]
    const first = deriveOrders(books, S)[0].id
    const filled = books.map((b) => (b.id === first ? finishedOn(b, day(2)) : b))
    const orders = deriveOrders(filled, day(5))
    expect(orders[0]).toMatchObject({ id: first, filled: day(2) })
    expect(orders[1].day).toBe(day(3))
    expect(orders[1].id).not.toBe(first)
  })

  it('ends the order with no tip when the book becomes a wish or did-not-finish; a customer comes the next day', () => {
    for (const change of [{ wish: true }, { status: 'dnf' as const }]) {
      const books = [stillReading('a', { ...change, editedAt: at(day(2)) }), stillReading('b')]
      // b was there all along: whichever was picked first, follow a's order if it got one
      const orders = deriveOrders(books, day(5))
      const mine = orders.find((o) => o.id === 'a')
      if (mine) {
        expect(mine).toMatchObject({ ended: day(2), filled: null, tip: 0 })
        const after = orders[orders.indexOf(mine) + 1]
        expect(after.day).toBe(day(3))
      }
      // and on its own: the order for a ends on its change day
      const alone = deriveOrders([books[0]], day(5))
      expect(alone[0]).toMatchObject({ id: 'a', ended: day(2), tip: 0 })
    }
  })

  it('a removed book leaves no order and no tip behind', () => {
    const a = finishedOn(reading('a', 0.09), day(4))
    const shop = deriveBookshop([], [], at(day(6)))
    expect(shop.orders).toEqual([])
    expect(deriveBookshop([a], [], at(day(6))).orders[0].tip).toBe(ORDER_TIP_FAST)
  })

  it('makes deriveBookshop earned exactly the tip higher than the same books without orders, with the tip per order', () => {
    const books = [finishedOn(reading('a', 0.09), day(4))]
    const withOrders = deriveBookshop(books, [], at(day(6)))
    const without = deriveBookshop(books, [], at(day(6)), { ordersStart: '2099-01-01' })
    expect(withOrders.orders.map((o) => o.tip)).toEqual([ORDER_TIP_FAST])
    expect(withOrders.earned - without.earned).toBe(ORDER_TIP_FAST)
    expect(withOrders.recent.find((d) => d.day === day(4))?.orders.map((o) => o.id)).toEqual(['a'])
    expect(withOrders.order).toBeNull()
  })

  it('keeps every order number in numbers.ts', () => {
    expect(Object.keys(numbers)).toEqual(expect.arrayContaining(['ORDERS_START', 'ORDER_DAYS', 'ORDER_TIP_FAST', 'ORDER_TIP']))
    expect(ORDER_TIP_FAST).toBeGreaterThan(ORDER_TIP)
  })

  it('counts the days left of the week', () => {
    const [o] = deriveOrders([reading('a', 0.09)], day(2))
    expect(orderDaysLeft(o, day(2))).toBe(5)
    expect(orderDaysLeft(o, day(7))).toBe(0)
    expect(orderDaysLeft(o, day(9))).toBeLessThan(0)
  })
})
