import type { Book } from './library'
import { formatsOf, localDay, timesRead } from './library'
import { addDays } from './creatures/days'
import { readNextChoices } from './readNext'
import { detectSeries } from './series'
import { sleepReadIds } from './sleepSeries'
import { shelfBooks } from './wishlist'
import type { Holiday } from './holidayStore'
import { HOLIDAY_GOAL_MAX, HOLIDAY_MAX_DAYS, MAX_PACKED, MAX_WON } from './holidayStore'

/**
 * Holiday mode (Hanna, 29 November 2026; handover "Holiday mode"). She sets the holiday's dates
 * in 🎨; it switches itself on on the first day and off after the last, and she can end it
 * early. While it is on: her dog wears sunglasses, a suitcase stands in the room, the wording is
 * gentler, and her holiday reads show. A goal is suggested from her pace (she can change it);
 * reaching it earns the beach badge. Nothing pauses: The Bookworm, the 20:00 reminder,
 * tournaments and orders all carry on.
 */

export type HolidayPhase = 'none' | 'upcoming' | 'on' | 'over'

const isDay = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / 86_400_000

/** Where the holiday is today. */
export function holidayPhase(h: Holiday | undefined, today = localDay()): HolidayPhase {
  if (!h?.f || !h.t) return 'none'
  if (today < h.f) return 'upcoming'
  if (today > h.t || (h.e && today >= h.e)) return 'over'
  return 'on'
}

export const holidayOn = (h: Holiday | undefined, today = localDay()) => holidayPhase(h, today) === 'on'

/** The holiday's last day: the day before she ended it, or its own last day. */
export function lastHolidayDay(h: Holiday): string {
  if (h.e && h.f && h.e > h.f) return addDays(h.e, -1)
  if (h.e) return h.e
  return h.t ?? ''
}

/** How many days the holiday is, first and last day included. */
export const holidayLength = (f: string, t: string) => Math.round(dayNumber(t) - dayNumber(f)) + 1

/** The holiday from these dates (her goal, packed books and badges kept), or null when they don't make one. */
export function setHolidayDates(h: Holiday | undefined, f: string, t: string): Holiday | null {
  if (!isDay(f) || !isDay(t) || t < f || holidayLength(f, t) > HOLIDAY_MAX_DAYS) return null
  const same = h?.f === f
  return { ...(h?.w && { w: h.w }), f, t, ...(same && h?.g && { g: h.g }), ...(h?.p && { p: h.p }) }
}

/** The holiday ended today: it switches off now. Nothing is lost. */
export function endHoliday(h: Holiday, today = localDay()): Holiday {
  if (holidayPhase(h, today) !== 'on') return h
  return { ...h, e: today }
}

/** The holiday taken away altogether (her beach badges stay). */
export const clearHoliday = (h: Holiday | undefined): Holiday | undefined => (h?.w?.length ? { w: h.w } : undefined)

/** First finishes of books that aren't sleep reads, as `yyyy-mm-dd`, oldest first. */
function finishDays(books: readonly Book[]): Array<{ day: string; book: Book }> {
  const shelf = shelfBooks(books as Book[])
  const sleep = sleepReadIds(shelf)
  const out: Array<{ day: string; book: Book }> = []
  for (const b of shelf) {
    if (sleep.has(b.id)) continue
    for (const day of b.finished ?? []) if (isDay(day)) out.push({ day, book: b })
  }
  return out.sort((a, b) => a.day.localeCompare(b.day))
}

/**
 * The goal suggested for a holiday of `days` days: her pace over the last year (books a day,
 * from the books she finished), a little more because a holiday has more time, at least 1.
 * "10 days → 3 books". With nothing finished yet, one book for every 5 days.
 */
export function suggestedGoal(books: readonly Book[], days: number, today = localDay()): number {
  const from = addDays(today, -365)
  const finishes = finishDays(books).filter((f) => f.day > from && f.day <= today)
  if (!finishes.length) return Math.max(1, Math.min(HOLIDAY_GOAL_MAX, Math.round(days / 5)))
  // count from her first finish in the year when that's later, but never fewer than 30 days
  const since = Math.max(30, Math.round(dayNumber(today) - dayNumber(finishes[0].day)) + 1)
  const perDay = finishes.length / Math.min(365, since)
  return Math.max(1, Math.min(HOLIDAY_GOAL_MAX, Math.round(perDay * days * 1.5)))
}

/** Her goal for this holiday: her own, or the suggested one. */
export function holidayGoal(h: Holiday, books: readonly Book[], today = localDay()): number {
  if (h.g) return h.g
  if (!h.f || !h.t) return 1
  // suggested from her pace before the holiday, so it doesn't move while she reads
  return suggestedGoal(books, holidayLength(h.f, h.t), today < h.f ? today : addDays(h.f, -1))
}

/** The books she finished on the holiday (up to today), each once, in the order she finished them. */
export function holidayFinished(h: Holiday, books: readonly Book[], today = localDay()): Book[] {
  if (!h.f || !h.t) return []
  const last = [lastHolidayDay(h), today].sort()[0]
  const out: Book[] = []
  for (const f of finishDays(books)) if (f.day >= h.f && f.day <= last && !out.includes(f.book)) out.push(f.book)
  return out
}

/** The day she reached her holiday goal, or null. */
export function goalReachedOn(h: Holiday, books: readonly Book[], today = localDay()): string | null {
  if (!h.f || !h.t) return null
  const goal = holidayGoal(h, books, today)
  const last = [lastHolidayDay(h), today].sort()[0]
  const seen: Book[] = []
  for (const f of finishDays(books)) {
    if (f.day < h.f || f.day > last || seen.includes(f.book)) continue
    seen.push(f.book)
    if (seen.length >= goal) return f.day
  }
  return null
}

/** The holiday with this holiday's beach badge kept, or null when it is kept already or not reached. */
export function withBeachWon(h: Holiday, books: readonly Book[], today = localDay()): Holiday | null {
  if (!h.f || h.w?.includes(h.f) || !goalReachedOn(h, books, today)) return null
  return { ...h, w: [...(h.w ?? []), h.f].sort().slice(-MAX_WON) }
}

/** The day of her first beach badge, for the badge list: the day the goal was reached, else the holiday's first day. */
export function firstBeachDay(h: Holiday | undefined, books: readonly Book[], today = localDay()): string | undefined {
  if (!h) return undefined
  const now = h.f && !h.w?.includes(h.f) ? goalReachedOn(h, books, today) : null
  const days = [...(h.w ?? []), ...(now ? [now] : [])].sort()
  return days[0]
}

export interface PackPick {
  book: Book
  /** why it's a good one for the trip: "light read", "e-book", "next in the series"… */
  why: string[]
}

const TRAVEL = new Set(['ebook', 'audiobook', 'storytel', 'storytel-read'])

/**
 * "Pack your books": books from her pile for the trip, by the read-next rules (never book 3
 * before book 2, out already, no sleep reads), the ones that travel best first: lighter reads,
 * e-books and Storytel (nothing to carry), and the next book of a series she has started.
 */
export function packSuggestions(books: readonly Book[], today = localDay(), n = 8): PackPick[] {
  const shelf = shelfBooks(books as Book[])
  const choices = readNextChoices(shelf, today)
  const series = detectSeries(shelf)
  const started = new Set<string>()
  for (const b of shelf) {
    const info = series.get(b.id)
    if (info && (b.status === 'read' || timesRead(b) > 0)) started.add(info.name.toLowerCase())
  }
  const picks = choices.map((book) => {
    const why: string[] = []
    let score = 0
    const formats = formatsOf(book)
    if (formats.includes('storytel') || formats.includes('storytel-read')) {
      why.push('Storytel')
      score += 2
    } else if (formats.some((f) => TRAVEL.has(f))) {
      why.push(formats.includes('ebook') ? 'e-book' : 'audiobook')
      score += 2
    }
    if (book.pages && book.pages <= 320) {
      why.push('light read')
      score += book.pages <= 250 ? 2 : 1
    }
    const info = series.get(book.id)
    if (info && started.has(info.name.toLowerCase())) {
      why.push('next in the series')
      score += 2
    }
    return { book, why, score }
  })
  return picks
    .sort((a, b) => b.score - a.score || (a.book.pages ?? 999) - (b.book.pages ?? 999) || a.book.title.localeCompare(b.book.title))
    .slice(0, n)
    .map(({ book, why }) => ({ book, why }))
}

/** Packed or unpacked: the holiday's packed list with this book ticked or not. */
export function togglePacked(h: Holiday, id: string): Holiday {
  const p = h.p ?? []
  const next = p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(0, MAX_PACKED)
  const out: Holiday = { ...h, p: next }
  if (!next.length) delete out.p
  return out
}

/** Her holiday reads: the packed books still on her shelf, in the order she packed them. */
export function holidayReads(h: Holiday | undefined, books: readonly Book[]): Book[] {
  const byId = new Map(shelfBooks(books as Book[]).map((b) => [b.id, b]))
  return (h?.p ?? []).flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []))
}

/** "2 Dec – 12 Dec" */
export function holidayDates(h: Holiday): string {
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  return h.f && h.t ? `${fmt(h.f)} – ${fmt(h.t)}` : ''
}

/** The line under the holiday dates in 🎨. */
export function holidayStatusLine(h: Holiday | undefined, today = localDay()): string | null {
  const phase = holidayPhase(h, today)
  if (phase === 'none' || !h?.f) return null
  if (phase === 'upcoming') {
    const n = Math.round(dayNumber(h.f) - dayNumber(today))
    return n === 1 ? 'Your holiday starts tomorrow. Time to pack!' : `Your holiday starts in ${n} days.`
  }
  if (phase === 'on') return 'You’re on holiday. Enjoy it! 🏖️'
  return 'Your holiday is over. Welcome home!'
}

/** "🏖️ Holiday · 1 of 3 books", for the dashboard while it is on. */
export function holidayProgressLine(h: Holiday, books: readonly Book[], today = localDay()): string {
  const done = holidayFinished(h, books, today).length
  const goal = holidayGoal(h, books, today)
  return done >= goal ? `🏖️ Holiday goal reached: ${done} ${done === 1 ? 'book' : 'books'}!` : `🏖️ Holiday · ${done} of ${goal} ${goal === 1 ? 'book' : 'books'}`
}

/** A gentler line for days on holiday: never "don't break your streak". */
export const HOLIDAY_GENTLE = 'Holiday time: a few pages whenever you feel like it.'
