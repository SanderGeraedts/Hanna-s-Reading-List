import { describe, expect, it, vi } from 'vitest'
import type { Book } from '../library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const {
  EMPTY_PILE,
  PILE_SCALE,
  READING_MAX,
  READING_MIN,
  canWater,
  emptyPots,
  greenhouse,
  plantOutQueue,
  plantedOutLine,
  potIds,
  readPots,
  readWatered,
  seedlingScale,
  wateredToday,
} = await import('./greenhouse')
const { kindOf } = await import('./plants')
const { PILE_CAP } = await import('../someday')

/** The greenhouse (T-0188): which books are pots and packets, how they grow, watering and planting out. */

const at = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12).getTime()

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Title ${id}`,
  authors: ['Someone'],
  color: '#888888',
  status: 'want',
  // added after the Someday shelf began: on the pile unless it says otherwise
  addedAt: at('2026-12-05'),
  pages: 300,
  ...extra,
})

describe('which books are pots and which are seed packets', () => {
  it('puts every pile book in a pot and every Someday book in a seed packet', () => {
    const books = [
      book('pile'),
      book('someday', { someday: { since: '2026-12-06' } }),
      book('old', { addedAt: at('2026-06-01') }), // before Someday began: on Someday by rule
      book('read', { status: 'read' }),
      book('wish', { wish: true }),
    ]
    const view = greenhouse(books)
    expect(view.pile.map((s) => s.book.id)).toEqual(['pile'])
    expect(view.packets.map((b) => b.id).sort()).toEqual(['old', 'someday'])
    expect(view.reading).toEqual([])
  })

  it('makes the book she is reading the biggest seedling, never a pile pot', () => {
    const view = greenhouse([book('now', { status: 'reading', progress: 0.1 }), book('pile')])
    expect(view.reading.map((s) => s.book.id)).toEqual(['now'])
    expect(view.pile.map((s) => s.book.id)).toEqual(['pile'])
    expect(view.reading[0].scale).toBeGreaterThan(view.pile[0].scale)
  })

  it('puts Up next first on the pile shelf, in its order', () => {
    const view = greenhouse([book('a'), book('b', { upNext: 2 }), book('c', { upNext: 1 })])
    expect(view.pile.map((s) => s.book.id)).toEqual(['c', 'b', 'a'])
  })

  it('has as many pots as the pile has places: the rest stand empty', () => {
    expect(emptyPots(0)).toBe(PILE_CAP)
    expect(emptyPots(4)).toBe(PILE_CAP - 4)
    expect(emptyPots(PILE_CAP + 2)).toBe(0)
    expect(greenhouse([book('a'), book('b')]).empty).toBe(PILE_CAP - 2)
  })

  it('an empty pile is all empty pots, with its own line', () => {
    const view = greenhouse([book('r', { status: 'read' })])
    expect(view.pile).toEqual([])
    expect(view.empty).toBe(PILE_CAP)
    expect(EMPTY_PILE).toBe('Your pile is empty')
  })

  it('keeps the pots of every book in the note, reading and pile', () => {
    expect(potIds(greenhouse([book('now', { status: 'reading' }), book('p')]))).toEqual(['now', 'p'])
  })
})

describe('a seedling is a young version of the plant it becomes', () => {
  it('has the same kind as the plant the book will be, by genre and length', () => {
    const fantasy = book('f', { genres: ['Fantasy'], pages: 600 })
    const romance = book('r', { genres: ['Romance'], pages: 120, status: 'reading' })
    const view = greenhouse([fantasy, romance])
    expect(view.pile[0].kind).toBe(kindOf(fantasy))
    expect(view.pile[0].kind.id).toBe('oak')
    expect(view.reading[0].kind).toBe(kindOf(romance))
    expect(view.reading[0].kind.id).toBe('wild-rose')
  })
})

describe('the book she is reading grows with its progress', () => {
  it('grows from READING_MIN at the start to READING_MAX at the end', () => {
    expect(seedlingScale(book('a', { progress: 0 }), true)).toBe(READING_MIN)
    expect(seedlingScale(book('a', { progress: 1 }), true)).toBe(READING_MAX)
    const half = seedlingScale(book('a', { progress: 0.5 }), true)
    expect(half).toBeGreaterThan(READING_MIN)
    expect(half).toBeLessThan(READING_MAX)
  })

  it('never shrinks below the start or grows past the end, and no progress is the start', () => {
    expect(seedlingScale(book('a', { progress: -3 }), true)).toBe(READING_MIN)
    expect(seedlingScale(book('a', { progress: 7 }), true)).toBe(READING_MAX)
    expect(seedlingScale(book('a'), true)).toBe(READING_MIN)
    expect(seedlingScale(book('a', { progress: Number.NaN }), true)).toBe(READING_MIN)
  })

  it('is always bigger than a pile sprout, which does not grow', () => {
    expect(seedlingScale(book('a', { progress: 0.9 }), false)).toBe(PILE_SCALE)
    expect(READING_MIN).toBeGreaterThan(PILE_SCALE)
  })

  it('puts the furthest-along book first when she reads two at once', () => {
    const view = greenhouse([book('a', { status: 'reading', progress: 0.2 }), book('b', { status: 'reading', progress: 0.7 })])
    expect(view.reading.map((s) => s.book.id)).toEqual(['b', 'a'])
  })
})

describe('watering, once a day on this device', () => {
  it('can water when never watered, or last watered on another day', () => {
    expect(canWater(null, '2026-12-10')).toBe(true)
    expect(canWater('2026-12-09', '2026-12-10')).toBe(true)
  })

  it('cannot water twice on one day', () => {
    expect(canWater('2026-12-10', '2026-12-10')).toBe(false)
    expect(wateredToday('2026-12-10', '2026-12-10')).toBe(true)
  })

  it('reads back only a real day', () => {
    expect(readWatered('2026-12-10')).toBe('2026-12-10')
    expect(readWatered('yesterday')).toBeNull()
    expect(readWatered(42)).toBeNull()
    expect(readWatered(null)).toBeNull()
  })
})

describe('planting out after a finish', () => {
  const planted = new Set(['done', 'old'])

  it('plants out a book that stood in a pot last time and has a plant now', () => {
    expect(plantOutQueue(['done', 'still'], new Set(['still']), planted)).toEqual(['done'])
  })

  it('plants out nothing on a first visit, with no note', () => {
    expect(plantOutQueue(null, new Set(), planted)).toEqual([])
  })

  it('plants out nothing for a book still in a pot (a re-read of a book with a plant)', () => {
    expect(plantOutQueue(['old'], new Set(['old']), planted)).toEqual([])
  })

  it('lets a pot go quietly when the book has no plant (put aside, moved to Someday)', () => {
    expect(plantOutQueue(['aside', 'someday'], new Set(), planted)).toEqual([])
  })

  it('keeps the order of the note, each book once', () => {
    expect(plantOutQueue(['old', 'done', 'old'], new Set(), planted)).toEqual(['old', 'done'])
  })

  it('reads back only a list of ids', () => {
    expect(readPots(['a', 3, 'b'])).toEqual(['a', 'b'])
    expect(readPots({ a: 1 })).toBeNull()
    expect(readPots(null)).toBeNull()
  })

  it('says which books were planted out', () => {
    expect(plantedOutLine([])).toBe('')
    expect(plantedOutLine(['Dune'])).toBe('Planted out: Dune')
    expect(plantedOutLine(['Dune', 'Emma'])).toBe('Planted out: Dune and Emma')
    expect(plantedOutLine(['Dune', 'Emma', 'Circe'])).toBe('Planted out: Dune, Emma and Circe')
  })
})
