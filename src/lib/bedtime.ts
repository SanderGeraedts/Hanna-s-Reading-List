import type { Book } from './library'
import { localDay } from './library'
import { isNight } from './roomExtras'
import { sleepReadIds } from './sleepSeries'

/**
 * Bedtime (T-0226, Hanna 14 and 17 December 2026): her sleep reads, night by night. Every evening
 * the 3D room gets ready for bed (the reading lamp on, her dog asleep in her basket, a cup of
 * tea), and on an evening with a sleep read the book lies on a pillow. Each sleep-read night adds a
 * softly glowing paper night piece to that season's page of the Pop-up book, and Stats shows a
 * moon per month that fills with the nights she read to sleep. Everything is worked out from her
 * books and the room's clock; nothing is saved.
 */

const DAY = /^\d{4}-\d{2}-\d{2}$/

/**
 * Every night with a sleep read, each with the sleep reads of that night (most read first): a day
 * with a sleep read in the reading log, or a sleep read finished that day (like `sleepNightDays`).
 */
export function sleepNights(books: readonly Book[]): Map<string, Book[]> {
  const shelf = books.filter((b) => !b.wish)
  const sleep = sleepReadIds(shelf)
  const byDay = new Map<string, Array<{ b: Book; amount: number }>>()
  const add = (day: string, b: Book, amount: number) => {
    if (!DAY.test(day)) return
    const list = byDay.get(day) ?? []
    const had = list.find((x) => x.b.id === b.id)
    if (had) had.amount = Math.max(had.amount, amount)
    else list.push({ b, amount })
    byDay.set(day, list)
  }
  for (const b of shelf) {
    if (!sleep.has(b.id)) continue
    for (const [day, share] of Object.entries(b.readingLog ?? {})) if (share > 0) add(day, b, share)
    for (const day of b.finished ?? []) add(day, b, 0)
  }
  const out = new Map<string, Book[]>()
  for (const day of [...byDay.keys()].sort())
    out.set(
      day,
      byDay
        .get(day)!
        .sort((x, y) => y.amount - x.amount || x.b.title.localeCompare(y.b.title))
        .map((x) => x.b),
    )
  return out
}

// ---- the room at bedtime -----------------------------------------------------------------------

export interface BedtimeLook {
  /** the room's bedtime look shows: every evening, by the room's own evening rule (19:00–07:00) */
  on: boolean
  /** the sleep read on the pillow: the one she read to sleep with this evening, or none */
  pillow: Book | null
}

/**
 * The evening a moment belongs to: before 07:00 it is still last night's evening, so a sleep read
 * logged yesterday stays on the pillow until morning.
 */
export function eveningDay(now: Date): string {
  if (now.getHours() >= 7) return localDay(now)
  const d = new Date(now)
  d.setDate(d.getDate() - 1)
  return localDay(d)
}

/**
 * The room's bedtime look at `now` (Day & night on: `dayNight`). `lendRead`, the dev server's
 * `?preview=bedtime-read` only, puts her latest sleep read on the pillow when she hasn't read one
 * tonight, so the pillow can be seen on any evening.
 */
export function bedtimeLook(books: readonly Book[], now: Date, dayNight = true, lendRead = false): BedtimeLook {
  const on = dayNight && isNight(now)
  if (!on) return { on: false, pillow: null }
  const nights = sleepNights(books)
  const tonight = nights.get(eveningDay(now))?.[0] ?? null
  if (tonight || !lendRead) return { on, pillow: tonight }
  const last = [...nights.values()].at(-1)?.[0] ?? null
  return { on, pillow: last }
}

/** On the dev server only: `?preview=bedtime-read` is on in this browser. */
export const bedtimePreviewRead = () =>
  !!import.meta.env.DEV && typeof window !== 'undefined' && (window as unknown as Record<string, unknown>).__hrlDevPreview === 'bedtime-read'

// ---- the moons on Stats ------------------------------------------------------------------------

export const MONTH_LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'] as const
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const

export interface MoonMonth {
  /** 0 (January) to 11 */
  month: number
  /** nights she read to sleep that month */
  nights: number
  /** how full its moon is: the nights out of the month's days, 0 to 1 */
  fill: number
  /** a month still to come */
  future: boolean
}

const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate()

/** The 12 months of `year`, each with the nights she read to sleep; the months after today are still to come. */
export function sleepMoons(books: readonly Book[], year: number, today = localDay()): MoonMonth[] {
  const counts = Array.from({ length: 12 }, () => 0)
  for (const day of sleepNights(books).keys()) {
    if (day > today || Number(day.slice(0, 4)) !== year) continue
    counts[Number(day.slice(5, 7)) - 1]++
  }
  return counts.map((nights, month) => {
    const first = `${year}-${String(month + 1).padStart(2, '0')}-01`
    return { month, nights, fill: Math.min(1, nights / daysIn(year, month)), future: first > today }
  })
}

/** "March: 12 nights read to sleep", "June: no sleep reads", "October: still to come". */
export function moonText(m: MoonMonth): string {
  const name = MONTH_NAMES[m.month]
  if (m.future) return `${name}: still to come`
  if (m.nights === 0) return `${name}: no sleep reads`
  return `${name}: ${m.nights} ${m.nights === 1 ? 'night' : 'nights'} read to sleep`
}

/**
 * The lit part of a moon of radius r centred on (0, 0) as an SVG path, `fill` (0 to 1) of it lit
 * from the right like a waxing moon: a thin crescent, a half moon at 0.5, full at 1. Empty below
 * a sliver.
 */
export function moonPath(fill: number, r: number): string {
  const f = Math.max(0, Math.min(1, fill))
  if (f < 0.02) return ''
  if (f > 0.98) return `M0 ${-r} A${r} ${r} 0 1 1 0 ${r} A${r} ${r} 0 1 1 0 ${-r} Z`
  // the terminator is half an ellipse: bulging right (a crescent) below half, left above it
  const rx = Math.abs(1 - 2 * f) * r
  const sweep = f < 0.5 ? 0 : 1
  const n = (v: number) => Math.round(v * 100) / 100
  return `M0 ${-r} A${r} ${r} 0 0 1 0 ${r} A${n(rx)} ${r} 0 0 ${sweep} 0 ${-r} Z`
}

// ---- the Pop-up book's night pieces -------------------------------------------------------------

/** What a sleep-read night adds to a season's pop-up page, in turn. */
export type NightKind = 'window' | 'lantern' | 'moon' | 'stars'
export const NIGHT_KINDS: readonly NightKind[] = ['window', 'lantern', 'moon', 'stars']
export const NIGHT_WORD: Record<NightKind, string> = { window: 'A lit window', lantern: 'A lantern', moon: 'A little moon', stars: 'Little stars' }

/** Night pieces on a page at most (half on each side of the spread). */
export const MAX_NIGHTS = 24

export interface NightPiece {
  day: string
  kind: NightKind
  /** the sleep read of that night */
  book: Book
}

/** The night pieces for the nights from `from` to `to` (inclusive), oldest first, at most MAX_NIGHTS. */
export function nightPieces(nights: ReadonlyMap<string, Book[]>, from: string, to: string): NightPiece[] {
  const out: NightPiece[] = []
  for (const [day, list] of nights) {
    if (day < from || day > to || !list[0]) continue
    out.push({ day, kind: NIGHT_KINDS[out.length % NIGHT_KINDS.length], book: list[0] })
    if (out.length >= MAX_NIGHTS) break
  }
  return out
}
