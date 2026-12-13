import { describe, expect, it } from 'vitest'
import type { Game } from './game'
import type { DartsPages } from './pages'
import { BOOK_CALLS, bookCallerLine, callerOfTheDay } from './caller'

/** The caller's lines about her books (T-0202, Hanna 12 December 2026). */

const books = [
  { id: 'a', title: 'The Hobbit', status: 'reading' },
  { id: 'b', title: 'Circe', status: 'reading' },
  { id: 'c', title: 'Dune', status: 'reading' },
  { id: 's', title: 'Sleepy Tales', status: 'reading' },
  { id: 'w', title: 'Wish Book', status: 'want' },
]
const byDay: DartsPages = { '2026-12-12': { pages: 52, books: { a: 12, b: 40 } } }
const days = Array.from({ length: 40 }, (_, i) => `2027-01-${String((i % 28) + 1).padStart(2, '0')}`).concat(Array.from({ length: 28 }, (_, i) => `2027-02-${String(i + 1).padStart(2, '0')}`))

describe('bookCallerLine', () => {
  it('has about a dozen cheerful lines', () => {
    const n = BOOK_CALLS.today.length + BOOK_CALLS.many.length + BOOK_CALLS.current.length
    expect(n).toBeGreaterThanOrEqual(10)
    expect(n).toBeLessThanOrEqual(14)
  })

  it('names a real book: the one she read most today, with its pages', () => {
    for (const day of ['2026-12-12']) {
      const line = bookCallerLine({ [day]: byDay['2026-12-12'] }, books, 'Queen', day)!
      expect(line).not.toMatch(/<\w+>/)
      expect(line.includes('Circe') || /books on the go/.test(line)).toBe(true)
    }
    // across many days every line names one of her books (or counts them), never a wish or a sleep read
    const seen = new Set<string>()
    for (const day of days) {
      const line = bookCallerLine({ [day]: { pages: 40, books: { b: 40 } } }, books, 'Queen', day, new Set(['s']))!
      seen.add(line)
      expect(line).not.toMatch(/<\w+>|Wish Book|Sleepy Tales/)
      expect(/The Hobbit|Circe|Dune|Three books on the go/.test(line)).toBe(true)
      if (line.includes('pages')) expect(line).toMatch(/40 pages.*Circe|Circe.*40 pages/)
    }
    expect(seen.size).toBeGreaterThan(4)
  })

  it('the same all day, and null when she reads nothing now', () => {
    expect(bookCallerLine(byDay, books, 'Q', '2026-12-12')).toBe(bookCallerLine(byDay, books, 'Q', '2026-12-12'))
    expect(bookCallerLine({}, [{ id: 'x', title: 'Done', status: 'read' }], 'Q', '2026-12-12')).toBeNull()
  })

  it('without pages today it names a current book', () => {
    const line = bookCallerLine({}, [{ id: 'a', title: 'The Hobbit', status: 'reading' }], 'Q', '2026-12-12')!
    expect(line).toContain('The Hobbit')
    expect(line).not.toMatch(/\d+ pages/)
  })
})

describe('callerOfTheDay', () => {
  const game = (o: { herLeft?: number; events?: Array<{ day: string; kind: string; leg?: number }> }) =>
    ({ current: { start: '2026-12-01', herLeft: o.herLeft ?? 200, wormLeft: 200, leg: 1, rematch: false }, events: o.events ?? [] }) as unknown as Game

  it('today\'s darts news first, then her books, then older news', () => {
    expect(callerOfTheDay(game({ events: [{ day: '2026-12-12', kind: '180' }] }), byDay, books, 'Q', 'W', '2026-12-12')).toBe('One hundred and eighty-y-y!')
    expect(callerOfTheDay(game({ events: [{ day: '2026-12-11', kind: '180' }] }), byDay, books, 'Q', 'W', '2026-12-12')).toMatch(/Circe|books on the go/)
    expect(callerOfTheDay(game({ events: [{ day: '2026-12-11', kind: '180' }] }), {}, [], 'Q', 'W', '2026-12-12')).toBe('One hundred and eighty-y-y!')
  })

  it('on a finish it still asks for a finished book', () => {
    expect(callerOfTheDay(game({ herLeft: -4 }), byDay, books, 'Q', 'W', '2026-12-12')).toBe('Q, you require a finished book or a quarter mark.')
  })
})
