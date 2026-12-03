import type { Book } from './library'
import { localDay, statusPatch, timesRead } from './library'
import { bookMinutes } from './minutesChallenge'
import { seriesGroups } from './series'
import { sleepReadIds } from './sleepSeries'

/**
 * Her nights (Hanna, 3 December 2026, TODO LIST parts 4–8): what her sleep reads add up to.
 * Everything here is worked out from her books; nothing is saved.
 *
 * - a NIGHT is a day with a sleep read in the reading log (or a sleep read finished that day);
 * - sleep LISTENING MINUTES are each day's share of a sleep read times its length, the way the
 *   minutes challenge estimates minutes (`bookMinutes`);
 * - a sleep SERIES is a series whose books are sleep reads (the whole series marked, or each book
 *   ticked); how often she has LISTENED to it is the fewest times any of its books was finished,
 *   and every listen after the first is a RELISTEN;
 * - the SLEEP SERIES LOOP: when the last book of a sleep series is finished, the next sleep series
 *   is suggested from a shuffle of all her sleep series (each once before any repeats, then a new
 *   shuffle). The shuffle is seeded by her series and how many times she has listened to sleep
 *   series in all, so every device suggests the same one without saving anything.
 */

export interface SleepSeries {
  key: string
  name: string
  /** its sleep reads on her shelf, in series order (book 1 first) */
  books: Book[]
}

/** The Monday of the week `day` is in. */
const mondayOf = (day: string) => {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d.toISOString().slice(0, 10)
}

const shelfOf = (books: readonly Book[]) => books.filter((b) => !b.wish)

/** Her sleep series, by name, each with its books in series order. */
export function sleepSeriesList(books: readonly Book[]): SleepSeries[] {
  const shelf = shelfOf(books)
  const groups = seriesGroups(shelf)
  const sleep = sleepReadIds(shelf)
  const byKey = new Map<string, SleepSeries & { at: Map<string, number> }>()
  for (const b of shelf) {
    const g = groups.get(b.id)
    if (!g?.key || !sleep.has(b.id)) continue
    const s = byKey.get(g.key) ?? { key: g.key, name: g.name, books: [], at: new Map<string, number>() }
    s.books.push(b)
    s.at.set(b.id, typeof g.index === 'number' && Number.isFinite(g.index) ? g.index : Infinity)
    byKey.set(g.key, s)
  }
  return [...byKey.values()]
    .map(({ key, name, books: list, at }) => ({
      key,
      name,
      books: list.sort((a, b) => at.get(a.id)! - at.get(b.id)! || a.title.localeCompare(b.title)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** How many times she has listened to a whole series: the fewest times any of its books was finished. */
export const seriesListens = (s: SleepSeries) => (s.books.length ? Math.min(...s.books.map(timesRead)) : 0)

/** How many times she listened to it again after the first time. */
export const seriesRelistens = (s: SleepSeries) => Math.max(0, seriesListens(s) - 1)

/** The day she first listened to the whole series `n` times (its books' n-th finishes), when known. */
export function seriesListenedOn(s: SleepSeries, n: number): string | undefined {
  if (seriesListens(s) < n) return undefined
  const days = s.books.map((b) => [...(b.finished ?? [])].sort()[n - 1])
  return days.every(Boolean) ? (days as string[]).sort().at(-1) : undefined
}

/** Sleep listening minutes per day: `yyyy-mm-dd` → minutes. */
export function sleepMinutesByDay(books: readonly Book[]): Map<string, number> {
  const shelf = shelfOf(books)
  const sleep = sleepReadIds(shelf)
  const out = new Map<string, number>()
  for (const b of shelf) {
    if (!sleep.has(b.id)) continue
    const length = bookMinutes(b)
    if (!length) continue
    for (const [day, share] of Object.entries(b.readingLog ?? {})) if (share > 0) out.set(day, (out.get(day) ?? 0) + share * length)
  }
  return out
}

/** Every night with a sleep read: in the reading log, or finished that day. Sorted. */
export function sleepNightDays(books: readonly Book[]): string[] {
  const shelf = shelfOf(books)
  const sleep = sleepReadIds(shelf)
  const days = new Set<string>()
  for (const b of shelf) {
    if (!sleep.has(b.id)) continue
    for (const [day, share] of Object.entries(b.readingLog ?? {})) if (share > 0) days.add(day)
    for (const day of b.finished ?? []) days.add(day)
  }
  return [...days].filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort()
}

export interface NightStats {
  /** sleep listening minutes from Monday to today */
  week: number
  /** sleep listening minutes this month */
  month: number
  /** nights with a sleep read, all time */
  nights: number
  /** nights with a sleep read this month */
  monthNights: number
  /** the sleep series she listened to most (most finishes, then most minutes) */
  favourite?: { name: string; listens: number }
  /** each sleep series she listened to again, most first */
  relistened: Array<{ name: string; times: number }>
  /** she has any sleep reads at all */
  any: boolean
}

/** The Night card on Stats (TODO LIST part 4, item 14). */
export function nightStats(books: readonly Book[], today = localDay()): NightStats {
  const shelf = shelfOf(books)
  const sleep = sleepReadIds(shelf)
  const minutes = sleepMinutesByDay(shelf)
  const monday = mondayOf(today)
  const monthStart = `${today.slice(0, 7)}-01`
  let week = 0
  let month = 0
  for (const [day, m] of minutes) {
    if (day > today) continue
    if (day >= monday) week += m
    if (day >= monthStart) month += m
  }
  const nights = sleepNightDays(shelf).filter((d) => d <= today)
  const list = sleepSeriesList(shelf)
  const seriesMinutes = (s: SleepSeries) =>
    s.books.reduce((n, b) => n + Object.values(b.readingLog ?? {}).reduce((x, share) => x + (share > 0 ? share : 0), 0) * bookMinutes(b), 0)
  const finishes = (s: SleepSeries) => s.books.reduce((n, b) => n + timesRead(b), 0)
  const fav = [...list]
    .filter((s) => finishes(s) > 0 || seriesMinutes(s) > 0)
    .sort((a, b) => finishes(b) - finishes(a) || seriesMinutes(b) - seriesMinutes(a) || a.name.localeCompare(b.name))[0]
  return {
    week: Math.round(week),
    month: Math.round(month),
    nights: nights.length,
    monthNights: nights.filter((d) => d >= monthStart).length,
    ...(fav && { favourite: { name: fav.name, listens: seriesListens(fav) } }),
    relistened: list
      .map((s) => ({ name: s.name, times: seriesRelistens(s) }))
      .filter((r) => r.times > 0)
      .sort((a, b) => b.times - a.times || a.name.localeCompare(b.name)),
    any: sleep.size > 0,
  }
}

/** A year's nights for the year story (item 20): top sleep series, nights and hours. */
export function yearNights(books: readonly Book[], year: number): { nights: number; hours: number; top?: string } {
  const prefix = `${year}-`
  const shelf = shelfOf(books)
  const nights = sleepNightDays(shelf).filter((d) => d.startsWith(prefix)).length
  let minutes = 0
  for (const [day, m] of sleepMinutesByDay(shelf)) if (day.startsWith(prefix)) minutes += m
  // the series she spent the most nights with that year
  const byNights = sleepSeriesList(shelf)
    .map((s) => {
      const days = new Set<string>()
      for (const b of s.books) {
        for (const [d, share] of Object.entries(b.readingLog ?? {})) if (share > 0 && d.startsWith(prefix)) days.add(d)
        for (const d of b.finished ?? []) if (d.startsWith(prefix)) days.add(d)
      }
      return { name: s.name, n: days.size }
    })
    .filter((s) => s.n > 0)
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
  return { nights, hours: Math.round(minutes / 60), ...(byNights[0] && { top: byNights[0].name }) }
}

// ---- the sleep series loop (TODO LIST part 8, items 16 and 23) --------------------------------

/** A small seeded random number generator (mulberry32), the same on every device. */
function seeded(text: string) {
  let h = 1779033703 ^ text.length
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Round `round` of the shuffle: every key once, in an order that only depends on the keys and the round. */
export function sleepLoopOrder(keys: readonly string[], round: number): string[] {
  const out = [...new Set(keys)].sort()
  const rand = seeded(`${out.join('|')}#${round}`)
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** A sleep read she is on (reading or paused): then no new sleep series is suggested. */
const onASleepRead = (shelf: readonly Book[], sleep: ReadonlySet<string>) =>
  shelf.some((b) => sleep.has(b.id) && (b.status === 'reading' || b.status === 'paused'))

export interface SleepSuggestion {
  /** the series whose last book she just finished */
  ended: SleepSeries
  /** the sleep series suggested next */
  next: SleepSeries
  /** its book 1 */
  book: Book
  /** how many different series "Pick another" goes through before it comes round again */
  choices: number
}

/**
 * "Next sleep series: X — start book 1?" (TODO LIST part 8): when her latest sleep-read finish is
 * the last book of its series and she isn't on another sleep read. `skip` is how many times she
 * tapped "Pick another" (it goes on through the shuffle, and comes round again).
 */
export function nextSleepSuggestion(books: readonly Book[], skip = 0): SleepSuggestion | null {
  const shelf = shelfOf(books)
  const sleep = sleepReadIds(shelf)
  if (!sleep.size || onASleepRead(shelf, sleep)) return null
  let last: { book: Book; day: string } | undefined
  for (const b of shelf) {
    if (!sleep.has(b.id)) continue
    for (const day of b.finished ?? []) if (!last || day > last.day) last = { book: b, day }
  }
  if (!last) return null
  const list = sleepSeriesList(shelf)
  const ended = list.find((s) => s.books.some((b) => b.id === last!.book.id))
  if (!ended || ended.books.at(-1)?.id !== last.book.id || seriesListens(ended) < 1) return null
  const byKey = new Map(list.map((s) => [s.key, s]))
  const keys = list.map((s) => s.key)
  const n = keys.length
  // every whole listen of a sleep series is one step through the shuffle
  const done = list.reduce((sum, s) => sum + seriesListens(s), 0)
  const round = Math.floor(done / n)
  const walk = [...sleepLoopOrder(keys, round).slice(done % n), ...sleepLoopOrder(keys, round + 1)]
  // the series that just ended comes back in its turn, but isn't suggested straight after itself
  // (that is "Again from book 1"), unless it is her only one
  const seen = new Set<string>()
  const choices = walk.filter((k) => (n === 1 || k !== ended.key) && !seen.has(k) && seen.add(k))
  if (!choices.length) return null
  const next = byKey.get(choices[((skip % choices.length) + choices.length) % choices.length])!
  return { ended, next, book: next.books[0], choices: choices.length }
}

/**
 * Starting book 1 of a sleep series, from the loop or "Again from book 1": the book becomes the
 * one she's on, the way starting any book does (a finished one starts a re-read, its times read
 * kept). No tokens: it neither joins the sleep shelf nor leaves it.
 */
export const startSleepPatch = (book: Book, day = localDay()): Partial<Book> => statusPatch(book, 'reading', day)

/**
 * "Again from book 1" (item 16): book 1 of `book`'s sleep series, when she has listened to the
 * whole series and isn't on any of its books now. Null otherwise.
 */
export function againFromBookOne(books: readonly Book[], book: Book): Book | null {
  const series = sleepSeriesList(books).find((s) => s.books.some((b) => b.id === book.id))
  if (!series || series.books.length < 2 || seriesListens(series) < 1) return null
  if (series.books.some((b) => b.status === 'reading' || b.status === 'paused')) return null
  return series.books[0]
}
