import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { pileLength, readPileOrder, sortPile, waitingSince, writePileOrder } = await import('./pileOrder')

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#888888',
  status: 'want',
  addedAt: Date.UTC(2026, 11, 5, 12),
  ...extra,
})
const ids = (books: Book[]) => books.map((b) => b.id)

describe('sorting the pile', () => {
  it('counts a listen-only book by its minutes as pages, and knows when the length is unknown', () => {
    expect(pileLength(book('p', { pages: 320 }))).toBe(320)
    expect(pileLength(book('l', { minutes: 175 }))).toBe(100)
    expect(pileLength(book('n'))).toBeUndefined()
  })

  it('stands shortest or longest first, unknown lengths last, ties in shelf order', () => {
    // c is a 3.5 h listen: 120 pages, as long as b
    const pile = [book('a', { pages: 400 }), book('x'), book('b', { pages: 120 }), book('c', { minutes: 210 }), book('d', { pages: 90 })]
    expect(ids(sortPile(pile, 'shortest'))).toEqual(['d', 'b', 'c', 'a', 'x'])
    expect(ids(sortPile(pile, 'longest'))).toEqual(['a', 'b', 'c', 'd', 'x'])
  })

  it('puts the book waiting longest first: the day it joined the pile, else the day it was added', () => {
    const old = book('old', { addedAt: Date.UTC(2025, 3, 1, 12) })
    const joined = book('joined', { addedAt: Date.UTC(2024, 0, 1, 12), pileFrom: '2026-12-10', someday: undefined })
    const fresh = book('fresh', { addedAt: Date.UTC(2026, 11, 3, 12) })
    expect(waitingSince(old)).toBe('2025-04-01')
    expect(waitingSince(joined)).toBe('2026-12-10')
    expect(ids(sortPile([joined, fresh, old], 'waiting'))).toEqual(['old', 'fresh', 'joined'])
  })

  it('puts the next book of a series first, then standalones, then books later in a series', () => {
    const one = book('s1', { title: 'Dawn', series: 'Saga', seriesIndex: 1, status: 'read', finished: ['2026-01-01'] })
    const two = book('s2', { title: 'Noon', series: 'Saga', seriesIndex: 2 })
    const three = book('s3', { title: 'Dusk', series: 'Saga', seriesIndex: 3 })
    const lone = book('lone', { title: 'Alone' })
    const otherFirst = book('o1', { title: 'Start', series: 'Other', seriesIndex: 1 })
    const pile = [three, lone, two, otherFirst]
    expect(ids(sortPile(pile, 'series', [one, ...pile]))).toEqual(['o1', 's2', 'lone', 's3'])
  })

  it('remembers the order on this device, the shelf order by default', () => {
    localStorage.clear()
    expect(readPileOrder()).toBeNull()
    writePileOrder('waiting')
    expect(readPileOrder()).toBe('waiting')
    writePileOrder(null)
    expect(readPileOrder()).toBeNull()
    localStorage.setItem('hannas-reading-list:pile-order', 'nonsense')
    expect(readPileOrder()).toBeNull()
  })

  it('with storage blocked the pick still holds for the visit (bug hunt, 5 December 2026)', () => {
    localStorage.clear()
    const blocked = () => {
      throw new Error('blocked')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
    try {
      writePileOrder('longest')
      expect(readPileOrder()).toBe('longest')
    } finally {
      vi.unstubAllGlobals()
    }
    // storage back: what is saved there counts again
    writePileOrder('series')
    expect(readPileOrder()).toBe('series')
    writePileOrder(null)
    expect(readPileOrder()).toBeNull()
  })
})
