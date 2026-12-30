import { deviceStorage } from './deviceStorage'
import type { Book } from './library'
import { localDay } from './library'
import { listenOnly } from './listening'

/**
 * Blind date with a book (T-0179, Hanna, 9 December 2026): a 📦 button next to Make a wish gives
 * ONE wrapped parcel at a time from the books she could read next (readNextChoices: her pile only,
 * no Someday, no sleep reads, no re-reads, series in order). Its only clue is its length. Unwrapped,
 * "Let's read it" puts it in Up next with a little bow (`blindDate` on the book, the day she said
 * yes: an optional Book field, D-0002); "Not now" sends it back to the pile, and it doesn't come
 * again for a while (kept on this device only). Finishing a bowed book earns a heart-and-ribbon
 * sticker on the finish card and in the Celebrations album, and a "Blind dates" count on Stats.
 * No tokens, no points, nothing on the server beyond the optional field saved with her shelf.
 */

/** The heart-and-ribbon sticker of a finished blind date. */
export const BLIND_DATE_STICKER = '💝'
/** The little bow on a blind date in Up next. */
export const BLIND_DATE_BOW = '🎀'

/** How long a book she sent back stays out of the parcels. */
export const SENT_BACK_DAYS = 30

/** This device's sent-back books: book id → the day (yyyy-mm-dd) she said "Not now". */
export type SentBack = Record<string, string>

const dayNumber = (day: string) => Date.parse(`${day}T12:00:00Z`) / 86_400_000

/** Was it sent back less than SENT_BACK_DAYS ago? */
export const recentlySentBack = (sent: SentBack, id: string, today = localDay()): boolean =>
  typeof sent[id] === 'string' && dayNumber(today) - dayNumber(sent[id]) < SENT_BACK_DAYS

/** Is this book a blind date she said yes to? */
export const isBlindDate = (b: Book): boolean => typeof b.blindDate === 'string' && b.blindDate.length > 0

/**
 * The one parcel: a random book from her choices that isn't in Up next already, isn't the one she just sent back (`not`) and wasn't sent back lately. When every choice
 * was sent back lately, the one sent back longest ago comes again rather than nothing at all.
 * Null when there is nothing to wrap.
 */
export function pickParcel(
  choices: readonly Book[],
  { sent = {}, not, today = localDay(), random = Math.random }: { sent?: SentBack; not?: string; today?: string; random?: () => number } = {},
): Book | null {
  // a book with a bow that never made it into Up next (a full Up next, then cancelled) only comes
  // again when nothing else is left
  const open = choices.filter((b) => typeof b.upNext !== 'number' && b.id !== not)
  const fresh = open.filter((b) => !isBlindDate(b) && !recentlySentBack(sent, b.id, today))
  if (fresh.length) return fresh[Math.min(fresh.length - 1, Math.floor(random() * fresh.length))]
  const oldest = [...open].sort((a, b) => (sent[a.id] ?? '').localeCompare(sent[b.id] ?? '') || a.id.localeCompare(b.id))
  return oldest[0] ?? null
}

/** Rounded to the nearest `step`, at least `step`. */
const roundTo = (n: number, step: number) => Math.max(step, Math.round(n / step) * step)

/**
 * The parcel's only clue, its length: "A quick one" (under 300 pages, under 8 hours of listening),
 * "A proper doorstop" (550 pages or 18 hours and more), otherwise "about 350 pages" or "about 10
 * hours of listening". A book with no length known is "A mystery size".
 */
export function lengthClue(book: Book): string {
  const listen = listenOnly(book) && !!book.minutes
  if (listen || (!book.pages && book.minutes)) {
    const m = book.minutes!
    if (m < 8 * 60) return 'A quick one'
    if (m >= 18 * 60) return 'A proper doorstop'
    return `about ${Math.round(m / 60)} hours of listening`
  }
  if (book.pages) {
    if (book.pages < 300) return 'A quick one'
    if (book.pages >= 550) return 'A proper doorstop'
    return `about ${roundTo(book.pages, 50)} pages`
  }
  return 'A mystery size'
}

/** "Let's read it": the bow (today's date) on the book. Up next is set as for any book. */
export const acceptPatch = (today = localDay()): Pick<Book, 'blindDate'> => ({ blindDate: today })

/** "Not now": remembered on this device; days older than a while are dropped. */
export function sendBackPatch(sent: SentBack, id: string, today = localDay()): SentBack {
  const next: SentBack = {}
  for (const [k, v] of Object.entries(sent)) if (recentlySentBack(sent, k, today)) next[k] = v
  next[id] = today
  return next
}

/** The finish days of a blind date from the day she said yes (a finish before that was an earlier read). */
export function blindDateFinishes(b: Book): string[] {
  if (!isBlindDate(b)) return []
  const days = (b.finished ?? []).filter((d) => d >= b.blindDate!)
  // a book marked Read with no finish day noted still counts, once
  if (!days.length && b.status === 'read' && !(b.finished ?? []).length) return [b.blindDate!]
  return days
}

/** Did she finish this blind date? Then it wears the heart-and-ribbon sticker. */
export const finishedBlindDate = (b: Book): boolean => blindDateFinishes(b).length > 0

/** Her finished blind dates, newest finish first. */
export function finishedBlindDates(books: readonly Book[]): Book[] {
  const last = (b: Book) => blindDateFinishes(b).at(-1) ?? ''
  return books.filter(finishedBlindDate).sort((a, b) => last(b).localeCompare(last(a)) || a.title.localeCompare(b.title))
}

/** How many blind dates she finished in a year (by the first finish after the yes), or in all. */
export function blindDateCount(books: readonly Book[], year: number | 'all' = 'all'): number {
  return books.filter((b) => {
    const first = blindDateFinishes(b)[0]
    return !!first && (year === 'all' || first.startsWith(`${year}-`))
  }).length
}

// ---- this device's sent-back books ----------------------------------------------------------------

export const SENT_BACK_KEY = 'hannas-reading-list:blind-date-sent-back'

/** A stored value made safe: only day strings. */
export function cleanSentBack(raw: unknown): SentBack {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw as Record<string, unknown>).filter((e): e is [string, string] => typeof e[1] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e[1])),
  )
}

export function readSentBack(storage: Pick<Storage, 'getItem'> | undefined = deviceStorage()): SentBack {
  try {
    const text = storage?.getItem(SENT_BACK_KEY)
    return text ? cleanSentBack(JSON.parse(text)) : {}
  } catch {
    return {}
  }
}

export function writeSentBack(sent: SentBack, storage: Pick<Storage, 'setItem'> | undefined = deviceStorage()) {
  try {
    storage?.setItem(SENT_BACK_KEY, JSON.stringify(sent))
  } catch {
    /* storage blocked: it still holds for this visit */
  }
}
