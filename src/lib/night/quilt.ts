import type { Book } from '../library'
import { localDay } from '../library'
import { allSheep } from '../garden/sheep'
import type { Sheep } from '../garden/sheep'

/**
 * The patchwork quilt (Night page, Hanna, 4 December 2026): the hill holds only THIS MONTH's
 * sheep. On the 1st of a new month last month's sheep leave the hill and become a SQUARE of the
 * year's quilt: one little stitched sheep per sleep-read night of that month. The quilt lies on the
 * grass with her dog on it; a new quilt starts on 1 January. Worked out from her books; nothing is
 * saved, and nothing moves on the 1st: the square is simply there.
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export interface QuiltSquare {
  /** "2026-03" */
  month: string
  /** "Mar" */
  label: string
  /** one per sleep-read night of that month, oldest first */
  sheep: Sheep[]
}

export interface Quilt {
  year: number
  squares: QuiltSquare[]
  /** sheep in all its squares */
  sheep: number
}

const monthKey = (year: number, m: number) => `${year}-${String(m).padStart(2, '0')}`

/** The sheep on the hill on `day`: only that month's (nights up to `day`). */
export const hillSheep = (sheep: readonly Sheep[], day: string): Sheep[] => sheep.filter((s) => s.day.startsWith(day.slice(0, 7)) && s.day <= day)

/** A year's quilt with its first `months` squares (January on). */
export function yearQuilt(sheep: readonly Sheep[], year: number, months: number): Quilt {
  const squares = Array.from({ length: Math.max(0, Math.min(12, months)) }, (_, i) => {
    const month = monthKey(year, i + 1)
    return { month, label: MONTHS[i], sheep: sheep.filter((s) => s.day.startsWith(month)) }
  })
  return { year, squares, sheep: squares.reduce((n, s) => n + s.sheep.length, 0) }
}

/** The year's quilt as it lies on `day`: a square for every month of that year before `day`'s month. */
export const quiltOn = (sheep: readonly Sheep[], day: string): Quilt => yearQuilt(sheep, Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1)

/**
 * Every quilt, newest first, for the album: this year's growing one (up to last month), and a
 * whole year's quilt for each earlier year with sleep-read nights.
 */
export function quiltAlbum(books: readonly Book[], today = localDay()): Quilt[] {
  const sheep = allSheep(books, today)
  const thisYear = Number(today.slice(0, 4))
  const years = [...new Set(sheep.map((s) => Number(s.day.slice(0, 4))))].filter((y) => y < thisYear).sort((a, b) => b - a)
  return [quiltOn(sheep, today), ...years.map((y) => yearQuilt(sheep, y, 12))]
}

/** "2026 · 11 squares · 108 sheep" */
export const quiltLine = (q: Quilt) => `${q.year} · ${q.squares.length} ${q.squares.length === 1 ? 'square' : 'squares'} · ${q.sheep} sheep`

/** The quilt's layout: four squares wide, as many rows as it needs. */
export const QUILT_COLS = 4
export const quiltRows = (n: number) => Math.ceil(n / QUILT_COLS)

/**
 * Where the stitched sheep sit in a square: a 6 × 6 grid filled from the top, leaving out its four
 * top-left cells (2 × 2), where the month's sewn-on motif is (T-0229): 32 places, and a month has at
 * most 31 nights.
 */
export function stitchSpots(n: number, size: number): Array<{ x: number; y: number }> {
  const per = 6
  const pad = size * 0.1
  const step = (size - pad * 2) / per
  const cells: Array<[number, number]> = []
  for (let row = 0; row < per; row++) for (let col = 0; col < per; col++) if (row >= 2 || col >= 2) cells.push([col, row])
  return cells.slice(0, n).map(([col, row]) => ({ x: pad + step * (col + 0.5), y: pad + step * (row + 0.5) }))
}

/** The month (1–12) of a quilt square. */
export const squareMonth = (sq: { month: string }) => Number(sq.month.slice(5, 7))
