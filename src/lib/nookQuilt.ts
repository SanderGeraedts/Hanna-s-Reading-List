import type { Book } from './library'
import { yearLevels } from './calendarPage'
import { amountText } from './readingLog'

/**
 * 🛏️ The reading quilt on the nook's daybed (Hanna, grilled 24 December 2026, T-0262): one felt
 * square per day of the year, a row per month and a column per date. A reading day (books, sleep
 * reads, audiobooks, kept days) is coloured paler → richer by how much she read (the Calendar's
 * year levels, 1–4); a day she finished a book gets a tiny stitched star (and at least the palest
 * colour); a day without reading is plain fabric. Worked out from her books, never saved.
 */

export const QUILT_COLS = 31
export const QUILT_ROWS = 12

export interface QuiltDay {
  day: string
  /** 0 plain fabric, 1–4 paler → richer */
  level: number
  star: boolean
}

export interface Quilt {
  year: number
  /** every day of the year, in order */
  days: QuiltDay[]
  /** days with reading */
  read: number
  /** days she finished a book */
  stars: number
}

const pad = (n: number) => String(n).padStart(2, '0')
export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate()

/** Every day of the year (yyyy-mm-dd), in order. */
export function yearDays(year: number): string[] {
  const out: string[] = []
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= daysInMonth(year, m); d++) out.push(`${year}-${pad(m)}-${pad(d)}`)
  return out
}

/** The days in `year` she finished a book on. */
export function finishDays(books: readonly Book[], year: number): Set<string> {
  const out = new Set<string>()
  for (const b of books) for (const d of b.finished ?? []) if (d.startsWith(`${year}-`)) out.add(d)
  return out
}

export function quiltOf(books: Book[], year: number, kept?: ReadonlySet<string>): Quilt {
  const levels = yearLevels(books, year, kept)
  const fin = finishDays(books, year)
  let read = 0
  let stars = 0
  const days = yearDays(year).map((day) => {
    const star = fin.has(day)
    const level = Math.max(levels.get(day) ?? 0, star ? 1 : 0)
    if (level > 0) read++
    if (star) stars++
    return { day, level, star }
  })
  return { year, days, read, stars }
}

/** Where a day sits: its column (date − 1) and row (month − 1). */
export const cellOf = (day: string) => ({ col: Number(day.slice(8, 10)) - 1, row: Number(day.slice(5, 7)) - 1 })

/** The day at a column and row, or null when there is none (30 February, outside the quilt). */
export function dayAt(year: number, col: number, row: number): string | null {
  if (!Number.isInteger(col) || !Number.isInteger(row) || row < 0 || row >= QUILT_ROWS || col < 0) return null
  return col < daysInMonth(year, row + 1) ? `${year}-${pad(row + 1)}-${pad(col + 1)}` : null
}

/** A square's path: a rect as one subpath. */
const square = (x: number, y: number, s: number) => `M${x} ${y}h${s}v${s}h${-s}Z`

/** A five-point star centred in a square, as one subpath. */
function star(cx: number, cy: number, r: number): string {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 ? r * 0.45 : r
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`)
  }
  return `M${pts.join('L')}Z`
}

/**
 * The quilt as six paths (plain, the four levels, the stars), so hundreds of squares are drawn as a
 * handful of elements under one felt filter. `step` is a square plus its seam.
 */
export function quiltPaths(
  q: Quilt,
  step: number,
  gap = 1,
  covers?: ReadonlyMap<string, string>,
): { levels: string[]; stars: string; covers: [fill: string, d: string][] } {
  const s = step - gap
  const levels = ['', '', '', '', '']
  const byFill = new Map<string, string>()
  let stars = ''
  for (const d of q.days) {
    const { col, row } = cellOf(d.day)
    const x = col * step
    const y = row * step
    const fill = d.level > 0 ? covers?.get(d.day) : undefined
    if (fill) byFill.set(fill, (byFill.get(fill) ?? '') + square(x, y, s))
    else levels[d.level] += square(x, y, s)
    if (d.star) stars += star(x + s / 2, y + s / 2, s * 0.36)
  }
  return { levels, stars, covers: [...byFill] }
}

/** The quilt's two looks (Hanna, 25 December 2026, T-0264): how much she read, or cover colours. */
export type QuiltLook = 'amount' | 'covers'
export const QUILT_LOOK_KEY = 'hrl-quilt-look'

/** The look this device last chose; 'amount' when none (or storage is out of reach). */
export function readQuiltLook(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): QuiltLook {
  try {
    return storage?.getItem(QUILT_LOOK_KEY) === 'covers' ? 'covers' : 'amount'
  } catch {
    return 'amount'
  }
}

export function writeQuiltLook(look: QuiltLook, storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem(QUILT_LOOK_KEY, look)
  } catch {
    // private mode or full storage: the look just isn't remembered
  }
}

const FABRIC = [0xef, 0xe3, 0xd0]
const HEX = /^#([0-9a-f]{6})$/i

/** A cover colour softened to felt: a third of the way to the quilt's plain fabric. */
export function feltOf(color: string): string {
  const m = HEX.exec(color.trim())
  if (!m) return color
  const n = parseInt(m[1], 16)
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  return '#' + rgb.map((v, i) => Math.round(v + (FABRIC[i] - v) * 0.3).toString(16).padStart(2, '0')).join('')
}

/**
 * The 'Cover colours' look (T-0264): each reading day in `year` → the felt-softened cover colour of
 * the book with the most read that day (pages, or minutes for an audiobook; a sleep read counts like
 * any book). A day she only finished a book takes that book's colour. Days without a book (a kept
 * day, the nearest the quilt has to a podcast-only day) are left out, so they keep the 'how much'
 * colour; so are books without a usable colour.
 */
export function coverColours(books: readonly Book[], year: number): Map<string, string> {
  const best = new Map<string, { amount: number; color: string }>()
  const offer = (day: string, amount: number, color: string) => {
    const now = best.get(day)
    if (!now || amount > now.amount) best.set(day, { amount, color })
  }
  for (const b of books) {
    if (!HEX.test(b.color ?? '')) continue
    const size = b.pages || b.minutes || 0
    for (const [day, part] of Object.entries(b.readingLog ?? {})) {
      if (day.startsWith(`${year}-`) && part > 0) offer(day, size ? part * size : 5, b.color)
    }
    for (const day of b.finished ?? []) if (day.startsWith(`${year}-`)) offer(day, 0, b.color)
  }
  return new Map([...best].map(([day, { color }]) => [day, feltOf(color)]))
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "Wednesday 12 May" */
export function dayLabel(day: string): string {
  const d = new Date(`${day}T12:00:00Z`)
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}

/** What she read on a day, one line per book: "Circe · 32 pages", "Circe · finished ⭐". */
export function dayDetails(books: readonly Book[], day: string, kept?: ReadonlySet<string>): string[] {
  const lines: string[] = []
  for (const b of books) {
    const amount = b.readingLog?.[day] ?? 0
    const done = (b.finished ?? []).includes(day)
    if (!(amount > 0) && !done) continue
    const parts = [amount > 0 ? amountText(b, amount) : '', done ? 'finished ⭐' : ''].filter(Boolean)
    lines.push(`${b.title} · ${parts.join(', ')}`)
  }
  if (!lines.length && kept?.has(day)) lines.push('You read')
  return lines
}

/** "2027 quilt: 42 reading days, 7 stars" */
export function quiltSummary(q: Quilt): string {
  return `${q.year} quilt: ${q.read} ${q.read === 1 ? 'reading day' : 'reading days'}, ${q.stars} ${q.stars === 1 ? 'star' : 'stars'}`
}
