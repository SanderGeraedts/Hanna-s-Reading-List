import type { Book } from './library'
import { localDay, timesRead } from './library'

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
/** `pileFrom` for a book that was already on the pile at the big move (it left Up next): no join. */
export const KEPT_ON_PILE = '2026-12-01'
/** A Storytel save asks "Still want it?" after this many days on Someday. */
export const ASK_AFTER_DAYS = 14
/** Add tokens she starts with on SOMEDAY_FROM. */
export const START_TOKENS = 3
/** Add tokens a book finished from the pile earns. */
export const TOKENS_PER_FINISH = 2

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
export function pileJoinDay(b: Book): string | undefined {
  if (b.wish) return undefined
  if (b.pileFrom && DAY_RE.test(b.pileFrom)) return b.pileFrom >= SOMEDAY_FROM ? b.pileFrom : undefined
  const added = addedDay(b)
  if (added < SOMEDAY_FROM) return somedayStartDay(b)
  if (joinedWhenAdded(b)) return added
  // started while it rested on Someday: it joined the pile that day (Hanna, 2 December)
  return somedayStartDay(b)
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
 * day: it uses a token, and finishing it earns 2 and counts as read from the pile. A brand-new
 * Storytel save she starts skips "Still want it?" the same way. Worked out, never written.
 */
export function somedayStartDay(b: Book): string | undefined {
  if (b.wish) return undefined
  return validDays(b.started)
    .filter((d) => d >= SOMEDAY_FROM)
    .sort()
    .find((d) => rawStateAt(b, d) === 'someday')
}

/**
 * Which side a book was on on `day`, as far as the fields tell: 'pile', 'someday', or undefined
 * when it wasn't on the shelf as a want-to-read book in either. Status is not looked at: callers
 * check it. A book started while on Someday is on the pile from that day on.
 */
export function pileStateAt(b: Book, day: string): 'pile' | 'someday' | undefined {
  const started = somedayStartDay(b)
  if (started && day >= started) return 'pile'
  return rawStateAt(b, day)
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

/** The patch that puts a book on the pile today (it uses a token). */
export const toPilePatch = (day = localDay()): Pick<Book, 'pileFrom' | 'someday'> => ({ pileFrom: day, someday: undefined })

/** The patch that puts a pile book on Someday: it leaves Up next too. An earlier `pileFrom` is kept. */
export const toSomedayPatch = (day = localDay()): Pick<Book, 'someday' | 'upNext'> => ({ someday: { since: day }, upNext: undefined })

/** "No" to "Still want it?": it stays on Someday and isn't asked about again. */
export const letGoPatch = (b: Book, day = localDay()): Pick<Book, 'someday'> => ({ someday: { ...b.someday, since: b.someday?.since ?? day, letGo: true } })

/** What a new Storytel save carries: it starts on Someday and is asked about after 2 weeks. */
export const storytelSavePatch = (day = localDay()): Pick<Book, 'someday'> => ({ someday: { since: day, storytel: true } })

/**
 * A book leaving Up next that only stood on the pile because it was in Up next at the big move:
 * it stays on the pile (marked as kept, which uses no token).
 */
export function leaveUpNextPatch(b: Book): Pick<Book, 'pileFrom'> | Record<string, never> {
  if (b.pileFrom || b.someday || addedDay(b) >= SOMEDAY_FROM || !unreadWant(b)) return {}
  return { pileFrom: KEPT_ON_PILE }
}

// ---- Still want it? ---------------------------------------------------------------------------

/** Storytel saves on Someday for 2 weeks or more that haven't been asked about: oldest first. */
export function stillWantIt(books: readonly Book[], today = localDay()): Book[] {
  return books
    .filter((b) => isSomeday(b) && b.someday?.storytel && !b.someday.letGo && dayNumber(today) - dayNumber(b.someday.since) >= ASK_AFTER_DAYS)
    .sort((a, b) => a.someday!.since.localeCompare(b.someday!.since) || a.id.localeCompare(b.id))
}

// ---- finishes from the pile, joins and tokens ---------------------------------------------------

/** Every finish day from SOMEDAY_FROM up to `today` of a book that was on the pile then. */
export function pileFinishDays(books: readonly Book[], today = localDay()): Array<{ book: Book; day: string }> {
  return books.flatMap((book) =>
    validDays(book.finished)
      .filter((d) => d >= SOMEDAY_FROM && d <= today && pileStateAt(book, d) === 'pile')
      .map((day) => ({ book, day })),
  )
}

/** Every book's join to the pile from SOMEDAY_FROM up to `today`. */
export function pileJoins(books: readonly Book[], today = localDay()): Array<{ book: Book; day: string }> {
  return books.flatMap((book) => {
    const day = pileJoinDay(book)
    return day && day <= today ? [{ book, day }] : []
  })
}

/**
 * Her add tokens: 3 to start, 2 for every book finished from the pile, minus 1 for every book that
 * joined the pile. Worked out from her books, so every device agrees; it can go below zero (she
 * can always add a book, the counter just shows she is in the red).
 */
export function addTokens(books: readonly Book[], today = localDay()): number {
  return START_TOKENS + TOKENS_PER_FINISH * pileFinishDays(books, today).length - pileJoins(books, today).length
}

/** "🎟️ 2 tokens left", "🎟️ 1 token left", "🎟️ 0 tokens left", "🎟️ 2 tokens in the red". */
export function tokensText(n: number): string {
  if (n < 0) return `🎟️ ${-n} ${-n === 1 ? 'token' : 'tokens'} in the red`
  return `🎟️ ${n} ${n === 1 ? 'token' : 'tokens'} left`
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
  return `Your pile grew by ${added - read} this month. A finish earns 2 tokens.`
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
  return books
    .filter((b) => unreadWant(b) && !isSomeday(b) && typeof b.upNext !== 'number' && dayNumber(today) - dayNumber(onPileSince(b)) >= PILE_ASK_DAYS)
    .sort((a, b) => onPileSince(a).localeCompare(onPileSince(b)) || a.id.localeCompare(b.id))
}

/** "Keep it on my pile": asked again a year later; no token, no new join. */
export const keepOnPilePatch = (day = localDay()): Pick<Book, 'pileAsked'> => ({ pileAsked: day })
