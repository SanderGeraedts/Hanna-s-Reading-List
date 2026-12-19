import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { addDays } from '../creatures/days'
import type { Sheep } from '../garden/sheep'
import { hillSheep, quiltAlbum, quiltLine, quiltOn, quiltRows, squareMonth, stitchSpots } from './quilt'

const sheep = (days: string[]): Sheep[] => days.map((day) => ({ day, kind: 'white' }))
const nights = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

describe('the patchwork quilt (Night page, 4 Dec 2026)', () => {
  const flock = sheep([...nights('2026-01-05', 3), ...nights('2026-03-01', 31), ...nights('2026-11-28', 6)])

  it('keeps only this month’s sheep on the hill', () => {
    expect(hillSheep(flock, '2026-12-03').map((s) => s.day)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03'])
    expect(hillSheep(flock, '2026-12-01')).toHaveLength(1)
  })

  it('makes a square of every earlier month this year, one stitched sheep per night', () => {
    const q = quiltOn(flock, '2026-12-03')
    expect(q.squares.map((s) => s.label)).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'])
    expect(q.squares[0].sheep).toHaveLength(3)
    expect(q.squares[1].sheep).toHaveLength(0)
    expect(q.squares[2].sheep).toHaveLength(31)
    expect(q.squares[10].sheep).toHaveLength(3)
    expect(q.sheep).toBe(37)
    expect(quiltLine(q)).toBe('2026 · 11 squares · 37 sheep')
  })

  it('is new and empty in January, and on the 1st last month is simply a square', () => {
    expect(quiltOn(flock, '2026-01-20').squares).toEqual([])
    expect(quiltOn(flock, '2026-02-01').squares.map((s) => s.sheep.length)).toEqual([3])
    expect(hillSheep(flock, '2026-02-01')).toEqual([])
  })

  it('keeps every year’s quilt in the album, this year’s first', () => {
    const book: Book = { id: 's', title: 'Sleep', authors: [], color: '#335', status: 'reading', addedAt: 0, sleepRead: true, readingLog: Object.fromEntries([...nights('2025-06-01', 3), ...nights('2026-02-01', 2)].map((d) => [d, 0.1])) }
    const album = quiltAlbum([book], '2026-04-10')
    expect(album.map((q) => [q.year, q.squares.length, q.sheep])).toEqual([
      [2026, 3, 2],
      [2025, 12, 3],
    ])
  })

  it('lays out four squares wide and up to 32 stitched sheep inside a square, clear of the motif corner', () => {
    expect(quiltRows(11)).toBe(3)
    expect(quiltRows(0)).toBe(0)
    const spots = stitchSpots(31, 60)
    expect(spots).toHaveLength(31)
    for (const p of spots) {
      expect(p.x).toBeGreaterThan(0)
      expect(p.x).toBeLessThan(60)
      expect(p.y).toBeLessThan(60)
      // the sewn-on month motif sits in the top-left box (0.08–0.38 of the square): no sheep on it
      expect(p.x > 0.38 * 60 || p.y > 0.38 * 60).toBe(true)
    }
    expect(stitchSpots(40, 60)).toHaveLength(32)
    expect(squareMonth({ month: '2026-10' })).toBe(10)
  })
})
