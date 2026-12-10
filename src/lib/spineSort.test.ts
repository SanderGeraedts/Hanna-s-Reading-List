import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { SHELF_SIZE, canMove, colourLevel, coloursFor, inOrder, isSeriesLevel, move, paletteOf, readSeries, seriesLevel, solved, swap } from './spineSort'
import type { Shelves } from './spineSort'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#888888', status: 'read', addedAt: 0, ...extra })

/** A breadth-first search: can these shelves be solved with legal moves? */
function solvable(start: Shelves): boolean {
  const key = (s: Shelves) => s.map((x) => x.join(',')).join('|')
  const seen = new Set([key(start)])
  const queue = [start]
  while (queue.length) {
    const s = queue.shift()!
    if (solved(s)) return true
    for (let a = 0; a < s.length; a++)
      for (let b = 0; b < s.length; b++)
        if (canMove(s, a, b)) {
          const n = move(s, a, b)
          const k = key(n)
          if (!seen.has(k)) {
            seen.add(k)
            queue.push(n)
          }
          if (seen.size > 200_000) return true
        }
  }
  return false
}

describe('spine sort (T-0184)', () => {
  it('picks cover colours that are easy to tell apart, topped up with soft ones', () => {
    const p = paletteOf([book('a', { color: '#cc3333' }), book('b', { color: '#cc3535' }), book('c', { color: '#000000' }), book('d', { color: '#3355cc' })], 4)
    expect(p).toHaveLength(4)
    expect(p.slice(0, 2)).toEqual(['#cc3333', '#3355cc'])
  })

  it('moves only onto an empty shelf or the same colour, with room', () => {
    const s: Shelves = [['r', 'b'], ['b'], ['r', 'r', 'r', 'r'], []]
    expect(canMove(s, 0, 1)).toBe(true)
    expect(canMove(s, 0, 2)).toBe(false)
    expect(canMove(s, 0, 3)).toBe(true)
    expect(canMove(s, 3, 0)).toBe(false)
    expect(solved([['r', 'r', 'r', 'r'], []])).toBe(true)
  })

  it('makes mixed-up colour levels that can always be solved, gently harder', () => {
    expect([1, 4, 5, 9, 40].map(coloursFor)).toEqual([3, 3, 4, 5, 7])
    const palette = paletteOf([], 7)
    for (const level of [1, 2, 3, 6, 7, 11]) {
      const s = colourLevel(level, palette)
      expect(solved(s), `level ${level} starts mixed`).toBe(false)
      expect(s.flat()).toHaveLength(coloursFor(level) * SHELF_SIZE)
      expect(solvable(s), `level ${level} is solvable`).toBe(true)
    }
    // the same level twice is the same puzzle
    expect(colourLevel(3, palette)).toEqual(colourLevel(3, palette))
  })

  it('puts a series she read in a jumble every 5th level', () => {
    expect([5, 10, 4].map(isSeriesLevel)).toEqual([true, true, false])
    const books = [3, 1, 2, 4].map((n) => book(`s${n}`, { series: 'Moon', seriesIndex: n }))
    books.push(book('x', { series: 'Short', seriesIndex: 1 }))
    const series = readSeries(books)
    expect(series.map((s) => s.name)).toEqual(['Moon'])
    const p = seriesLevel(5, series)!
    expect(p.books.map((b) => b.n)).toEqual([1, 2, 3, 4])
    expect(inOrder(p.start)).toBe(false)
    expect(inOrder(swap([1, 0, 2], 0, 1))).toBe(true)
    expect(seriesLevel(5, [])).toBeNull()
  })
})
