import type { Book } from './library'
import { PHYSICAL_FORMATS, formatsOf, localDay, timesRead } from './library'
import { AUDIO_FORMATS, EBOOK_FORMATS } from './listening'
import { languageName } from './languages'
import { bookPages } from './personalRecords'
import { LONG_FROM, SHORT_UNDER } from './statsMore'
import { authorNameKey } from './authors'

/**
 * 🪞 About me (T-0294): which kinds of books she takes slowly, which fly by, and how this year is
 * different from last year. Worked out from her books, nothing is saved. Every claim needs enough
 * books behind it, and what can't be known (no start day, no length, formats of more than one kind)
 * is left out instead of guessed. Sleep reads never count: the caller passes their ids, worked out
 * once from the shelf's own series groups.
 */

/** measured books before the page says anything about slow and fast */
export const NEED_BOOKS = 12
/** measured books in a kind, and outside it, before it can be named */
export const NEED_KIND = 5
/** finished books in both years, and for each part of the comparison */
export const NEED_YEAR = 8
const SLOW_AT = 0.75
const FAST_AT = 1.25
/** how far a kind's pace, as shown, must be from the "Your usual" shown next to it, in % */
const APART = 15
const MOST = 2 / 3
const SAME_BOOKS = 0.7
const NEED_RATINGS = 3

const isDay = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000

const median = (values: readonly number[]): number => {
  const v = [...values].sort((a, b) => a - b)
  const mid = v.length >> 1
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2
}
const mean = (values: readonly number[]) => values.reduce((s, x) => s + x, 0) / values.length

// ---- how long each book took -------------------------------------------------------------------

/**
 * Each finish (up to `today`) with a known start, and its days, both included. The start is her last
 * start day after the finish before it. Without one it is the first day of the reading log, but only
 * when the log covers the book: a log that begins halfway says nothing about the start.
 */
export function timedFinishes(b: Book, today = localDay()): Array<{ day: string; days: number }> {
  const ends = [...new Set((b.finished ?? []).filter((d) => isDay(d) && d <= today))].sort()
  if (!ends.length) return []
  const starts = (b.started ?? []).filter(isDay).sort()
  const log = Object.entries(b.readingLog ?? {})
    .filter(([d, share]) => isDay(d) && share > 0)
    .sort(([a], [c]) => (a < c ? -1 : 1))
  const out: Array<{ day: string; days: number }> = []
  ends.forEach((end, i) => {
    const after = ends[i - 1] ?? ''
    let start = starts.filter((s) => s > after && s <= end).at(-1)
    if (!start) {
      const mine = log.filter(([d]) => d > after && d <= end)
      if (mine.reduce((sum, [, share]) => sum + share, 0) >= 0.9) start = mine[0][0]
    }
    if (start) out.push({ day: end, days: dayNumber(end) - dayNumber(start) + 1 })
  })
  return out
}

/** A finished book with a length and a known start. */
export interface Measured {
  book: Book
  pages: number
  /** pages a day from start to finish; a book read more often counts once, with its middle pace */
  pace: number
  /** its days from start to finish, the same way */
  days: number
  last: string
}

const counts = (b: Book, sleep: ReadonlySet<string>) => !b.wish && !sleep.has(b.id)

export function measuredBooks(books: readonly Book[], sleep: ReadonlySet<string>, today = localDay()): Measured[] {
  const out: Measured[] = []
  for (const book of books) {
    if (!counts(book, sleep)) continue
    const pages = bookPages(book)
    if (!(pages > 0)) continue
    const timed = timedFinishes(book, today)
    if (!timed.length) continue
    const days = median(timed.map((t) => t.days))
    out.push({ book, pages, pace: median(timed.map((t) => pages / t.days)), days, last: timed.at(-1)!.day })
  }
  return out
}

// ---- which finished books can be used ----------------------------------------------------------

/** A start date to say yes to: the first day of this reading in her calendar. */
export interface StartSuggestion {
  day: string
  /** how much was already read by then, 0..1, when that is a real part: she began earlier */
  before?: number
}

/**
 * The first day a finished book without a start date stands in her reading log, for its last finish
 * (Hanna, 31 December 2026). Only a suggestion, never filled in by itself: the log began in November
 * 2026, so a book may have been begun before it. The day she finished says nothing about the start.
 */
export function suggestedStart(b: Book, today = localDay()): StartSuggestion | undefined {
  const ends = [...new Set((b.finished ?? []).filter((d) => isDay(d) && d <= today))].sort()
  const end = ends.at(-1)
  if (!end) return undefined
  const after = ends.at(-2) ?? ''
  const log = Object.entries(b.readingLog ?? {}).filter(([d, share]) => isDay(d) && share > 0 && d > after && d <= end)
  const day = log.map(([d]) => d).sort()[0]
  if (!day || day === end) return undefined
  const before = b.status === 'read' ? (b.progress ?? 0) - log.reduce((sum, [, share]) => sum + share, 0) : 0
  return before > 0.1 ? { day, before } : { day }
}

/** Her yes to a suggested start, and taking it back. */
export const addStart = (day: string) => (b: Book): Partial<Book> => (b.started?.includes(day) ? {} : { started: [...(b.started ?? []), day].sort() })
export const dropStart = (day: string) => (b: Book): Partial<Book> => {
  const left = (b.started ?? []).filter((d) => d !== day)
  return { started: left.length ? left : undefined }
}

/** A finished book the page can't use yet, and what it is missing, in words. */
export interface Unusable {
  book: Book
  lacks: string[]
  /** its last known finish */
  last?: string
  suggest?: StartSuggestion
}

export interface Usable {
  /** every finished book: usable + missing + sleep */
  finished: number
  usable: number
  sleep: number
  /** the latest finished first, then those without a finish date by title */
  missing: Unusable[]
}

export const NO_PAGES = 'No page count'
const NO_START = 'No start date'

function lacksOf(b: Book, today: string): string[] {
  const out: string[] = []
  if (!timedFinishes(b, today).length) {
    const ends = (b.finished ?? []).filter(isDay)
    const past = ends.some((d) => d <= today)
    const starts = (b.started ?? []).some(isDay)
    // a start after the last finish is a slip, unless she is reading the book again now
    if (starts && past && b.status === 'read') out.push('Start date is after the finish date')
    else if (!starts || past) out.push(NO_START)
    if (!past) out.push(ends.length ? 'Finish date is in the future' : 'No finish date')
  }
  if (!(bookPages(b) > 0)) out.push(NO_PAGES)
  return out
}

export const latestFirst = (a: Unusable, b: Unusable) => (b.last ?? '').localeCompare(a.last ?? '') || a.book.title.localeCompare(b.book.title)

/** Her finished books, sorted into what the page can use, sleep reads, and what is missing something. */
export function usableBooks(books: readonly Book[], sleep: ReadonlySet<string>, today = localDay()): Usable {
  const out: Usable = { finished: 0, usable: 0, sleep: 0, missing: [] }
  for (const book of books) {
    const ends = (book.finished ?? []).filter(isDay)
    if (book.wish || (!timesRead(book) && !ends.length)) continue
    out.finished++
    if (sleep.has(book.id)) {
      out.sleep++
      continue
    }
    const lacks = lacksOf(book, today)
    if (lacks.length)
      out.missing.push({
        book,
        lacks,
        last: ends.filter((d) => d <= today).sort().at(-1),
        suggest: lacks.includes(NO_START) ? suggestedStart(book, today) : undefined,
      })
    else out.usable++
  }
  out.missing.sort(latestFirst)
  return out
}

/** "You finished 60 books. 5 can be used, 40 are missing something, and 15 are sleep reads." */
export function usableLine({ finished, usable, sleep, missing }: Usable): string {
  const parts = [
    `${usable} can be used`,
    ...(missing.length ? [`${missing.length} ${missing.length === 1 ? 'is' : 'are'} missing something`] : []),
    ...(sleep ? [`${sleep} ${sleep === 1 ? 'is a sleep read' : 'are sleep reads'}`] : []),
  ]
  const list = parts.length < 3 ? parts.join(' and ') : `${parts[0]}, ${parts[1]}, and ${parts[2]}`
  return `You finished ${finished} ${finished === 1 ? 'book' : 'books'}. ${list}.`
}

// ---- kinds of books ------------------------------------------------------------------------------

export interface KindName {
  id: string
  /** on its bar: "Long books", "Mystery" */
  label: string
  /** "450+ pages", and how it is read out */
  note?: string
  noteSpoken?: string
  /** in a sentence: "long books", "mysteries" */
  many: string
  /** "a long book", "a mystery" */
  one: string
}

const GENRE_WORDS: Record<string, [many: string, one: string]> = {
  mystery: ['mysteries', 'a mystery'],
  thriller: ['thrillers', 'a thriller'],
  classics: ['classics', 'a classic'],
  romance: ['romances', 'a romance'],
  biography: ['biographies', 'a biography'],
  'graphic novel': ['graphic novels', 'a graphic novel'],
  "children's": ["children's books", "a children's book"],
  'historical fiction': ['historical novels', 'a historical novel'],
  dystopian: ['dystopian books', 'a dystopian book'],
}

const article = (word: string) => (/^[aeiou]/i.test(word) ? 'an' : 'a')

function genreKind(genre: string): KindName {
  const key = genre.toLowerCase()
  const words = GENRE_WORDS[key]
  // the app's own genres in small letters; hers as she wrote them
  const bare = genre.replace(/\s+books?$/i, '')
  const name = /^[A-Z][^A-Z]*$/.test(bare) ? bare.toLowerCase() : bare
  return { id: `genre:${key}`, label: genre, many: words?.[0] ?? `${name} books`, one: words?.[1] ?? `${article(name)} ${name} book` }
}

const LENGTHS = {
  short: { id: 'length:short', label: 'Short books', note: `under ${SHORT_UNDER} pages`, noteSpoken: `under ${SHORT_UNDER} pages`, many: 'short books', one: 'a short book' },
  medium: {
    id: 'length:medium',
    label: 'Medium length',
    note: `${SHORT_UNDER} to ${LONG_FROM - 1} pages`,
    noteSpoken: `${SHORT_UNDER} to ${LONG_FROM - 1} pages`,
    many: 'books of medium length',
    one: 'a book of medium length',
  },
  long: { id: 'length:long', label: 'Long books', note: `${LONG_FROM}+ pages`, noteSpoken: `${LONG_FROM} or more pages`, many: 'long books', one: 'a long book' },
} satisfies Record<string, KindName>

const FORMATS = {
  paper: { id: 'format:paper', label: 'Paper books', many: 'paper books', one: 'a paper book' },
  ebook: { id: 'format:ebook', label: 'E-books', many: 'e-books', one: 'an e-book' },
  audio: { id: 'format:audio', label: 'Audiobooks', many: 'audiobooks', one: 'an audiobook' },
} satisfies Record<string, KindName>

/** How she read it, when every copy she has is of one kind; a book on paper and on Storytel could be either. */
export function formatKind(b: Book): KindName | undefined {
  const formats = formatsOf(b).filter((f) => f !== 'other')
  if (!formats.length) return undefined
  if (formats.every((f) => PHYSICAL_FORMATS.includes(f))) return FORMATS.paper
  if (formats.every((f) => EBOOK_FORMATS.includes(f))) return FORMATS.ebook
  if (formats.every((f) => AUDIO_FORMATS.includes(f))) return FORMATS.audio
  return undefined
}

const firstGenre = (b: Book) => b.genres?.find((g) => g.trim())?.trim()

/** The kinds a book belongs to: its length, first genre, format and language, as far as they are known. */
export function kindsOf(b: Book): KindName[] {
  const pages = bookPages(b)
  const genre = firstGenre(b)
  const format = formatKind(b)
  const language = b.language ? languageName(b.language) : undefined
  return [
    ...(pages > 0 ? [pages < SHORT_UNDER ? LENGTHS.short : pages < LONG_FROM ? LENGTHS.medium : LENGTHS.long] : []),
    ...(genre ? [genreKind(genre)] : []),
    ...(format ? [format] : []),
    ...(language ? [{ id: `language:${b.language}`, label: `${language} books`, many: `${language} books`, one: `${article(language)} ${language} book` }] : []),
  ]
}

export interface Kind extends KindName {
  books: Measured[]
  /** pages a day, the middle one of its books */
  pace: number
  /** its pace against that of all the other books: 0.6 = 40% slower */
  ratio: number
  /** a book of this kind takes more days than the others do */
  longer: boolean
  /** the days most of her other books take */
  restDays: number
  stars?: number
}

/** Average stars of the rated books, with enough ratings to say it. */
function stars(books: readonly Measured[]): number | undefined {
  const rated = books.map((m) => m.book.rating).filter((r): r is number => typeof r === 'number' && r > 0)
  return rated.length >= NEED_RATINGS ? mean(rated) : undefined
}

/** A pace as it is shown, never 0. */
export const paceShown = (pace: number) => Math.max(1, Math.round(pace))

export interface Reader {
  measured: Measured[]
  /** all measured books together, pages a day */
  usual: number
  /** at most two of each, the clearest first; empty with too few books */
  slow: Kind[]
  fast: Kind[]
  /** enough kinds to compare, and all of them close together */
  even: boolean
}

export function readerOf(books: readonly Book[], sleep: ReadonlySet<string>, today = localDay()): Reader {
  const measured = measuredBooks(books, sleep, today)
  const usual = measured.length ? median(measured.map((m) => m.pace)) : 0
  const none: Reader = { measured, usual, slow: [], fast: [], even: false }
  if (measured.length < NEED_BOOKS) return none
  const groups = new Map<string, { name: KindName; books: Measured[] }>()
  for (const m of measured)
    for (const name of kindsOf(m.book)) {
      const g = groups.get(name.id)
      if (g) g.books.push(m)
      else groups.set(name.id, { name, books: [m] })
    }
  const slow: Kind[] = []
  const fast: Kind[] = []
  let compared = 0
  let apart = 0
  for (const { name, books: mine } of groups.values()) {
    if (mine.length < NEED_KIND || measured.length - mine.length < NEED_KIND) continue
    compared++
    const inside = new Set(mine)
    const others = measured.filter((m) => !inside.has(m))
    const pace = median(mine.map((m) => m.pace))
    const rest = median(others.map((m) => m.pace))
    const ratio = pace / rest
    const days = median(mine.map((m) => m.days))
    const restDays = median(others.map((m) => m.days))
    const kind: Kind = { ...name, books: mine, pace, ratio, longer: days > restDays, restDays, stars: stars(mine) }
    if (ratio <= SLOW_AT || ratio >= FAST_AT) apart++
    const most = (hit: (p: number) => boolean) => mine.filter((m) => hit(m.pace)).length >= mine.length * MOST
    // the numbers on the page say it too: a bar about as long as "Your usual" shows nothing
    const shown = (paceShown(pace) - paceShown(usual)) * 100
    const far = paceShown(usual) * APART
    // and so do the days: long books that take longer don't "fly by", short ones done sooner aren't slow
    if (ratio <= SLOW_AT && most((p) => p < rest) && shown <= -far && days >= restDays) slow.push(kind)
    if (ratio >= FAST_AT && most((p) => p > rest) && shown >= far && days <= restDays) fast.push(kind)
  }
  // the same books under two names (long books that are all fantasy): the length says it best
  const order = ['length', 'genre', 'format', 'language']
  const tie = (a: Kind, b: Kind) => b.books.length - a.books.length || order.indexOf(a.id.split(':')[0]) - order.indexOf(b.id.split(':')[0]) || a.id.localeCompare(b.id)
  slow.sort((a, b) => a.ratio - b.ratio || tie(a, b))
  fast.sort((a, b) => b.ratio - a.ratio || tie(a, b))
  return { ...none, slow: clearest(slow), fast: clearest(fast), even: compared >= 2 && apart === 0 }
}

/** The first two that are findings of their own: a kind mostly made of a shown kind's books is left out. */
function clearest(kinds: readonly Kind[]): Kind[] {
  const out: Kind[] = []
  for (const k of kinds) {
    if (out.length === 2) break
    if (out.some((o) => k.books.filter((m) => o.books.includes(m)).length >= k.books.length * SAME_BOOKS)) continue
    out.push(k)
  }
  return out
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** The one sentence at the top. */
export function readerLine({ slow, fast, even }: Pick<Reader, 'slow' | 'fast' | 'even'>): string {
  if (slow.length && fast.length) return `You take your time with ${slow[0].many}, and ${fast[0].many} fly by.`
  if (slow.length) return `You take your time with ${slow[0].many}.`
  if (fast.length) return `${capital(fast[0].many)} fly by for you.`
  return even ? 'You read all kinds of books at about the same pace.' : 'No kind of book stands out yet. Every book you finish tells a little more.'
}

/** An average in halves, as her stars are: 4.4 → "4½". */
export function halfStars(n: number): string {
  const r = Math.round(n * 2) / 2
  return `${Math.floor(r)}${r % 1 ? '½' : ''}`
}

/** "Slow doesn't mean less fun …": only when she rated these books well, and no lower than the rest. */
export function slowStarsLine(r: Pick<Reader, 'measured' | 'slow'>): string | undefined {
  const mine = new Set(r.slow.flatMap((k) => k.books))
  const these = stars([...mine])
  const rest = stars(r.measured.filter((m) => !mine.has(m)))
  if (these === undefined || rest === undefined || these < rest || these < 3.5) return undefined
  return `Slow doesn’t mean less fun: you gave these ${halfStars(these)} stars on average.`
}

/** Up to four books of a kind, the latest finished first. */
export const kindCovers = (k: Kind): Book[] => [...k.books].sort((a, b) => (a.last < b.last ? 1 : a.last > b.last ? -1 : 0)).slice(0, 4).map((m) => m.book)

// ---- the hint before a slow kind of book -------------------------------------------------------

/** "3 days", or whole weeks from 14 days on. */
export function timeText(days: number): string {
  const d = Math.max(1, Math.round(days))
  if (d < 14) return d === 1 ? '1 day' : `${d} days`
  return `${Math.round(d / 7)} weeks`
}

/** The hint's text for a want-to-read book of a kind that is slow now, or null. */
export function slowHint(book: Book, books: readonly Book[], sleep: ReadonlySet<string>, today = localDay()): string | null {
  if (book.status !== 'want' || !counts(book, sleep)) return null
  const mine = new Set(kindsOf(book).map((k) => k.id))
  const kind = readerOf(books, sleep, today).slow.find((k) => mine.has(k.id))
  if (!kind) return null
  const pages = bookPages(book)
  const takes = kind.longer ? `${capital(kind.many)} take you a little longer` : `You read ${kind.many} a little more slowly`
  // a thin book of a slow kind may still be done sooner than most: naming its days would contradict the sentence
  const days = pages / kind.pace
  const time = pages > 0 && Math.round(days) >= kind.restDays ? `: this one maybe ${timeText(days)}` : ''
  const love = kind.stars !== undefined && kind.stars >= 4 ? ` You often love them, with ${halfStars(kind.stars)} stars on average.` : ''
  return `${takes}${time}.${love}`
}

// ---- this year next to last year ---------------------------------------------------------------

export interface YearPart {
  id: 'length' | 'days' | 'listen' | 'authors'
  title: string
  /** what the numbers are */
  line: string
  then: number
  now: number
  unit?: '%'
}

export interface YearsSide {
  /** both years up to this day: "30 December" */
  upTo: string
  /** the later of the two years */
  year: number
  /** the last two whole years, as long as this year can't be compared with last year yet */
  whole?: boolean
  /** different books finished up to that day */
  now: number
  then: number
  /** both years have enough books; the parts and the genre line are only then filled in */
  enough: boolean
  parts: YearPart[]
  genres?: string
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** `past`: more and less for two years that are over */
const PART_WORDS: Record<YearPart['id'], { line: string; more: string; less: string; same: string; past?: [more: string, less: string] }> = {
  length: { line: 'Pages in a book, on average', more: 'Your books got longer', less: 'Your books got shorter', same: 'Book length: about the same' },
  days: { line: 'Days from start to finish, for most books', more: 'You take more time for a book', less: 'You finish them sooner', same: 'Time for a book: about the same', past: ['You took more time for a book', 'You finished them sooner'] },
  listen: { line: 'Books you listened to', more: 'You listen more', less: 'You listen less', same: 'Listening: about the same', past: ['You listened more', 'You listened less'] },
  authors: { line: 'Authors you read for the first time', more: 'More new authors', less: 'Fewer new authors', same: 'New authors: about the same' },
}

/** Worked out from the numbers as they are shown, so the title never says more than the bars do. */
function part(id: YearPart['id'], then: number, now: number, whole: boolean): YearPart {
  const w = PART_WORDS[id]
  const [more, less] = (whole && w.past) || [w.more, w.less]
  const by = now - then
  // a share changes in points; one author more or less is chance
  const same = id === 'listen' ? Math.abs(by) < 10 : Math.abs(by) <= then * 0.15 || (id === 'authors' && Math.abs(by) < 2)
  return { id, title: same ? w.same : by > 0 ? more : less, line: w.line, then, now, ...(id === 'listen' && { unit: '%' as const }) }
}

/** The genre most of these books have first, when one is clearly on top. */
function topGenre(books: readonly Book[]): { top?: string; kinds: number } {
  const n = new Map<string, { name: string; count: number }>()
  for (const b of books) {
    const g = firstGenre(b)
    if (!g) continue
    const at = n.get(g.toLowerCase()) ?? { name: g, count: 0 }
    at.count++
    n.set(g.toLowerCase(), at)
  }
  const [a, b] = [...n.values()].sort((x, y) => y.count - x.count)
  const known = [...n.values()].reduce((s, x) => s + x.count, 0)
  return { kinds: n.size, ...(known >= NEED_YEAR && a.count >= 3 && a.count > (b?.count ?? 0) && { top: a.name }) }
}

/**
 * This year next to last year, both up to today. A new year starts empty, so until that works the last
 * two whole years stand there, when they have enough books; it changes over by itself.
 */
export function yearsSide(books: readonly Book[], sleep: ReadonlySet<string>, today = localDay()): YearsSide {
  const year = Number(today.slice(0, 4))
  const current = compareYears(books, sleep, today, year, today.slice(4))
  if (current.enough) return current
  const before = compareYears(books, sleep, today, year - 1, '-12-31')
  return before.enough ? { ...before, whole: true } : current
}

/** `year` next to the year before it, both up to the day `end` ("-12-31"). */
function compareYears(books: readonly Book[], sleep: ReadonlySet<string>, today: string, year: number, end: string): YearsSide {
  const whole = year < Number(today.slice(0, 4))
  // compared as text, so 29 February needs nothing special
  const within = (y: number) => (d: string) => isDay(d) && d >= `${y}-01-01` && d <= `${y}${end}`
  const mine = books.filter((b) => counts(b, sleep))
  const finishedIn = (y: number) => mine.filter((b) => b.finished?.some(within(y)))
  const thisYear = finishedIn(year)
  const lastYear = finishedIn(year - 1)
  const out: YearsSide = {
    upTo: `${Number(end.slice(4))} ${MONTHS[Number(end.slice(1, 3)) - 1]}`,
    year,
    now: thisYear.length,
    then: lastYear.length,
    enough: thisYear.length >= NEED_YEAR && lastYear.length >= NEED_YEAR,
    parts: [],
  }
  if (!out.enough) return out

  const both = (id: YearPart['id'], of: (list: Book[], y: number) => number[], shown: (values: number[]) => number) => {
    const then = of(lastYear, year - 1)
    const now = of(thisYear, year)
    if (then.length < NEED_YEAR || now.length < NEED_YEAR) return
    const p = part(id, shown(then), shown(now), whole)
    if (p.then > 0 || p.now > 0) out.parts.push(p)
  }
  both('length', (list) => list.map(bookPages).filter((p) => p > 0), (v) => Math.round(mean(v)))
  both('days', (list, y) => list.flatMap((b) => {
    const days = timedFinishes(b, today).filter((t) => within(y)(t.day)).map((t) => t.days)
    return days.length ? [median(days)] : []
  }), (v) => Math.round(median(v)))
  both('listen', (list) => list.flatMap((b) => formatKind(b) ?? []).map((k) => (k.id === FORMATS.audio.id ? 100 : 0)), (v) => Math.round(mean(v)))

  const authors = newAuthors(books, mine, year, within)
  if (authors) out.parts.push(part('authors', authors.then, authors.now, whole))

  const then = topGenre(lastYear)
  const now = topGenre(thisYear)
  const single = then.kinds === 1 && now.kinds === 1
  if (then.top && now.top && !(single && then.top.toLowerCase() === now.top.toLowerCase()))
    out.genres = then.top.toLowerCase() === now.top.toLowerCase() ? `Most read in both years: ${now.top}.` : `Most read in ${year - 1}: ${then.top}. In ${year}: ${now.top}.`
  return out
}

/**
 * Authors whose first book she finished in each year. An author with a read she never noted the day of
 * could be older, so counts in neither. "New" last year means something only when the shelf knows what
 * she read before it: without 8 such books every author of last year would look new.
 */
function newAuthors(books: readonly Book[], mine: readonly Book[], year: number, within: (y: number) => (d: string) => boolean): { then: number; now: number } | null {
  const from = `${year - 1}-01-01`
  const first = new Map<string, string>()
  let older = 0
  const names = (b: Book) => (b.authors ?? []).map(authorNameKey).filter(Boolean)
  for (const b of books) {
    if (b.wish) continue
    const days = (b.finished ?? []).filter(isDay).sort()
    if (!timesRead(b) && !days.length) continue
    // '' = read on a day she never noted
    const day = timesRead(b) > days.length ? '' : days[0]
    if (day < from) older++
    for (const a of names(b)) if (day < (first.get(a) ?? '9')) first.set(a, day)
  }
  if (older < NEED_YEAR) return null
  const count = (y: number) => {
    const list = mine.filter((b) => names(b).length && b.finished?.some(within(y)))
    if (list.length < NEED_YEAR) return null
    return new Set(list.flatMap(names).filter((a) => within(y)(first.get(a) ?? ''))).size
  }
  const then = count(year - 1)
  const now = count(year)
  return then === null || now === null || (!then && !now) ? null : { then, now }
}
