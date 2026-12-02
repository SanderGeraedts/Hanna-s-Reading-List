import type { Book } from './library'
import { readingStreak } from './insights'
import { listenOnly, listenText } from './listening'
import { readNextChoices } from './readNext'
import { seriesGroups } from './series'
import type { SeriesRow } from './seriesPage'
import { allSeries } from './seriesPage'
import { sleepReadIds } from './sleepSeries'
import { shelfBooks } from './wishlist'

/**
 * Reading reminders (#163): at 20:00 a device gets a notification when its
 * owner hasn't logged any reading that day. This is the decision; sending is
 * in src/server/reminders.ts.
 */

export const REMINDER_TIME_ZONE = 'Europe/Amsterdam'
export const REMINDER_HOUR = 20

/** Today's date (yyyy-mm-dd) in Amsterdam, whatever the server's clock says. */
export function amsterdamDay(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: REMINDER_TIME_ZONE }).format(now)
}

/** The hour (0–23) in Amsterdam. */
export function amsterdamHour(now = new Date()): number {
  return Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: REMINDER_TIME_ZONE, hour: 'numeric', hourCycle: 'h23' }).format(now),
  )
}

/** Whether anything was read or listened to on `day`: any amount in the reading log, or a finish. */
export function readOn(books: Book[] | null | undefined, day: string, kept?: ReadonlySet<string>): boolean {
  if (kept?.has(day)) return true
  return (books ?? []).some((b) => (b.readingLog?.[day] ?? 0) > 0 || (b.finished ?? []).includes(day))
}

/** What the notification says when nothing on her shelf gives a reason of its own (the fallback). */
export const REMINDER_MESSAGE: ReminderMessage = {
  title: '📖 A little reading?',
  body: 'Nothing logged for today yet. Even a few pages count.',
  url: '/',
}

/**
 * What the reminder can know besides her books (skip days and holiday mode, 30 November 2026).
 * Both live in her extras entry, which the 20:00 route doesn't read yet: passing them is
 * Sander's part (like T-0149's kept days). Left out, the words are as before.
 */
export interface ReminderExtras {
  /** her kept days and repaired days: they keep the streak going */
  streakDays?: ReadonlySet<string>
  /** she is on holiday today: gentler words, nothing in danger */
  holiday?: boolean
  /**
   * Her dog (Hanna, 29 November 2026): the name she typed in her settings, or `true` for a dog
   * without a name ("your dog"). Left out, no line mentions a dog. Never write the name here.
   */
  dog?: string | true
  /** a darts day: today's checkout number, for the darts-day line */
  checkout?: string
  /**
   * Which wording to use (Hanna, 29 November 2026: warmer words that change day to day). Left
   * out, it moves on by one every day; 0 is the first wording of each kind (the words from before).
   */
  variant?: number
}

/** A number that goes up by one every day (from the yyyy-mm-dd day): the wording of the day. */
export function dayVariant(day: string): number {
  const ms = Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)))
  return Number.isFinite(ms) ? Math.floor(ms / 86_400_000) : 0
}

/** The wording at `variant` from a list, round and round. */
const pick = <T,>(list: readonly T[], variant: number): T => list[((variant % list.length) + list.length) % list.length]

/** Her dog's name as she typed it, or "your dog". */
const dogWords = (dog: string | true, start = false) => (typeof dog === 'string' && dog.trim()) || (start ? 'Your dog' : 'your dog')

/** The friendly text on holiday days. */
export const HOLIDAY_REMINDER: ReminderMessage = {
  title: '🏖️ Holiday reading?',
  body: 'Holiday time: a few pages whenever you feel like it.',
  url: '/',
}

// ---- the words (D-0101, T-0133) ------------------------------------------------------

export interface ReminderMessage {
  title: string
  body: string
  /** where tapping it goes: `/?book=<id>` opens that book, `/` the shelf */
  url: string
}

/** A book's title, or a series' name, cut at the last space before `max` with "…" (T-0133 design). */
export function shorten(text: string, max: number): string {
  const t = text.trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max)
  const space = cut.lastIndexOf(' ')
  return `${(space > 0 ? cut.slice(0, space) : cut).trimEnd()}…`
}

const bookUrl = (b: Book) => `/?book=${encodeURIComponent(b.id)}`
const titleOf = (b: Book) => shorten(b.title, 40)
/** Ends a sentence with a full stop, unless it already ends in one, "…", "?" or "!" (T-0147: no "…."). */
const endSentence = (text: string) => (/[.…?!]$/.test(text) ? text : `${text}.`)
/** Rounded up, without 190 × 0.2 = 38.000000000000004 becoming 39. */
const up = (x: number) => Math.ceil(Math.round(x * 1e6) / 1e6)
const progressOf = (b: Book) => Math.min(1, Math.max(0, b.progress ?? 0))

/** A book nearly done: being read (not paused), 75% or more, not finished. */
export const NEARLY_DONE = 0.75
/** A streak this long or longer is worth keeping. */
export const STREAK_DAYS = 3

/** "38 pages", "1 h 20 min" or "8%": what is left of a book. */
export function leftText(book: Book): string {
  const left = 1 - progressOf(book)
  if (listenOnly(book) && book.minutes && book.minutes > 0) return listenText(Math.max(1, up(book.minutes * left)))
  if (!listenOnly(book) && book.pages && book.pages > 0) {
    const n = Math.max(1, up(book.pages * left))
    return n === 1 ? '1 page' : `${n} pages`
  }
  return `${Math.max(1, up(left * 100))}%`
}

function dateOf(day: string, shift = 0): Date {
  return new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)) + shift, 12)
}

/**
 * The streak the reminder talks about: the dashboard's `readingStreak`, counted up to
 * yesterday (today has no reading, or there would be no reminder). Days with only a sleep
 * read count, as on the dashboard (D-0101 §3; Hanna, 28 November 2026). Kept in this one
 * function so changing that is a one-line change.
 */
export function streakBefore(books: Book[], today: string, kept?: ReadonlySet<string>): number {
  const s = readingStreak(books, dateOf(today, -1), kept)
  return s.today ? s.current : 0
}

/** The last day before `today` with reading in a book's log, or ''. */
const lastReadBefore = (b: Book, today: string) =>
  Object.entries(b.readingLog ?? {})
    .filter(([day, amount]) => day < today && amount > 0)
    .map(([day]) => day)
    .sort()
    .at(-1) ?? ''

/**
 * The book the streak message names: among the books being read (not paused, not a sleep
 * read), the one read on the latest day before today; on a tie the one with the most
 * progress, then by title. None when she reads nothing that isn't a sleep read.
 */
export function streakBook(books: Book[], today: string, sleep: Set<string> = sleepReadIds(books)): Book | undefined {
  return books
    .filter((b) => b.status === 'reading' && !sleep.has(b.id))
    .map((b) => ({ b, last: lastReadBefore(b, today) }))
    .sort((x, y) => y.last.localeCompare(x.last) || progressOf(y.b) - progressOf(x.b) || x.b.title.localeCompare(y.b.title))[0]?.b
}

/**
 * What tonight's reminder says (D-0101): the first that applies of a book nearly done, a
 * streak of 3+ days in danger, the next book of a series she is in, else the friendly text.
 * A sleep read is never named. `today` is the Amsterdam day (`amsterdamDay`). `kept` are her
 * kept days (D-0110, D-0115): they count in the streak, as in the app, and name no book.
 */
export function reminderMessage(library: Book[] | null | undefined, today: string, extra: ReminderExtras = {}): ReminderMessage {
  const books = shelfBooks(library ?? [])
  const sleep = sleepReadIds(books)

  const v = extra.variant ?? dayVariant(today)

  // 1. a book nearly done: the one with the least left
  const nearly = books
    .filter((b) => b.status === 'reading' && !sleep.has(b.id) && progressOf(b) >= NEARLY_DONE && progressOf(b) < 1)
    .sort((x, y) => progressOf(y) - progressOf(x) || x.title.localeCompare(y.title))[0]
  if (nearly) {
    const left = leftText(nearly)
    const t = titleOf(nearly)
    const bodies = [
      `${endSentence(`${left} left in ${t}`)} Finish it tonight?`,
      `${endSentence(`Only ${left} to go in ${t}`)} Tonight could be the night!`,
      `${endSentence(`Just ${left} left in ${t}`)} A cosy finish tonight?`,
      ...(extra.dog ? [`${endSentence(`${left} left in ${t}, and ${dogWords(extra.dog)} is already waiting in the basket`)} Finish it together tonight?`] : []),
    ]
    return { title: pick(['📖 Almost done', '📖 So close', '📖 Nearly there'], v), body: pick(bodies, v), url: bookUrl(nearly) }
  }

  // 2. a streak in danger (never guilt: what she gains, not what she loses)
  const streak = streakBefore(books, today, extra.streakDays)
  const current = streakBook(books, today, sleep)
  if (streak >= STREAK_DAYS) {
    const book = current
    if (extra.holiday)
      return {
        title: `🏖️ ${streak} days in a row`,
        body: `No rush on holiday: a few pages${book ? ` of ${titleOf(book)}` : ''} makes it ${streak + 1}, whenever you like.`,
        url: book ? bookUrl(book) : '/',
      }
    const some = book ? `a few pages of ${titleOf(book)}` : 'a few pages'
    const Some = `A${some.slice(1)}`
    const bodies = [
      book ? `Read a little of ${titleOf(book)} to make it ${streak + 1}.` : `Read a little today to make it ${streak + 1}.`,
      `Keep the run going: ${some} makes it ${streak + 1}.`,
      `Day ${streak + 1} is waiting for you. ${Some}, maybe?`,
      ...(extra.dog ? [`${dogWords(extra.dog, true)} is waiting in the basket. ${Some} makes it ${streak + 1}.`] : []),
    ]
    return {
      title: pick([`🔥 ${streak} days in a row`, `🔥 A ${streak}-day streak`, `✨ ${streak} days and counting`], v),
      body: pick(bodies, v),
      url: book ? bookUrl(book) : '/',
    }
  }

  // 3. the next book of a series she is in (readNextChoices: in order, out already, no sleep reads)
  const groups = seriesGroups(books)
  const rows = new Map(allSeries(books).map((r) => [r.key, r]))
  const next = readNextChoices(books, today)
    .map((b) => ({ b, index: groups.get(b.id)?.index, row: rows.get(groups.get(b.id)?.key ?? '') }))
    .filter((x): x is { b: Book; index: number | undefined; row: SeriesRow } => !!x.row && x.row.read > 0)
    .sort(
      (x, y) =>
        y.row.lastRead.localeCompare(x.row.lastRead) ||
        x.row.name.localeCompare(y.row.name) ||
        (x.index ?? 999) - (y.index ?? 999) ||
        x.b.title.localeCompare(y.b.title),
    )[0]
  if (next) {
    const which = next.index !== undefined ? `Book ${next.index}` : titleOf(next.b)
    const done = `${next.row.read} of ${next.row.total} read.`
    return {
      title: `📚 ${shorten(next.row.name, 30)}`,
      body: pick([`${done} ${which} is waiting.`, `${done} Ready for ${which}?`, `${done} ${which} is next on your shelf.`], v),
      url: bookUrl(next.b),
    }
  }

  // 4. otherwise the friendly text, in a different way each day
  if (extra.holiday) return { ...HOLIDAY_REMINDER }
  const friendly: ReminderMessage[] = [
    { ...REMINDER_MESSAGE },
    { title: '🌙 Cosy reading time?', body: 'A few pages before bed? Even one counts.', url: '/' },
    { title: '☕ A quiet moment?', body: 'Your reading spot is ready, whenever you like.', url: '/' },
  ]
  if (current)
    friendly.push({ title: '📖 A little reading?', body: `${endSentence(`${titleOf(current)} is right where you left it`)} A few pages tonight?`, url: bookUrl(current) })
  if (streak > 0)
    friendly.push({
      title: `✨ ${streak === 1 ? '1 day' : `${streak} days`} in a row`,
      body: `A few pages tonight makes it ${streak + 1}.`,
      url: current ? bookUrl(current) : '/',
    })
  if (extra.dog)
    friendly.push({ title: '🐾 Basket time?', body: `${dogWords(extra.dog, true)} is already curled up in the basket. Time for a few pages?`, url: '/' })
  if (extra.checkout?.trim())
    friendly.push({ title: '🎯 Darts day', body: `A few pages, then today’s checkout: ${extra.checkout.trim()}. Can you find it?`, url: '/' })
  return pick(friendly, v)
}
