import type { Book } from './library'
import { FORMAT_LABELS, formatsOf } from './library'
import type { BookFormat } from './library'
import { languageName } from './languages'
import { allFinishes } from './stats'
import { foldTrope, hasTrope, tropeCounts } from './tropes'
import { NO_GENRE, filterByGenre, genreOptions } from './genreFilter'
import { isSomeday, sleepShelfIds } from './someday'

/**
 * The six bookcases and the filter row above the shelf (D-0046, D-0074, D-0133: Someday).
 *
 * One pure module owns which books the shelf shows: the bookcase switch
 * (All · Read · To read · Someday · 🌙 Sleep · Digital · Wishlist), the seven filters (genre, a minimum rating, a
 * minimum spice, the year read, the language, a trope and the format), which options each
 * filter offers for a shelf, and the line that says what is on. Nothing here is
 * saved: the page holds the state and a reload starts fresh.
 */

export type BookcaseId = 'all' | 'read' | 'want' | 'someday' | 'sleep' | 'digital' | 'wish'

const NO_SLEEP: ReadonlySet<string> = new Set()

export const BOOKCASES: Array<{ id: BookcaseId; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'read', label: 'Read' },
  { id: 'want', label: 'To read' },
  { id: 'someday', label: 'Someday' },
  { id: 'sleep', label: '🌙 Sleep' },
  { id: 'digital', label: 'Digital' },
  { id: 'wish', label: 'Wishlist' },
]

/**
 * The bookcases in the switcher (T-0259, Hanna 24 December 2026): Someday is a part of To read now,
 * so it leaves the switch; the book list PDF still offers it on its own (BOOKCASES).
 */
export const SWITCHER_BOOKCASES = BOOKCASES.filter((b) => b.id !== 'someday')

/** The formats that make a book digital: an e-book or an audiobook, however she has it. */
export const DIGITAL_FORMATS: readonly BookFormat[] = ['ebook', 'audiobook', 'storytel', 'storytel-read']

/**
 * Is this book in that bookcase? A book can be in two (Digital and one of the others).
 *
 * This is also the **only** gate between her wishlist and her shelf (D-0074 §2): a wish is
 * in the Wishlist bookcase and in no other, and nothing she owns is ever in Wishlist. So
 * even a page that hands the whole library to the shelf cannot put a wish among her books.
 */
export function inBookcase(book: Book, bookcase: BookcaseId, sleep: ReadonlySet<string> = NO_SLEEP, guest?: string): boolean {
  if (bookcase === 'wish') return !!book.wish
  if (book.wish) return false
  // the sleep shelf (Hanna, 3 December 2026) has every sleep read (`sleep`: their ids, from
  // sleepShelfIds); from 4 December 2026 (Hanna) a sleep read is there and in no other bookcase,
  // also the one she is listening to and the ones she has read
  // from 24 December 2026 (Hanna, T-0259) the waiting ones stand on the moonlit shelf of To read:
  // the Sleep bookcase keeps the sleep reads she is listening to or has read
  if (bookcase === 'sleep') return sleep.has(book.id) && book.status !== 'want'
  if (sleep.has(book.id)) return false
  // a book on Someday (D-0133) is on the Someday bookcase and in no other
  // a let-go book (T-0192) rests in the ☁️ Let go cloud, off the bookcase; it stays on Someday
  // the Someday book of the month (T-0198) is a guest on the pile while its month runs: on To read
  // (and All), not on Someday; it stays a Someday book by rule, so the pile cap never counts it
  const isGuest = guest !== undefined && book.id === guest
  if (bookcase === 'someday') return isSomeday(book) && !book.someday?.letGo && !isGuest
  if (isSomeday(book) && !isGuest) return false
  switch (bookcase) {
    case 'all':
      return true
    case 'read':
      return book.status === 'read'
    case 'want':
      return book.status === 'want'
    case 'digital': {
      const formats = formatsOf(book)
      return DIGITAL_FORMATS.some((f) => formats.includes(f))
    }
  }
}

/** The filter value for books with no language set. */
export const NO_LANGUAGE = '\u0000none'

export interface ShelfFilters {
  /** a genre, `NO_GENRE` for books without one, or null for all */
  genre: string | null
  /** a minimum: only books rated this or higher */
  rating: number | null
  /** a minimum: only books with this much spice or more (a book set to No spice never passes) */
  spice: number | null
  /** only books with a finish day in this year */
  year: number | null
  /** a language code, `NO_LANGUAGE`, or null for all */
  language: string | null
  /** a trope, compared folded (D-0042) */
  trope: string | null
  /** only books she has in one of these formats (Hanna, 2 Dec): one or several, joined by commas */
  format?: string | null
}

export const NO_FILTERS: ShelfFilters = {
  genre: null,
  rating: null,
  spice: null,
  year: null,
  language: null,
  trope: null,
  format: null,
}

export interface ShelfView {
  bookcase: BookcaseId
  filters: ShelfFilters
}

export const START_VIEW: ShelfView = { bookcase: 'all', filters: NO_FILTERS }

/** The minimums the Rating filter offers, lowest first. */
export const RATING_STEPS = [3, 3.5, 4, 4.5, 5]
/** The minimums the Spice filter offers, lowest first. */
export const SPICE_STEPS = [1, 2, 3, 4, 5]

/** The years a book was finished in (from its finish days), each once. */
export function yearsFinished(book: Book): number[] {
  const years = new Set<number>()
  for (const day of book.finished ?? []) if (day) years.add(Number(day.slice(0, 4)))
  return [...years]
}

/** One filter's choices in the row. */
export interface FilterOption {
  value: string
  label: string
}

export interface FilterOptions {
  genre: FilterOption[]
  rating: FilterOption[]
  spice: FilterOption[]
  year: FilterOption[]
  language: FilterOption[]
  trope: FilterOption[]
  format: FilterOption[]
}

const stars = (n: number) => (Number.isInteger(n) ? `★${n}` : `★${Math.floor(n)}½`)

/**
 * What each filter offers for this shelf. A filter the **whole shelf** has
 * nothing for comes back empty and is not shown; the options never depend on
 * the chosen bookcase, so picking one never makes a chosen filter vanish.
 */
export function filterOptions(books: Book[]): FilterOptions {
  // a shelf where no book has a genre offers only "No genre", which narrows nothing: no filter
  const allGenres = genreOptions(books)
  const genres = allGenres.some((g) => g.value !== NO_GENRE) ? allGenres : []
  const genre = genres.length ? [{ value: '', label: 'All genres' }, ...genres.map((g) => ({ value: g.value, label: `${g.label} (${g.count})` }))] : []

  const anyRating = books.some((b) => typeof b.rating === 'number' && b.rating > 0)
  const rating = anyRating
    ? [{ value: '', label: 'Any rating' }, ...RATING_STEPS.map((n) => ({ value: String(n), label: n === 5 ? stars(5) : `${stars(n)} and up` }))]
    : []

  const anySpice = books.some((b) => typeof b.spice === 'number' && b.spice > 0)
  const spice = anySpice
    ? [{ value: '', label: 'Any spice' }, ...SPICE_STEPS.map((n) => ({ value: String(n), label: n === 5 ? '🌶5' : `🌶${n} and up` }))]
    : []

  const yearCounts = new Map<number, number>()
  for (const f of allFinishes(books)) {
    if (!f.day) continue
    const y = Number(f.day.slice(0, 4))
    yearCounts.set(y, (yearCounts.get(y) ?? 0) + 1)
  }
  const year = yearCounts.size
    ? [
        { value: '', label: 'Any year' },
        ...[...yearCounts.keys()].sort((a, b) => b - a).map((y) => ({ value: String(y), label: `${y} (${yearCounts.get(y)})` })),
      ]
    : []

  const langCounts = new Map<string, number>()
  let noLang = 0
  for (const b of books) {
    if (b.language) langCounts.set(b.language, (langCounts.get(b.language) ?? 0) + 1)
    else noLang++
  }
  const language = langCounts.size
    ? [
        { value: '', label: 'Any language' },
        ...[...langCounts]
          .sort(([a, ca], [b, cb]) => cb - ca || languageName(a).localeCompare(languageName(b)))
          .map(([code, count]) => ({ value: code, label: `${languageName(code)} (${count})` })),
        ...(noLang ? [{ value: NO_LANGUAGE, label: `No language (${noLang})` }] : []),
      ]
    : []

  const tropes = tropeCounts(books)
  const trope = tropes.length ? [{ value: '', label: 'Any trope' }, ...tropes.map((t) => ({ value: t.name, label: `${t.name} (${t.count})` }))] : []

  // the formats on the shelf, in the usual order; a shelf with one format or none has nothing to narrow
  const formatCounts = new Map<BookFormat, number>()
  for (const b of books) for (const f of formatsOf(b)) formatCounts.set(f, (formatCounts.get(f) ?? 0) + 1)
  const format =
    formatCounts.size > 1
      ? [
          { value: '', label: 'Any format' },
          ...(Object.keys(FORMAT_LABELS) as BookFormat[])
            .filter((f) => formatCounts.has(f))
            .map((f) => ({ value: f, label: `${FORMAT_LABELS[f]} (${formatCounts.get(f)})` })),
        ]
      : []

  return { genre, rating, spice, year, language, trope, format }
}

/** A filter whose value the shelf no longer offers counts as "any" (D-0046 §9). */
export function cleanFilters(filters: ShelfFilters, options: FilterOptions): ShelfFilters {
  const keep = <T extends string | number>(value: T | null, list: FilterOption[]): T | null =>
    value !== null && list.some((o) => o.value !== '' && o.value === String(value)) ? value : null
  return {
    genre: keep(filters.genre, options.genre),
    rating: keep(filters.rating, options.rating),
    spice: keep(filters.spice, options.spice),
    year: keep(filters.year, options.year),
    language: keep(filters.language, options.language),
    trope: keep(filters.trope, options.trope),
    format: keepFormats(filters.format ?? null, options.format),
  }
}

/** Does this book pass every filter that is set? A minimum never passes a book with no value. */
export function passesFilters(book: Book, filters: ShelfFilters): boolean {
  if (filters.genre) {
    if (filters.genre === NO_GENRE) {
      if (book.genres?.length) return false
    } else if (!book.genres?.includes(filters.genre)) return false
  }
  if (filters.rating !== null && !(typeof book.rating === 'number' && book.rating >= filters.rating)) return false
  if (filters.spice !== null && !(typeof book.spice === 'number' && book.spice >= filters.spice)) return false
  if (filters.year !== null && !yearsFinished(book).includes(filters.year)) return false
  if (filters.language) {
    if (filters.language === NO_LANGUAGE) {
      if (book.language) return false
    } else if (book.language !== filters.language) return false
  }
  if (filters.trope && !hasTrope(book, filters.trope)) return false
  if (filters.format) {
    const want = formatList(filters.format)
    if (want.length && !formatsOf(book).some((f) => want.includes(f))) return false
  }
  return true
}

/**
 * The books the shelf shows, in shelf order. It may be given the whole library:
 * `inBookcase` is what keeps the wishes out of the other four bookcases (D-0074 §2),
 * so the short cut below only holds while there is no wish to keep out. `guest`: the Someday book
 * of the month (T-0198), shown on the pile.
 */
export function applyView(books: Book[], view: ShelfView, guest?: string): Book[] {
  // her sleep reads, worked out from her own books (a wish never makes one)
  const sleep = sleepShelfIds(books.filter((b) => !b.wish))
  if (view.bookcase === 'all' && !isFiltered(view.filters) && !books.some((b) => b.wish || isSomeday(b) || sleep.has(b.id))) return books
  const out = books.filter((b) => inBookcase(b, view.bookcase, sleep, guest) && passesFilters(b, view.filters))
  return view.bookcase === 'sleep' ? byLastListened(out) : out
}

/** The last day she listened to a book (its newest reading-log day), or '' when never. */
export function lastListened(b: Book): string {
  let last = ''
  for (const [day, amount] of Object.entries(b.readingLog ?? {})) if (amount > 0 && day > last) last = day
  return last
}

/**
 * The Sleep bookcase's order (Hanna, 3 December 2026, (27)): last listened first, whatever
 * arrangement the shelf has; books never listened to keep their shelf order, at the end.
 */
export function byLastListened(books: readonly Book[]): Book[] {
  const last = new Map(books.map((b) => [b.id, lastListened(b)]))
  return [...books].sort((a, b) => last.get(b.id)!.localeCompare(last.get(a.id)!))
}

/** Is at least one filter set? (The bookcase is not a filter: Clear leaves it alone.) */
export const isFiltered = (filters: ShelfFilters): boolean => Object.values(filters).some((v) => v !== null && v !== undefined)

/** Clears the filters and keeps the bookcase (D-0046 §5). */
export const clearFilters = (view: ShelfView): ShelfView => ({ bookcase: view.bookcase, filters: NO_FILTERS })

/**
 * What is on, for the count line: the bookcase (left out when it is All), then
 * each set filter's chosen option, in the row's order. Empty when nothing is on.
 */
export function viewSummary(view: ShelfView, options: FilterOptions): string[] {
  const out: string[] = []
  if (view.bookcase !== 'all') out.push(BOOKCASES.find((b) => b.id === view.bookcase)!.label)
  const pick = (value: string | number | null, list: FilterOption[]) => {
    if (value === null) return
    const found = list.find((o) => o.value === String(value))
    if (found) out.push(found.label.replace(/ \(\d+\)$/, ''))
  }
  pick(view.filters.genre, options.genre)
  pick(view.filters.rating, options.rating)
  pick(view.filters.spice, options.spice)
  pick(view.filters.year, options.year)
  pick(view.filters.language, options.language)
  if (view.filters.format) {
    const labels = formatList(view.filters.format).map((f) => options.format.find((o) => o.value === f)?.label.replace(/ \(\d+\)$/, '')).filter(Boolean)
    if (labels.length) out.push(labels.join(' + '))
  }
  // a trope is stored in its shelf spelling, which is the option's own value
  if (view.filters.trope) {
    const want = foldTrope(view.filters.trope)
    const found = options.trope.find((o) => o.value && foldTrope(o.value) === want)
    out.push((found?.label ?? view.filters.trope).replace(/ \(\d+\)$/, ''))
  }
  return out
}

/**
 * Is the shelf in its digital look (CD/E-READER TAKE 2, Hanna, 2 Dec)? On the Digital bookcase, and
 * whenever the filter shows only digital formats (an e-book, an audiobook or Storytel), e-books
 * stand as e-readers and audiobooks as CD cases; everywhere else they are drawn as paper books.
 */
export function digitalView(view: ShelfView): boolean {
  if (view.bookcase === 'digital') return true
  const format = view.filters.format
  const list = format ? formatList(format) : []
  return list.length > 0 && list.every((f) => DIGITAL_FORMATS.includes(f))
}

// re-exported so everything that narrows the shelf comes from one module
export { NO_GENRE, filterByGenre }

/** The formats in a format filter ("ebook,storytel"), known ones only, each once. */
export function formatList(value: string | null | undefined): BookFormat[] {
  if (!value) return []
  const known = new Set(Object.keys(FORMAT_LABELS))
  return [...new Set(value.split(','))].filter((f): f is BookFormat => known.has(f))
}

/** Toggles one format in a format filter; null when none is left (Hanna, 2 Dec: several at once). */
export function toggleFormat(value: string | null | undefined, f: BookFormat): string | null {
  const now = formatList(value)
  const next = now.includes(f) ? now.filter((x) => x !== f) : [...now, f]
  return next.length ? next.join(',') : null
}

/** A format filter with only the formats the shelf still offers (D-0046 §9). */
function keepFormats(value: string | null, list: FilterOption[]): string | null {
  const kept = formatList(value).filter((f) => list.some((o) => o.value === f))
  return kept.length ? kept.join(',') : null
}
