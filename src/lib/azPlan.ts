import type { Book } from './library'
import { localDay, timesRead } from './library'
import { LETTERS, alphabetYear, articleLetters, titleChoices } from './alphabet'
import { plannable, plannedDay } from './plannedDays'
import { allFinishes } from './stats'
import { listenOnly } from './listening'
import { isSomeday } from './someday'
import { sleepReadIds } from './sleepSeries'
import { cleanReleaseDate, notOutYet, releaseFromPublished } from './upcoming'
import { detectSeries } from './series'

/**
 * The title A–Z plan (T-0248, D-0144): Hanna picks a book for every letter of the title A–Z and
 * the app spreads their start days over the year at her own pace.
 *
 * - The plan is kept on the books: `azPlan` ("2027:T") says which letter of which year a book is
 *   planned for, and the start day is the book's `planned` day (plannedDays.ts), so it shows in the
 *   Calendar, Up next and "Today you planned to start …". Both fields are optional (D-0002) and
 *   sync with the book; nothing is kept anywhere else.
 * - Her pace is the pages she read a day over the last 12 months (the finishes of D-0031); a book
 *   without pages counts as her average book.
 * - Make my plan and Re-plan give every planned book that isn't started a day from today (or
 *   1 January) to 31 December: each book gets a share of the year as long as its reading time,
 *   long and short books take turns, a series goes in order, a book not out yet starts on or after
 *   its release, and no two planned starts (hers from the Calendar included) fall on one day. An
 *   empty letter keeps a slot of an average book, which is not saved.
 */

/** Pages a day when there is no finish in the last 12 months to go on (see the Log of T-0248). */
export const PACE_GUESS = 30
/** A book with no length at all counts as this many pages, when none of her books has a length. */
export const AVERAGE_GUESS = 280

/** The year the plan opens on: from 1 December next year, before that this year. */
export function planYearFor(today = localDay()): number {
  const y = Number(today.slice(0, 4))
  return today.slice(5, 7) === '12' ? y + 1 : y
}

export const planKey = (year: number, letter: string) => `${year}:${letter}`

/** A year that can be written in a plan key: a whole four-digit year. */
export const isPlanYear = (year: unknown): year is number => Number.isInteger(year) && (year as number) >= 1000 && (year as number) <= 9999

/**
 * The year the plan page shows for `?year=`: a whole year from the first year she finished a book
 * (or last year, when that is later) up to next year. Anything else (2027.5, abc, 1999, 99999, an
 * empty value) opens the year the plan normally opens on.
 */
export function pagePlanYear(year: unknown, books: Book[], today = localDay()): number {
  const thisYear = Number(today.slice(0, 4))
  let first = thisYear - 1
  for (const f of allFinishes(books)) if (isDay(f.day)) first = Math.min(first, Number(f.day.slice(0, 4)))
  const y = typeof year === 'string' && /^\d{4}$/.test(year) ? Number(year) : year
  return typeof y === 'number' && Number.isInteger(y) && y >= first && y <= thisYear + 1 ? y : planYearFor(today)
}

/** A plan year she can still change: from 1 December the plan is next year's, so this one is done. */
export const planYearOpen = (year: number, today = localDay()) => year >= planYearFor(today)

/** A book that comes out after 31 December of the plan year: it can never get a start day in it. */
export function outAfter(b: Book, year: number, today = localDay()): boolean {
  const r = releaseDay(b, today)
  return !!r && r > `${year}-12-31`
}

/** A book's plan letter, when it has a well-formed one. */
export function planOf(b: Pick<Book, 'azPlan'>): { year: number; letter: string } | undefined {
  const m = typeof b.azPlan === 'string' ? /^(\d{4}):([A-Z])$/.exec(b.azPlan) : null
  return m ? { year: Number(m[1]), letter: m[2] } : undefined
}

/** The year's plan: letter → its book (one per letter; two from a sync clash: the first by title). */
export function planBooks(books: readonly Book[], year: number): Map<string, Book> {
  const out = new Map<string, Book>()
  const mine = books.filter((b) => planOf(b)?.year === year).sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id))
  for (const b of mine) {
    const l = planOf(b)!.letter
    if (!out.has(l)) out.set(l, b)
  }
  return out
}

const isDay = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
const positive = (n: number | undefined) => (n && n > 0 ? n : undefined)
const dayNumber = (d: string) => Math.round(Date.parse(`${d}T00:00:00Z`) / 86_400_000)
const fromNumber = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10)

/** A book's length in pages when known: pages, or listening minutes ÷ 2 (first for a book she only listens to). */
export function knownLength(b: Book): number | undefined {
  const pages = positive(b.pages)
  const fromMinutes = positive(b.minutes) === undefined ? undefined : b.minutes! / 2
  return listenOnly(b) ? (fromMinutes ?? pages) : (pages ?? fromMinutes)
}

export interface Pace {
  /** pages a day, rounded */
  perDay: number
  /** her average book, in pages: the guess for a book without a length */
  average: number
  /** no finish in the last 12 months: the pace is the guess */
  guess: boolean
}

/**
 * Her pace (D-0031's finishes: the last 12 months, re-reads and sleep reads included): the pages
 * of those finishes over 365 days. A finished book without a length counts as her average book.
 */
export function readingPace(books: Book[], today = localDay()): Pace {
  const from = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`
  const finishes = allFinishes(books).filter((f) => f.day && f.day > from && f.day <= today)
  const lengths = (finishes.length ? finishes.map((f) => f.book) : books).map(knownLength).filter((n): n is number => !!n)
  const average = lengths.length ? Math.round(lengths.reduce((s, n) => s + n, 0) / lengths.length) : AVERAGE_GUESS
  if (finishes.length === 0) return { perDay: PACE_GUESS, average, guess: true }
  const pages = finishes.reduce((s, f) => s + (knownLength(f.book) ?? average), 0)
  return { perDay: Math.max(1, Math.round(pages / 365)), average, guess: false }
}

/** About how many days a book takes at her pace. */
export function daysFor(b: Book | undefined, pace: Pace): number {
  const pages = (b && knownLength(b)) ?? pace.average
  return Math.max(1, Math.round(pages / pace.perDay))
}

/** The first day a book not out yet can be started, or undefined when it is out. */
export function releaseDay(b: Book, today = localDay()): string | undefined {
  const exact = cleanReleaseDate(b.releaseDate)
  if (exact && exact > today) return exact
  return releaseFromPublished(b, today)
}

export type ChoiceTag = { kind: 'out'; day: string } | { kind: 'someday' } | { kind: 'wish' } | { kind: 'picked'; letter: string }

export interface PlanChoice {
  book: Book
  tag?: ChoiceTag
}

/**
 * The books she can pick for a letter: unread books (on her pile, Someday or her wishlist, never
 * read, no sleep reads) whose title counts for it; an article title under both of its letters.
 * Books not out yet too (D-0144 §7). Pile first, then Someday, wishes and not out yet; A–Z inside.
 */
export function planChoices(books: Book[], year: number, letter: string, today = localDay()): PlanChoice[] {
  const sleep = sleepReadIds(books)
  const group = (b: Book) => (notOutYet(b, today) ? 3 : b.wish ? 2 : isSomeday(b) ? 1 : 0)
  return books
    // a book out after the plan year can never get a start day in it: not offered
    .filter(
      (b) => b.status === 'want' && timesRead(b) === 0 && !sleep.has(b.id) && titleChoices(b.title).includes(letter) && !outAfter(b, year, today),
    )
    .sort((a, b) => group(a) - group(b) || a.title.localeCompare(b.title))
    .map((book) => {
      const p = planOf(book)
      const out = releaseDay(book, today)
      const tag: ChoiceTag | undefined =
        p && p.year === year && p.letter !== letter
          ? { kind: 'picked', letter: p.letter }
          : out
            ? { kind: 'out', day: out }
            : book.wish
              ? { kind: 'wish' }
              : isSomeday(book)
                ? { kind: 'someday' }
                : undefined
      return tag ? { book, tag } : { book }
    })
}

/** Out of the plan: no plan letter and no start day (D-0144 §6). Her answer about the title stays. */
export const removePatch = (): Partial<Book> => ({ azPlan: undefined, planned: undefined })

/**
 * The changes that pick `bookId` for `letter` in `year`'s plan: book id → patch. The book that had
 * the letter leaves the plan (and its day); a book moved from another letter loses its day; an
 * article title now counts for this letter (`titleLetter`), so finishing it asks nothing.
 */
export function pickPatches(books: readonly Book[], year: number, letter: string, bookId: string): Map<string, Partial<Book>> {
  const out = new Map<string, Partial<Book>>()
  // never a plan key with a bad year or letter (a bad ?year= once saved "2027.5:A")
  if (!isPlanYear(year) || !LETTERS.includes(letter)) return out
  const key = planKey(year, letter)
  for (const b of books) {
    if (b.id === bookId) {
      const patch: Partial<Book> = {}
      if (b.azPlan !== key) patch.azPlan = key
      if (b.azPlan && b.azPlan !== key) patch.planned = undefined
      if (articleLetters(b.title) && b.titleLetter !== letter) patch.titleLetter = letter
      if (Object.keys(patch).length) out.set(b.id, patch)
    } else if (b.azPlan === key) out.set(b.id, removePatch())
  }
  return out
}

/** The day a book was started for the plan: its latest start, else its finish, in or after `year`'s start. */
export function startedOn(b: Book, year: number): string | undefined {
  const inPlan = (list?: string[]) => (list ?? []).filter((d) => isDay(d) && d >= `${year - 1}-12-01`).sort()
  return inPlan(b.started).at(-1) ?? inPlan(b.finished)[0]
}

/** A plan book she has started (reading, paused, read or put aside). */
const isStarted = (b: Book) => !plannable(b)

interface Slot {
  letter: string
  book?: Book
  days: number
  long: boolean
  release?: string
  series?: { key: string; index: number }
}

export interface MadePlan {
  /** book id → its new start day (and a started book's day settled on the day she started it) */
  patches: Map<string, Partial<Book>>
  /** the plan's books that got a different start day */
  moved: number
  /** first and last start day of the books */
  from?: string
  to?: string
  /** every slot with a day, in reading order, empty letters too (not saved): its letter, book, day and length */
  order: Array<{ letter: string; bookId?: string; day: string; long: boolean }>
  /** plan books not started that get no day: out after the year, or no free day left in it */
  unplaced: string[]
}

/**
 * Make my plan, and Re-plan (they are the same): every plan book not started yet gets a start day
 * from today (1 January for a year still to come) to 31 December. Started books keep theirs; one
 * started before its day has that day settled on the day she started it, so it no longer reads as
 * ahead. Nothing else changes.
 */
export function makePlan(books: Book[], year: number, today = localDay(), pace = readingPace(books, today)): MadePlan {
  const start = today > `${year}-01-01` ? today : `${year}-01-01`
  const end = `${year}-12-31`
  const patches = new Map<string, Partial<Book>>()
  if (start > end) return { patches, moved: 0, order: [], unplaced: [] }
  const plan = planBooks(books, year)
  const done = alphabetYear(books, year, today, 'title').done

  // a started book planned for after the day she started it: settled on that day
  for (const b of plan.values()) {
    if (!isStarted(b) || !isDay(b.planned)) continue
    const s = startedOn(b, year)
    if (s && s < b.planned) patches.set(b.id, { planned: s })
  }

  const series = detectSeries([...plan.values()])
  const seriesKey = (name: string) => name.toLowerCase().replace(/[\s…]+/g, ' ').trim()
  const slots: Slot[] = []
  const unplaced: string[] = []
  const noDay = (b: Book) => {
    unplaced.push(b.id)
    if (b.planned !== undefined) patches.set(b.id, { planned: undefined })
  }
  for (const letter of LETTERS) {
    const book = plan.get(letter)
    if (book) {
      if (isStarted(book)) continue
      const release = releaseDay(book, today)
      if (release && release > end) {
        // out after the year: no day in it (a day it had goes)
        noDay(book)
        continue
      }
      const info = series.get(book.id)
      slots.push({
        letter,
        book,
        days: daysFor(book, pace),
        long: false,
        ...(release && { release }),
        ...(info && info.index !== undefined && { series: { key: seriesKey(info.name), index: info.index } }),
      })
    } else if (!done.has(letter)) slots.push({ letter, days: daysFor(undefined, pace), long: false })
  }
  if (slots.length === 0) return { patches, moved: 0, order: [], unplaced }

  const startN = dayNumber(start)
  const endN = dayNumber(end) + 1
  const taken = new Set<number>()
  const inPlan = new Set([...plan.values()].map((b) => b.id))
  for (const b of books) {
    if (inPlan.has(b.id)) continue
    const d = plannedDay(b)
    if (d) taken.add(dayNumber(d))
  }
  // more slots than free days (late in the year): the empty letters give way first, from Z back
  let free = 0
  for (let d = startN; d < endN; d++) if (!taken.has(d)) free++
  for (let i = slots.length - 1; i >= 0 && slots.length > free; i--) if (!slots[i].book) slots.splice(i, 1)
  if (slots.length === 0) return { patches, moved: 0, order: [], unplaced }

  // long: longer than the middle book, so there are never more long books than short ones
  const sorted = slots.map((s) => s.days).sort((a, b) => a - b)
  const middle = sorted[Math.floor((sorted.length - 1) / 2)]
  for (const s of slots) s.long = s.days > middle

  // the order: series in order, released books first, long and short taking turns, else A–Z
  const order: Slot[] = []
  const left = [...slots]
  const longTotal = slots.filter((s) => s.long).length
  let cursor = startN
  let need = slots.reduce((s, x) => s + x.days, 0)
  const days = new Map<Slot, number>()
  // a series' last placed day (null: an earlier book of it got no day, so the later ones get none)
  const seriesDay = new Map<string, number | null>()
  const firstFree = (from: number) => {
    for (let d = from; d < endN; d++) if (!taken.has(d)) return d
    return undefined
  }
  let prev = -Infinity
  while (left.length) {
    const ready = left.filter(
      (s) => !s.series || !left.some((o) => o !== s && o.series?.key === s.series!.key && o.series.index < s.series!.index),
    )
    const out = ready.filter((s) => !s.release || dayNumber(s.release) <= cursor)
    const pool = out.length ? out : [...ready].sort((a, b) => a.release!.localeCompare(b.release!))
    const lastLong = order.at(-1)?.long ?? false
    const placedLong = order.filter((s) => s.long).length
    const wantLong = !lastLong && longTotal > 0 && placedLong / Math.max(1, order.length + 1) < longTotal / slots.length
    const pick = pool.find((s) => s.long === wantLong) ?? (lastLong ? (pool.find((s) => !s.long) ?? pool[0]) : pool[0])
    left.splice(left.indexOf(pick), 1)
    order.push(pick)

    const s = Math.max(cursor, pick.release ? dayNumber(pick.release) : cursor)
    const share = ((endN - s) * pick.days) / need
    need -= pick.days
    cursor = s + Math.max(1, share)
    // the rules always hold: a free day, on or after its release (and after the series book
    // before it), up to 31 December. The next free day in reading order, else the first free day
    // it may have; none left: it gets no day, and the page says so.
    const before = pick.series ? seriesDay.get(pick.series.key) : undefined
    const floor = Math.max(startN, pick.release ? dayNumber(pick.release) : startN, typeof before === 'number' ? before + 1 : startN)
    const day = before === null ? undefined : (firstFree(Math.max(Math.floor(s), prev + 1, floor)) ?? firstFree(floor))
    if (pick.series) seriesDay.set(pick.series.key, day ?? null)
    if (day === undefined) {
      if (pick.book) noDay(pick.book)
      order.pop()
      continue
    }
    taken.add(day)
    days.set(pick, day)
    prev = Math.max(prev, day)
  }

  let moved = 0
  const bookDays: string[] = []
  for (const slot of order) {
    if (!slot.book) continue
    const day = fromNumber(days.get(slot)!)
    bookDays.push(day)
    if (slot.book.planned !== day) {
      patches.set(slot.book.id, { planned: day })
      moved++
    }
  }
  bookDays.sort()
  return {
    patches,
    moved,
    ...(bookDays.length && { from: bookDays[0], to: bookDays.at(-1) }),
    order: order.map((s) => ({ letter: s.letter, ...(s.book && { bookId: s.book.id }), day: fromNumber(days.get(s)!), long: s.long })),
    unplaced,
  }
}

export interface PlanState {
  picked: number
  /** letters done this year (by any book) */
  read: number
  /** a start day was ever given: Make my plan was tapped */
  made: boolean
  /** plan books whose day has passed and that aren't started */
  behind: Book[]
  /** plan books started before their day */
  ahead: Book[]
  /** plan books, not started, without a day (picked or swapped after the plan) that Re-plan can give one */
  unscheduled: Book[]
  /** plan books, not started, that come out after 31 December: no day in this plan, and the day they come out */
  late: Array<{ book: Book; out: string }>
  /** plan books, not started, without a day, for which no free day is left in the year */
  full: Book[]
}

export function planState(books: Book[], year: number, today = localDay(), pace?: Pace): PlanState {
  const plan = [...planBooks(books, year).values()]
  const done = alphabetYear(books, year, today, 'title').done
  const made = plan.some((b) => isDay(b.planned))
  const late = plan.filter((b) => !isStarted(b) && outAfter(b, year, today)).map((book) => ({ book, out: releaseDay(book, today)! }))
  const isLate = (b: Book) => late.some((l) => l.book === b)
  const behind = plan.filter((b) => {
    const d = plannedDay(b)
    return !!d && d < today && !isLate(b)
  })
  const ahead = plan.filter((b) => {
    if (!isStarted(b) || !isDay(b.planned)) return false
    const s = startedOn(b, year)
    return s ? s < b.planned : today < b.planned
  })
  const waiting = plan.filter((b) => !isStarted(b) && !plannedDay(b) && !isLate(b))
  // the ones Re-plan can't help: no free day left in the year for them
  const unplaced = waiting.length ? new Set(makePlan(books, year, today, pace ?? readingPace(books, today)).unplaced) : new Set<string>()
  const full = waiting.filter((b) => unplaced.has(b.id))
  const unscheduled = made ? waiting.filter((b) => !unplaced.has(b.id)) : []
  return { picked: plan.length, read: done.size, made, behind, ahead, unscheduled, late, full }
}

const andList = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

/**
 * The status line's words (exact, from the design), or null when there's no line. A book that
 * can't get a day says so plainly, with no Re-plan (it couldn't help).
 */
export function statusLines(s: PlanState, year: number): { lines: string[]; replan: boolean; make: boolean } {
  if (s.picked === 0) return { lines: [`Pick a book for a letter to start your ${year} plan.`], replan: false, make: false }
  const stuck = [
    ...s.late.map(({ book, out }) => `${book.title} comes out in ${out.slice(0, 4)}, after your ${year} plan.`),
    ...(s.full.length ? [`No free day left in ${year} for ${andList(s.full.map((b) => planOf(b)!.letter))}.`] : []),
  ]
  if (!s.made) {
    // Make my plan only when it can give a book a day
    const stuckCount = s.late.length + s.full.length
    return { lines: stuck, replan: false, make: !(stuckCount && stuckCount >= s.picked) }
  }
  const lines: string[] = []
  if (s.behind.length) {
    lines.push(`A bit behind: ${s.behind.length === 1 ? '1 planned start has' : `${s.behind.length} planned starts have`} passed.`)
  } else if (s.ahead.length) {
    lines.push(`Ahead of plan: you started ${s.ahead.length === 1 ? s.ahead[0].title : `${s.ahead.length} books`} early.`)
  }
  if (s.unscheduled.length) {
    lines.push(`${s.unscheduled.length === 1 ? '1 book has' : `${s.unscheduled.length} books have`} no start day yet.`)
  }
  if (lines.length === 0 && stuck.length === 0) return { lines: ['On plan ✓'], replan: false, make: false }
  return { lines: [...lines, ...stuck], replan: lines.length > 0, make: false }
}
