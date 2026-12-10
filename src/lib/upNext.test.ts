import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { UP_NEXT_MAX, addToUpNext, earlierInSeries, isUpNext, moveInUpNext, nextInSeries, orderPatches, upNextList, upNextNeedsSwap } from './upNext'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#335577', status: 'want', addedAt: 1, pileFrom: '2026-12-01', ...extra })
const saga = (n: number, extra: Partial<Book> = {}) => book(`s${n}`, { title: `Saga, #${n}`, series: 'Saga', seriesIndex: n, ...extra } as Partial<Book>)

describe('Up next (Hanna, 29 November)', () => {
  it('is her pile books in her order; a book she started, read or wished for leaves it', () => {
    const books = [book('a', { upNext: 2 }), book('b', { upNext: 1 }), book('c', { upNext: 3, status: 'reading' }), book('d', { upNext: 4, wish: true } as Partial<Book>), book('e')]
    expect(upNextList(books).map((b) => b.id)).toEqual(['b', 'a'])
    expect(isUpNext(books[2])).toBe(false)
  })
  it('adds at the end, or on top; when full she must pick one to go', () => {
    const books = [1, 2, 3, 4, 5].map((n) => book(`q${n}`, { upNext: n }))
    const extra = book('x')
    const add = addToUpNext([...books, extra], extra)
    expect(add.order.at(-1)!.id).toBe('x')
    expect(add.over).toBe(1)
    expect(addToUpNext([...books.slice(0, 2), extra], extra, true).order.map((b) => b.id)).toEqual(['x', 'q1', 'q2'])
    expect(UP_NEXT_MAX).toBe(5)
  })
  it('keeps series order strict: book 3 brings unread book 2 along in front of it', () => {
    const books = [saga(1, { status: 'read', finished: ['2026-01-01'] }), saga(2), saga(3)]
    expect(earlierInSeries(books, books[2]).map((b) => b.id)).toEqual(['s2'])
    expect(addToUpNext(books, books[2]).order.map((b) => b.id)).toEqual(['s2', 's3'])
    expect(nextInSeries(books, books[0])!.id).toBe('s2')
  })
  it('saves each place, takes out the ones that left, and restarts the dust clock of a new one', () => {
    const books = [book('a', { upNext: 1 }), book('b', { upNext: 2 }), book('c')]
    const order = moveInUpNext([books[0], books[1]], 'b', 0)
    expect(order.map((b) => b.id)).toEqual(['b', 'a'])
    const patches = new Map(orderPatches(books, [books[1], books[2]]))
    expect(patches.get('b')).toEqual({ upNext: 1 })
    expect(patches.get('c')!.upNext).toBe(2)
    expect(patches.get('c')!.dust?.off).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(patches.get('a')).toEqual({ upNext: undefined })
  })
})

describe('Up next on a full pile (D-0138)', () => {
  const pile = (n: number) => Array.from({ length: n }, (_, i) => book(`p${i}`))
  const dream = book('dream', { pileFrom: undefined, someday: { since: '2026-12-05' } })
  it('a Someday book on a full pile asks the swap question first; below the cap it just joins', () => {
    const full = [...pile(15), dream]
    expect(upNextNeedsSwap(full, addToUpNext(full, dream))!.id).toBe('dream')
    const room = [...pile(14), dream]
    expect(upNextNeedsSwap(room, addToUpNext(room, dream))).toBeUndefined()
  })
  it('a book already on the pile never asks, full or not', () => {
    const full = pile(16)
    expect(upNextNeedsSwap(full, addToUpNext(full, full[3]))).toBeUndefined()
  })
})
