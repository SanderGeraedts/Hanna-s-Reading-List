import type { Book } from './library'
import { localDay, timesRead } from './library'
import { sleepReadIds } from './sleepSeries'

/**
 * The Someday shelf (Hanna, 2 December 2026, D-0133): her want-to-read books split in two. The
 * **pile** is what she means to read next; **Someday** is everything she would like to read one
 * day. Someday books are on the Someday bookcase only and never count as pile anywhere.
 *
 * Nothing is rewritten in bulk. Which side a book is on is worked out by rule:
 * - `someday` on the book (a Storytel save, or she moved it): Someday;
 * - `pileFrom` on the book (she moved it to the pile, or a tournament or its series did): pile;
 * - in Up next: pile;
 * - otherwise a book added before SOMEDAY_FROM is Someday (the big move), one added since is on
 *   the pile (added by hand goes straight to the pile).
 * Moving a book to the pile clears `someday`; moving one to Someday keeps an earlier `pileFrom`,
 * so a join to the pile is only ever counted once per book.
 */

/** The day the Someday shelf began: books added before it, not in Up next, start on Someday. */
export const SOMEDAY_FROM = '2026-12-02'
/**
 * The day the sleep shelf began (Hanna, 3 December 2026): from it, her sleep reads (sleepSeries.ts)
 * wait on their own '🌙 Sleep' bookcase instead of the pile or Someday. Everything counted before
 * it stays as it was.
 */
export const SLEEP_SHELF_FROM = '2026-12-03'
/** `pileFrom` for a book that was already on the pile at the big move (it left Up next): no join. */
export const KEPT_ON_PILE = '2026-12-01'
/** A Storytel save asks "Still want it?" after this many days on Someday. */
export const ASK_AFTER_DAYS = 14
/**
 * The pile cap (Hanna, 10 December 2026, D-0138, in place of D-0133's add tokens): her pile holds at
 * most this many books, Up next included, the sleep shelf not. A book joins freely while the pile has
 * fewer; when it is full she picks a pile book to go back to Someday first (the swap question).
 */
export const PILE_CAP = 15

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000
const addedDay = (b: Book) => localDay(new Date(b.addedAt))
const validDays = (days: readonly string[] | undefined) => (days ?? []).filter((d) => DAY_RE.test(d))

/** A want-to-read book she has never read and that isn't a wish: it is either on the pile or on Someday. */
const unreadWant = (b: Book) => b.status === 'want' && !b.wish && timesRead(b) === 0

/**
 * Did this book, added on or after SOMEDAY_FROM, go onto the pile when she added it? Yes when it
 * waited after being added: still want to read, or first started or finished on a later day. A book
 * logged as read (or reading) on the day she added it never sat on the pile.
 */
function joinedWhenAdded(b: Book): boolean {
  const added = addedDay(b)
  if (b.someday && b.someday.since <= added) return false // a Storytel save: Someday first
  const first = [...validDays(b.started), ...validDays(b.finished)].sort()[0]
  if (!first) return b.status === 'want'
  return first > added
}

/**
 * The day the book (last) joined the pile, counted from SOMEDAY_FROM on: the day she moved it
 * there, or the day she added it by hand. Undefined for a wish, a book on the pile since before the
 * big move, a Storytel save she hasn't said Yes to, or a book that never waited.
 */
export function pileJoinDay(b: Book, sleep = false): string | undefined {
  const day = joinDay(b, sleep)
  // a sleep read joining from SLEEP_SHELF_FROM on joins the sleep shelf instead
  return sleep && day && day >= SLEEP_SHELF_FROM ? undefined : day
}

/**
 * The day a sleep read joined the sleep shelf, from SLEEP_SHELF_FROM on: what would have been a
 * join to the pile (added by hand and waiting, moved over, or moved up by its series).
 * The sleep reads already on the pile or Someday at the move, Storytel saves and books that become
 * a sleep read later come in free.
 */
export function sleepJoinDay(b: Book, sleep = true): string | undefined {
  if (!sleep) return undefined
  const day = joinDay(b, true)
  return day && day >= SLEEP_SHELF_FROM ? day : undefined
}

function joinDay(b: Book, sleep: boolean): string | undefined {
  if (b.wish) return undefined
  if (b.pileFrom && DAY_RE.test(b.pileFrom)) return b.pileFrom >= SOMEDAY_FROM ? b.pileFrom : undefined
  const added = addedDay(b)
  if (added < SOMEDAY_FROM) return somedayStartDay(b, sleep)
  if (joinedWhenAdded(b)) return added
  // started while it rested on Someday: it joined the pile that day (Hanna, 2 December)
  return somedayStartDay(b, sleep)
}

/**
 * Which side a book was on on `day`, as far as the fields tell: 'pile', 'someday', or undefined
 * when it wasn't on the shelf as a want-to-read book in either (a wish, not added yet, logged as
 * read on the day she added it). Status is not looked at: callers check it.
 */
function rawStateAt(b: Book, day: string): 'pile' | 'someday' | undefined {
  if (b.wish) return undefined
  if (addedDay(b) > day) return undefined
  if (b.someday && b.someday.since <= day) return 'someday'
  if (b.pileFrom && DAY_RE.test(b.pileFrom) && b.pileFrom <= day) return 'pile'
  if (addedDay(b) >= SOMEDAY_FROM) {
    return joinedWhenAdded(b) ? 'pile' : undefined
  }
  // added before the big move
  if (day < SOMEDAY_FROM) return 'pile'
  if (typeof b.upNext === 'number') return 'pile'
  // she was already reading it at the big move: it came from the pile
  const lastStart = validDays(b.started)
    .filter((d) => d <= day)
    .sort()
    .at(-1)
  if (lastStart && lastStart < SOMEDAY_FROM) return 'pile'
  return 'someday'
}


/**
 * The day she started a book while it rested on Someday (Hanna, 2 December 2026: most of her
 * books come from Storytel, which starts them by itself). Starting it moves it onto the pile that
 * day: it counts as a join, and finishing it counts as read from the pile. A brand-new
 * Storytel save she starts skips "Still want it?" the same way. Worked out, never written.
 */
export function somedayStartDay(b: Book, sleep = false): string | undefined {
  if (b.wish) return undefined
  return validDays(b.started)
    // a sleep read rests on the sleep shelf from SLEEP_SHELF_FROM, not on Someday
    .filter((d) => d >= SOMEDAY_FROM && (!sleep || d < SLEEP_SHELF_FROM))
    .sort()
    .find((d) => rawStateAt(b, d) === 'someday')
}

/**
 * Which side a book was on on `day`, as far as the fields tell: 'pile', 'someday', 'sleep', or
 * undefined when it wasn't on the shelf as a want-to-read book in any. Status is not looked at:
 * callers check it. A book started while on Someday is on the pile from that day on. A sleep read
 * (`sleep`, worked out from the whole shelf by the caller) is on the sleep shelf from
 * SLEEP_SHELF_FROM on; before it, where it always was.
 */
export function pileStateAt(b: Book, day: string, sleep = false): 'pile' | 'someday' | 'sleep' | undefined {
  const started = somedayStartDay(b)
  const was = started && day >= started ? 'pile' : rawStateAt(b, day)
  return was && sleep && day >= SLEEP_SHELF_FROM ? 'sleep' : was
}
/** Is this book on Someday now? Only unread want-to-read books, never one in Up next. */
export function isSomeday(b: Book): boolean {
  if (!unreadWant(b)) return false
  if (typeof b.upNext === 'number') return false
  if (b.someday) return true
  if (b.pileFrom) return false
  return addedDay(b) < SOMEDAY_FROM
}

/** Is this book on her want-to-read pile (want to read, not a wish, not on Someday)? */
export const onThePile = (b: Book) => b.status === 'want' && !b.wish && !isSomeday(b)

// ---- the sleep shelf (Hanna, 3 December 2026) ------------------------------------------------------

/** The ids of her sleep reads: all of them stand on the '🌙 Sleep' bookcase. */
export function sleepShelfIds(books: readonly Book[]): Set<string> {
  // working out series is slow on a big shelf: skip it when nothing is marked, and work it out
  // once per shelf (the cap, joins and finishes all ask)
  if (!books.some((b) => b.sleepRead || b.sleepSeries)) return new Set()
  let ids = sleepCache.get(books)
  if (!ids) sleepCache.set(books, (ids = sleepReadIds(books as Book[])))
  return new Set(ids)
}
const sleepCache = new WeakMap<readonly Book[], Set<string>>()

/**
 * A sleep read waiting on the sleep shelf: one she wants to read. It is on the Sleep bookcase only,
 * never on the pile, Someday or To read. A sleep read she is reading or has read is on Sleep and
 * where it would be anyway (Read).
 */
export const waitsOnSleepShelf = (b: Book, sleep: ReadonlySet<string>) => b.status === 'want' && !b.wish && sleep.has(b.id)

/** Her Someday books, without the sleep reads (they are on the sleep shelf). */
export function somedayBooks(books: readonly Book[], sleep: ReadonlySet<string> = sleepShelfIds(books)): Book[] {
  return books.filter((b) => isSomeday(b) && !sleep.has(b.id))
}

/** Her pile, without the sleep reads (they are on the sleep shelf). */
export function pileBooks(books: readonly Book[], sleep: ReadonlySet<string> = sleepShelfIds(books)): Book[] {
  return books.filter((b) => onThePile(b) && !sleep.has(b.id))
}

/**
 * Finishing a sleep-series book moves the next book of that series up to the sleep shelf by itself,
 * like the series move to the pile: the patch, or undefined when it already joined (counted
 * before) or isn't an unread sleep read.
 */
export function sleepMoveUpPatch(next: Book, sleep: ReadonlySet<string>, day = localDay()): Pick<Book, 'pileFrom' | 'someday'> | undefined {
  if (!waitsOnSleepShelf(next, sleep) || timesRead(next) > 0) return undefined
  if (joinDay(next, true)) return undefined
  return toPilePatch(day)
}

/** The patch that puts a book on the pile today (a join; mind the cap, D-0138). */
export const toPilePatch = (day = localDay()): Pick<Book, 'pileFrom' | 'someday'> => ({ pileFrom: day, someday: undefined })

/** The patch that puts a pile book on Someday: it leaves Up next too. An earlier `pileFrom` is kept. */
export const toSomedayPatch = (day = localDay()): Pick<Book, 'someday' | 'upNext'> => ({ someday: { since: day }, upNext: undefined })

/** "No" to "Still want it?": it stays on Someday and isn't asked about again. */
export const letGoPatch = (b: Book, day = localDay()): Pick<Book, 'someday'> => ({ someday: { ...b.someday, since: b.someday?.since ?? day, letGo: true } })

/** What a new Storytel save carries: it starts on Someday and is asked about after 2 weeks. */
export const storytelSavePatch = (day = localDay()): Pick<Book, 'someday'> => ({ someday: { since: day, storytel: true } })

/**
 * A book leaving Up next that only stood on the pile because it was in Up next at the big move:
 * it stays on the pile (marked as kept, not a new join).
 */
export function leaveUpNextPatch(b: Book): Pick<Book, 'pileFrom'> | Record<string, never> {
  if (b.pileFrom || b.someday || addedDay(b) >= SOMEDAY_FROM || !unreadWant(b)) return {}
  return { pileFrom: KEPT_ON_PILE }
}

// ---- Still want it? ---------------------------------------------------------------------------

/** Storytel saves on Someday for 2 weeks or more that haven't been asked about: oldest first. */
export function stillWantIt(books: readonly Book[], today = localDay()): Book[] {
  // never a sleep read: it waits on the sleep shelf (3 December)
  const sleep = sleepShelfIds(books)
  return books
    .filter((b) => isSomeday(b) && !sleep.has(b.id) && b.someday?.storytel && !b.someday.letGo && dayNumber(today) - dayNumber(b.someday.since) >= ASK_AFTER_DAYS)
    .sort((a, b) => a.someday!.since.localeCompare(b.someday!.since) || a.id.localeCompare(b.id))
}

// ---- finishes from the pile and joins ---------------------------------------------------------

/** Every finish day from SOMEDAY_FROM up to `today` of a book that was on the pile then. */
export function pileFinishDays(books: readonly Book[], today = localDay()): Array<{ book: Book; day: string }> {
  const sleep = sleepShelfIds(books)
  return books.flatMap((book) =>
    validDays(book.finished)
      .filter((d) => d >= SOMEDAY_FROM && d <= today && pileStateAt(book, d, sleep.has(book.id)) === 'pile')
      .map((day) => ({ book, day })),
  )
}

/** Every book's join to the pile from SOMEDAY_FROM up to `today`. */
export function pileJoins(books: readonly Book[], today = localDay()): Array<{ book: Book; day: string }> {
  const sleep = sleepShelfIds(books)
  return books.flatMap((book) => {
    const day = pileJoinDay(book, sleep.has(book.id))
    return day && day <= today ? [{ book, day }] : []
  })
}

/**
 * From this day (Hanna, 5 December 2026) a re-read of a sleep read counted too (for the old add tokens), at most
 * once a calendar month per book; re-reads before it never did, so no count already made changes.
 */
export const SLEEP_REREAD_FROM = '2026-12-05'

/**
 * Every sleep-read finish that counted (it earned half an add token before D-0138), up to `today`: the first read of a sleep read
 * finished from the sleep shelf (from SLEEP_SHELF_FROM; it had waited there unread), and from
 * SLEEP_REREAD_FROM every re-read too, at most one earning finish per book per calendar month.
 */
export function sleepFinishDays(books: readonly Book[], today = localDay()): Array<{ book: Book; day: string }> {
  const sleep = sleepShelfIds(books)
  return books.flatMap((book) => {
    if (!sleep.has(book.id)) return []
    const dated = validDays(book.finished).sort()
    const first = dated[0]
    if (!first) return []
    const out: Array<{ book: Book; day: string }> = []
    const months = new Set<string>()
    // read before without a day noted: every dated finish is a re-read
    const firstRead = (book.readCount ?? 0) <= dated.length
    if (firstRead && first >= SLEEP_SHELF_FROM && first <= today && pileStateAt(book, first, true) === 'sleep') {
      out.push({ book, day: first })
      months.add(first.slice(0, 7))
    }
    for (const day of new Set(dated)) {
      if (day === first && firstRead) continue
      if (day < SLEEP_REREAD_FROM || day > today || months.has(day.slice(0, 7))) continue
      out.push({ book, day })
      months.add(day.slice(0, 7))
    }
    return out
  })
}

/** Every sleep read's join to the sleep shelf from SLEEP_SHELF_FROM up to `today`. */
export function sleepJoins(books: readonly Book[], today = localDay()): Array<{ book: Book; day: string }> {
  const sleep = sleepShelfIds(books)
  return books.flatMap((book) => {
    const day = sleepJoinDay(book, sleep.has(book.id))
    return day && day <= today ? [{ book, day }] : []
  })
}

// ---- the pile cap (D-0138) ----------------------------------------------------------------------

/** How full her pile is: `count` books of `cap`. */
export interface PileFill {
  count: number
  cap: number
  /** a book may join without sending one back */
  room: boolean
  /** more than the cap (from before the cap, or the series move): nothing moves by itself */
  over: boolean
}

/** How full her pile is now: the pile books (Up next included, sleep reads not) against PILE_CAP. */
export function pileFill(books: readonly Book[]): PileFill {
  const count = pileBooks(books).length
  return { count, cap: PILE_CAP, room: count < PILE_CAP, over: count > PILE_CAP }
}

/** "Pile 12 / 15": the meter's words. */
export const pileMeterText = ({ count, cap }: Pick<PileFill, 'count' | 'cap'>) => `Pile ${count} / ${cap}`

/**
 * The swap question's first line, said plainly: "Your pile is full: 15 of 15." or, over the cap,
 * "Your pile has 17 of 15." with what a swap does then.
 */
export function swapLine({ count, cap }: Pick<PileFill, 'count' | 'cap'>): string {
  if (count <= cap) return `Your pile is full: ${count} of ${cap}.`
  return `Your pile has ${count} of ${cap}. A swap keeps it at ${count}: one goes back, one joins.`
}

/**
 * The swap (D-0138): `out` goes back to Someday and `incoming` joins the pile, one for one. The
 * patches, in order; the caller saves both.
 */
export function swapPatches(incoming: Book, out: Book, day = localDay()): Array<[string, Partial<Book>]> {
  return [
    [out.id, toSomedayPatch(day)],
    [incoming.id, toPilePatch(day)],
  ]
}

/**
 * A book she just added that landed on the pile while it was already full (D-0138): it goes to
 * Someday for now, and the swap question offers to make room. Undefined when it may stay: not on
 * the pile, a sleep read, or there was room before it.
 */
export function fullPileAddPatch(books: readonly Book[], added: Book, day = localDay()): Pick<Book, 'someday'> | undefined {
  if (!onThePile(added) || sleepShelfIds(books).has(added.id)) return undefined
  const before = pileBooks(books).filter((b) => b.id !== added.id).length
  return before >= PILE_CAP ? { someday: { since: day } } : undefined
}

// ---- this month's balance ----------------------------------------------------------------------

export interface PileBalance {
  /** books that joined the pile this month */
  added: number
  /** books finished from the pile this month */
  read: number
}

/** Books added to the pile against books read from it, in the month of `today`. */
export function monthBalance(books: readonly Book[], today = localDay()): PileBalance {
  const month = today.slice(0, 7)
  return {
    added: pileJoins(books, today).filter((j) => j.day.startsWith(month)).length,
    read: pileFinishDays(books, today).filter((f) => f.day.startsWith(month)).length,
  }
}

/** The friendly line under the two numbers. */
export function balanceLine({ added, read }: PileBalance): string {
  if (added === 0 && read === 0) return 'A fresh start: nothing added or read from your pile yet this month.'
  if (read > added) return `Your pile is ${read - added} smaller than at the start of the month 🎉`
  if (read === added) return 'In balance: as many out as in.'
  return `Your pile grew by ${added - read} this month.`
}

/**
 * The balance scale's tilt in degrees (Hanna, 2 December 2026): books added this month on the left
 * pan, books read from the pile on the right; the heavier side goes down, 6° a book, at most 18°.
 * Positive = the right ("read") side down, as SVG turns clockwise.
 */
export function scaleTilt({ added, read }: PileBalance): number {
  return Math.max(-18, Math.min(18, (read - added) * 6))
}

/**
 * The balance scale's weights, kept running instead of starting over each month (Hanna, 2 December
 * 2026): every book that joined the pile against every book read from it, since SOMEDAY_FROM.
 */
export function totalBalance(books: readonly Book[], today = localDay()): PileBalance {
  return { added: pileJoins(books, today).length, read: pileFinishDays(books, today).length }
}

// ---- a year on the pile (Hanna, 3 December 2026) -------------------------------------------------

/** A pile book asks "Stay on your pile?" after this many days on it. */
export const PILE_ASK_DAYS = 365

/** Since when a pile book has waited there: her last "Keep it", the day it joined, or the day she added it. */
export function onPileSince(b: Book): string {
  const days = [b.pileAsked, b.pileFrom].filter((d): d is string => !!d && DAY_RE.test(d))
  return days.sort().at(-1) ?? addedDay(b)
}

/**
 * Pile books that have waited 12 months or more (Hanna, 3 December 2026): Waiting for you asks
 * whether each stays on the pile or goes back to Someday. Never a book in Up next (she queued it),
 * longest waiting first.
 */
export function stillOnPile(books: readonly Book[], today = localDay()): Book[] {
  const sleep = sleepShelfIds(books)
  return books
    .filter((b) => unreadWant(b) && !isSomeday(b) && !sleep.has(b.id) && typeof b.upNext !== 'number' && dayNumber(today) - dayNumber(onPileSince(b)) >= PILE_ASK_DAYS)
    .sort((a, b) => onPileSince(a).localeCompare(onPileSince(b)) || a.id.localeCompare(b.id))
}

/** "Keep it on my pile": asked again a year later; no new join. */
export const keepOnPilePatch = (day = localDay()): Pick<Book, 'pileAsked'> => ({ pileAsked: day })
