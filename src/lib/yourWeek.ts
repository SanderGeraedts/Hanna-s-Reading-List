import type { Book } from './library'
import { localDay } from './library'
import { listenedText } from './listening'
import { amountUnit } from './readingLog'
import { shorten } from './reminder'
import { sleepReadIds } from './sleepSeries'
import { daysToFinish } from './finishEstimate'
import { shelfBooks } from './wishlist'
import { bookMinutes } from './creatures/cookies'
import type { ShareSpec } from './shareImage'

/**
 * Your week (T-0137, D-0105 §1–5): on a Sunday the Today dashboard looks back on Monday to
 * today, and offers one quiet goal for next week. Everything here is worked out from her books
 * and the date; nothing is saved, not even the goal (it is worked out again from last week's
 * days whenever it is needed, so both devices agree).
 *
 * A day with only a sleep read is a reading day, as it is for the streak (Hanna, 28 November
 * 2026), but sleep reads never add pages or time, never colour a day, are never a finished book
 * and are never the goal's book.
 */

const MS_DAY = 86_400_000
const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / MS_DAY
const fromNumber = (n: number) => new Date(n * MS_DAY).toISOString().slice(0, 10)
export const addDay = (day: string, n: number) => fromNumber(dayNumber(day) + n)
/** 0 for Monday … 6 for Sunday. */
const weekdayOf = (day: string) => (new Date(dayNumber(day) * MS_DAY).getUTCDay() + 6) % 7

/** The Monday of the week `day` is in. */
export const mondayOf = (day: string) => addDay(day, -weekdayOf(day))

/** Your week shows on a Sunday (her local day) only. */
export const isYourWeekDay = (today = localDay()) => weekdayOf(today) === 6

/** The Sunday before the week `day` is in (the last day of last week). */
export const lastSunday = (day: string) => addDay(mondayOf(day), -1)

export interface YourWeekDay {
  day: string
  /** M, T, W… */
  label: string
  /** any reading in a book's log that day, a sleep read too */
  read: boolean
  /** the colour of the book she read most that day; none on a day with only a sleep read */
  color?: string
  today: boolean
  future: boolean
}

export interface YourWeek {
  /** Monday */
  from: string
  /** the last day counted: `today` (Sunday on the card) */
  to: string
  days: YourWeekDay[]
  readingDays: number
  /** pages read in books counted in pages, sleep reads left out, rounded once */
  pages: number
  /** minutes listened in books counted in time, sleep reads left out, rounded once */
  minutes: number
  /** books finished this week, the first finished first, each once, no sleep reads */
  finished: Book[]
}

/** Monday to `today` (any day of that week): the days, how much, and what she finished. */
/** `kept`: her kept days (T-0143, D-0110), each a reading day with no pages, time or colour. */
export function yourWeek(library: readonly Book[], today = localDay(), kept?: ReadonlySet<string>): YourWeek {
  const books = shelfBooks([...library])
  const sleep = sleepReadIds(books)
  const from = mondayOf(today)
  const to = today
  let pages = 0
  let minutes = 0
  const days: YourWeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const day = addDay(from, i)
    let read = day <= to && !!kept?.has(day)
    let best: { amount: number; book: Book } | null = null
    if (day <= to)
      for (const b of books) {
        const amount = b.readingLog?.[day] ?? 0
        if (!(amount > 0)) continue
        read = true
        if (sleep.has(b.id)) continue
        const unit = amountUnit(b)
        if (unit === 'pages') pages += amount * b.pages!
        else if (unit === 'time') minutes += amount * b.minutes!
        if (!best || amount > best.amount || (amount === best.amount && b.title.localeCompare(best.book.title) < 0)) best = { amount, book: b }
      }
    return { day, label: 'MTWTFSS'[i], read, color: best?.book.color, today: day === today, future: day > today }
  })
  const finished = books
    .filter((b) => !sleep.has(b.id))
    .map((b) => ({ b, day: (b.finished ?? []).filter((d) => d >= from && d <= to).sort()[0] }))
    .filter((x): x is { b: Book; day: string } => !!x.day)
    .sort((x, y) => x.day.localeCompare(y.day) || x.b.title.localeCompare(y.b.title))
    .map((x) => x.b)
  return {
    from,
    to,
    days,
    readingDays: days.filter((d) => d.read).length,
    pages: Math.round(pages),
    minutes: Math.round(minutes),
    finished,
  }
}

/** Whether a week has anything to look back on: a reading day or a finished book. */
export const hasWeek = (w: YourWeek) => w.readingDays > 0 || w.finished.length > 0

/** "3 reading days · 142 pages · 2 h 10 min listened": parts that are 0 left out. */
export function amountLine(w: YourWeek): string {
  return [
    w.readingDays > 0 && `${w.readingDays} reading ${w.readingDays === 1 ? 'day' : 'days'}`,
    w.pages > 0 && `${w.pages.toLocaleString('en-GB')} ${w.pages === 1 ? 'page' : 'pages'}`,
    w.minutes > 0 && listenedText(w.minutes),
  ]
    .filter(Boolean)
    .join(' · ')
}

// ---- the goal (D-0105 §4) -------------------------------------------------------------

export type WeekGoal = { kind: 'finish'; book: Book } | { kind: 'days'; days: number }

/** A book as it was at the end of `day`: its later reading taken off again, and not yet finished. */
export function bookAsOf(book: Book, day: string): Book {
  const later = Object.entries(book.readingLog ?? {})
    .filter(([d, a]) => d > day && a > 0)
    .reduce((s, [, a]) => s + a, 0)
  const progress = Math.min(1, Math.max(0, (book.progress ?? 0) - later))
  const finishedLater = (book.finished ?? []).some((d) => d > day)
  const startedBy = (book.started ?? []).some((d) => d <= day) || !book.started?.length
  const status = book.status === 'read' && finishedLater && startedBy ? 'reading' : book.status
  return { ...book, progress, status, finished: (book.finished ?? []).filter((d) => d <= day) }
}

/** What is left of a book, in minutes (pages × 1.5, or its listening time), to compare books. */
const minutesLeft = (b: Book) => (1 - Math.min(1, Math.max(0, b.progress ?? 0))) * bookMinutes(b)

/**
 * Next week's goal, worked out from the week that ends on `sunday` alone: a book she is
 * reading (not a sleep read, not paused) that she can finish within 7 days at her pace, the
 * one with the least left: "finish <title>"; else "read on N days", this week's reading days
 * plus one, between 1 and 7.
 */
export function weekGoal(library: readonly Book[], sunday: string, kept?: ReadonlySet<string>): WeekGoal {
  const books = shelfBooks([...library])
  const sleep = sleepReadIds(books)
  const finishable = books
    .filter((b) => !sleep.has(b.id))
    .map((b) => bookAsOf(b, sunday))
    .filter((b) => {
      if (b.status !== 'reading') return false
      const d = daysToFinish(b, sunday)
      return d !== null && d <= 7
    })
    .sort((x, y) => minutesLeft(x) - minutesLeft(y) || x.title.localeCompare(y.title))[0]
  if (finishable) return { kind: 'finish', book: books.find((b) => b.id === finishable.id)! }
  const read = yourWeek(books, sunday, kept).readingDays
  return { kind: 'days', days: Math.min(7, Math.max(1, read + 1)) }
}

/** "finish The Hobbit" or "read on 4 days" (a title over 40 characters is cut at a space). */
export function goalText(goal: WeekGoal): string {
  if (goal.kind === 'finish') return `finish ${shorten(goal.book.title, 40)}`
  return `read on ${goal.days} ${goal.days === 1 ? 'day' : 'days'}`
}

/** The goal set at the end of last week for the week `today` is in; none when last week was empty. */
export function thisWeeksGoal(books: readonly Book[], today = localDay(), kept?: ReadonlySet<string>): WeekGoal | null {
  const sunday = lastSunday(today)
  if (!hasWeek(yourWeek(books, sunday, kept))) return null
  return weekGoal(books, sunday, kept)
}

/** Whether a goal is met in the week `today` is in, counting Monday to `today`. */
export function goalMet(goal: WeekGoal, books: readonly Book[], today = localDay(), kept?: ReadonlySet<string>): boolean {
  const from = mondayOf(today)
  if (goal.kind === 'finish') {
    const book = books.find((b) => b.id === goal.book.id)
    return !!book && (book.finished ?? []).some((d) => d >= from && d <= today)
  }
  return yourWeek(books, today, kept).readingDays >= goal.days
}

/**
 * The goal line in Reading today, Monday to Saturday: "This week: read on 4 days", with "✓ "
 * in front once met. None on a Sunday (Your week shows it) or when last week gave no goal.
 */
export function goalLine(books: readonly Book[], today = localDay(), kept?: ReadonlySet<string>): string | null {
  if (isYourWeekDay(today)) return null
  const goal = thisWeeksGoal(books, today, kept)
  if (!goal) return null
  return `${goalMet(goal, books, today, kept) ? '✓ ' : ''}This week: ${goalText(goal)}`
}

/** On a Sunday: whether last week's goal (set the Sunday before) was met this week. */
export const lastGoalMet = (books: readonly Book[], today = localDay(), kept?: ReadonlySet<string>): boolean => {
  const goal = thisWeeksGoal(books, today, kept)
  return !!goal && goalMet(goal, books, today, kept)
}

// ---- the den and the shop (D-0105 §2) -------------------------------------------------

/** "🥚 1 hatched · 🍪 23 cookies", or null when both are 0. */
export function denLine(hatched: number, cookies: number): string | null {
  const parts = [
    hatched > 0 && `🥚 ${hatched} hatched`,
    cookies > 0 && `🍪 ${cookies} ${cookies === 1 ? 'cookie' : 'cookies'}`,
  ].filter(Boolean)
  return parts.length ? parts.join(' · ') : null
}

/** Pets hatched from Monday to `today`. */
export const hatchedThisWeek = (pets: readonly { hatchDay: string }[], today = localDay()) =>
  pets.filter((p) => p.hatchDay >= mondayOf(today) && p.hatchDay <= today).length

/**
 * "📚 12 sold · 🪙 40 coins", or null when nothing sold. The orders filled (T-0136) go between
 * sold and coins once they are on `main`: pass them as `orders`.
 */
export function shopLine(copies: number, coins: number, orders = 0): string | null {
  if (copies <= 0) return null
  return [
    `📚 ${copies} sold`,
    orders > 0 && `${orders} ${orders === 1 ? 'order' : 'orders'}`,
    coins > 0 && `🪙 ${coins} ${coins === 1 ? 'coin' : 'coins'}`,
  ]
    .filter(Boolean)
    .join(' · ')
}

// ---- Share my week (D-0105 §5) --------------------------------------------------------

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "23–29 November", or "30 November – 6 December" across two months. */
export function weekDates(from: string, to: string): string {
  const [fm, fd] = [Number(from.slice(5, 7)), Number(from.slice(8, 10))]
  const [tm, td] = [Number(to.slice(5, 7)), Number(to.slice(8, 10))]
  if (fm === tm) return `${fd}–${td} ${MONTHS[tm - 1]}`
  return `${fd} ${MONTHS[fm - 1]} – ${td} ${MONTHS[tm - 1]}`
}

/** The accent colour for a day with only a sleep read, as on Reading today's dots. */
export const PLAIN_DAY = '#d9a85b'

/** The picture of the week: dates and numbers, seven day squares, the finished covers. No goal, den, shop or sleep read. */
export function weekShareSpec(w: YourWeek): ShareSpec {
  // the whole week Monday to Sunday, as on the card
  const to = addDay(w.from, 6)
  return {
    title: 'My week in books',
    subtitle: [weekDates(w.from, to), amountLine(w)].filter(Boolean).join(' · '),
    columns: w.finished.length > 6 ? 4 : 3,
    aspect: 1.5,
    days: w.days.map((d) => ({ label: d.label, on: d.read, color: d.read ? (d.color ?? PLAIN_DAY) : undefined })),
    tiles: w.finished.map((b) => ({ label: '', caption: b.title, cover: b.coverUrl, color: b.color, on: true })),
  }
}
