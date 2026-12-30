import type { Book } from './library'
import { yearLevels } from './calendarPage'
import { deviceStorage } from './deviceStorage'
import { realDay } from './garden/seasons'
import { amountText } from './readingLog'

/**
 * The days of the blanket opened big (T-0293; it took the place of the day grid of T-0262 and T-0264):
 * one patch for every day with reading (books, sleep reads, audiobooks, kept days), paler to richer by
 * how much she read (the Calendar's year levels, 1 to 4) or in the colour of the book she read most. A
 * day she finished a book has a star. Worked out from her books, never saved.
 */

export interface DayPatch {
  day: string
  /** 1 to 4, paler to richer. */
  level: number
  /** She finished a book that day. */
  star: boolean
}

/** The days in `year` she finished a book on. */
export function finishDays(books: readonly Book[], year: number): Set<string> {
  const out = new Set<string>()
  for (const b of books) for (const d of b.finished ?? []) if (d.startsWith(`${year}-`)) out.add(d)
  return out
}

/** The days of `year` with reading, in order. A day she only finished a book counts too; one that doesn't exist (13-45) never does. */
export function readingPatches(books: Book[], year: number, kept?: ReadonlySet<string>): DayPatch[] {
  const levels = yearLevels(books, year, kept)
  const stars = finishDays(books, year)
  return [...new Set([...levels.keys(), ...stars])].filter(realDay).sort().map((day) => ({ day, level: levels.get(day) ?? 1, star: stars.has(day) }))
}

/** The years with a day of reading, newest first. */
export function readingYears(books: readonly Book[], kept?: ReadonlySet<string>): number[] {
  const years = new Set<number>()
  const add = (day: string) => realDay(day) && years.add(Number(day.slice(0, 4)))
  for (const b of books) {
    for (const [day, part] of Object.entries(b.readingLog ?? {})) if (part > 0) add(day)
    b.finished?.forEach(add)
  }
  kept?.forEach(add)
  return [...years].filter((y) => y > 0).sort((a, b) => b - a)
}

/** The months of these days, in order: "2027-05". */
export const monthsOf = (days: readonly DayPatch[]): string[] => [...new Set(days.map((d) => d.day.slice(0, 7)))]

/** The two ways the days are coloured (Hanna, 25 December 2026, T-0264): how much she read, or cover colours. */
export type DaysLook = 'amount' | 'covers'
/** The name is older than the blanket; with another one her choice would be lost. */
export const DAYS_LOOK_KEY = 'hrl-quilt-look'

/** Her choice when storage is full or refused: then it holds for this visit. */
let forNow: DaysLook | undefined

/** The look this device last chose; 'amount' when none. */
export function readDaysLook(storage: Pick<Storage, 'getItem'> | undefined = deviceStorage()): DaysLook {
  if (forNow) return forNow
  try {
    return storage?.getItem(DAYS_LOOK_KEY) === 'covers' ? 'covers' : 'amount'
  } catch {
    return 'amount'
  }
}

export function writeDaysLook(look: DaysLook, storage: Pick<Storage, 'setItem'> | undefined = deviceStorage()): void {
  forNow = look
  try {
    if (!storage) return
    storage.setItem(DAYS_LOOK_KEY, look)
    forNow = undefined
  } catch {
    // private mode or full storage: it isn't remembered for the next visit
  }
}

/** The four steps of 'How much I read', paler to richer. */
export const AMOUNT_COLOURS = ['#f2cbc3', '#e39b93', '#c96a6c', '#9c3f4d'] as const

/** The colour of a day's patch, with `covers` in the 'Cover colours' look: a day without one has the first step. */
export const patchColour = (d: DayPatch, covers?: ReadonlyMap<string, string>): string => (covers ? (covers.get(d.day) ?? AMOUNT_COLOURS[0]) : AMOUNT_COLOURS[d.level - 1])

const FABRIC = [0xef, 0xe3, 0xd0]
const HEX = /^#([0-9a-f]{6})$/i

/** A cover colour softened to felt, a third of the way to plain fabric: the Sweet shop and Macarons use it, the blanket never does. */
export function feltOf(color: string): string {
  const m = HEX.exec(color.trim())
  if (!m) return color
  const n = parseInt(m[1], 16)
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  return '#' + rgb.map((v, i) => Math.round(v + (FABRIC[i] - v) * 0.3).toString(16).padStart(2, '0')).join('')
}

/**
 * The 'Cover colours' look: each reading day in `year` with the true cover colour of the book with the
 * most read that day (pages, or minutes for an audiobook; a sleep read counts like any book). A day she
 * only finished a book takes that book's colour. Days without a book (a kept day) are left out, and so
 * are books without a usable colour.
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
  return new Map([...best].map(([day, { color }]) => [day, color]))
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "Wednesday 12 May" */
export function dayLabel(day: string): string {
  const d = new Date(`${day}T12:00:00Z`)
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}

/** "2027-05" as "May 2027" */
export const monthLabel = (month: string) => `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`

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

/** A patch as a button: "Wednesday 12 May, Circe, 32 pages". */
export const patchName = (day: string, lines: readonly string[]) => [dayLabel(day), ...lines.map((l) => l.replaceAll(' · ', ', ').replace(' ⭐', ''))].join(', ')
