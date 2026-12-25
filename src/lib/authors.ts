import type { Book } from './library'
import { timesRead } from './library'
import { detectSeries } from './series'
import { isSomeday } from './someday'
import type { SeriesRow } from './seriesPage'

/**
 * Author pages (T-0260, Hanna 24 Dec 2026): every author on her shelf, one page each, worked out
 * from her own books only (not the wishlist). No outside lookup, nothing saved.
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * The key of an author name, so one author is one page: accents off, lower case, dots, commas and
 * apostrophes removed, hyphens to a space, spaces collapsed, then single letters in a row joined.
 * "J. K. Wren", "J.K. Wren", "JK Wren" and "jk wren" are all "jk wren". "M. Holt" and "Mira Holt"
 * stay apart, as do "Holt, Mira" and "Mira Holt": they may be different people.
 */
export function authorNameKey(name: string): string {
  const words = plain(name)
    .replace(/[.,'‘’`]/g, '')
    .replace(/[-‐-—]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
  const out: string[] = []
  let run = ''
  for (const w of words) {
    if (w.length === 1) {
      run += w
      continue
    }
    if (run) out.push(run)
    run = ''
    out.push(w)
  }
  if (run) out.push(run)
  return out.join(' ')
}

/** How "written out" a spelling is: its capitals and dots ("J. K. Wren" over "jk wren"). */
const fullness = (name: string) => (name.match(/[A-ZÀ-Þ.]/g) ?? []).length

export interface Author {
  key: string
  /** the spelling on most of her books (at a tie the fuller written one, then A–Z) */
  name: string
  /** her books by this author, on the shelf (no wishes) */
  books: Book[]
  /** books finished at least once */
  read: number
  /** the average of her stars on the read books she rated, or undefined */
  rating?: number
}

/** A book counts as read once she finished it at least once. */
const isRead = (b: Book) => timesRead(b) > 0

/** Every author on her shelf with their books, worked out once per shelf. */
export function allAuthors(books: readonly Book[]): Author[] {
  const byKey = new Map<string, { books: Book[]; spellings: Map<string, number> }>()
  for (const b of books) {
    if (b.wish) continue
    const seen = new Set<string>()
    for (const raw of b.authors ?? []) {
      const name = raw.trim()
      const key = authorNameKey(name)
      if (!key || seen.has(key)) continue
      seen.add(key)
      const a = byKey.get(key) ?? { books: [] as Book[], spellings: new Map<string, number>() }
      a.books.push(b)
      a.spellings.set(name, (a.spellings.get(name) ?? 0) + 1)
      byKey.set(key, a)
    }
  }
  const out: Author[] = []
  for (const [key, a] of byKey) {
    const name = [...a.spellings].sort((x, y) => y[1] - x[1] || fullness(y[0]) - fullness(x[0]) || x[0].localeCompare(y[0]))[0][0]
    const readBooks = a.books.filter(isRead)
    const rating = averageStars(readBooks)
    out.push({ key, name, books: a.books, read: readBooks.length, rating })
  }
  return sortAuthors(out)
}

/** The average stars of the rated books, rounded once to one decimal (3.55 → 3.6); undefined when none is rated. */
export function averageStars(books: readonly Book[]): number | undefined {
  const rated = books.filter((b) => typeof b.rating === 'number' && b.rating > 0)
  return rated.length ? Math.round((rated.reduce((t, b) => t + b.rating!, 0) / rated.length) * 10) / 10 : undefined
}

/** The surname: the last word of the shown name. */
const surname = (name: string) => plain(name).trim().split(/\s+/).at(-1) ?? ''

/** Most read first, then most books on her shelf, then surname A–Z, then the full name. */
export function sortAuthors(list: readonly Author[]): Author[] {
  return [...list].sort(
    (a, b) => b.read - a.read || b.books.length - a.books.length || surname(a.name).localeCompare(surname(b.name)) || a.name.localeCompare(b.name),
  )
}

/** Search: the query matches the start of any word of the name, accents and case ignored. */
export function matchesAuthor(name: string, query: string): boolean {
  const q = plain(query).trim().replace(/\s+/g, ' ')
  if (!q) return true
  const words = ` ${plain(name).replace(/[-‐-—]/g, ' ').replace(/\s+/g, ' ').trim()}`
  return words.includes(` ${q}`)
}

/** "1,842" */
export const thousands = (n: number) => n.toLocaleString('en')
/** "Mar 2021" */
export const monthYear = (day: string) => `${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`
/** "12 Dec 2026" */
export const fullDay = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`
/** Stars as stored, in halves: "4½", "5", "½" */
export function starsText(rating: number): string {
  const whole = Math.floor(rating)
  const half = rating - whole >= 0.5
  return `${whole || (half ? '' : '0')}${half ? '½' : ''}`
}

const finishes = (b: Book) => (b.finished ?? []).filter((d) => /^\d{4}-\d{2}-\d{2}/.test(d))

export interface AuthorNumbers {
  read: number
  pages: number
  /** the average of her rated read books, one decimal; undefined when none is rated */
  average?: number
  rated: number
  first?: string
  latest?: string
}

/** Her numbers for an author: read books (once each), their pages, average stars, first and latest finish. */
export function authorNumbers(author: Pick<Author, 'books'>): AuthorNumbers {
  const read = author.books.filter(isRead)
  const pages = read.reduce((t, b) => t + (b.pages && b.pages > 0 ? b.pages : 0), 0)
  const rated = read.filter((b) => typeof b.rating === 'number' && b.rating > 0)
  const average = averageStars(read)
  const days = author.books.flatMap(finishes).map((d) => d.slice(0, 10)).sort()
  return { read: read.length, pages, average, rated: rated.length, first: days[0], latest: days.at(-1) }
}

export type GroupId = 'reading' | 'read' | 'dnf' | 'sleep' | 'someday' | 'pile'

export const GROUP_TITLES: Record<GroupId, string> = {
  reading: 'Reading now',
  read: 'Read',
  dnf: "Didn't finish",
  sleep: 'Sleep reads',
  someday: 'Someday',
  pile: 'On your pile',
}

const GROUP_ORDER: readonly GroupId[] = ['reading', 'read', 'dnf', 'sleep', 'someday', 'pile']

/** The first group a book fits, in the page's order. */
export function groupOf(b: Book, sleepIds: ReadonlySet<string>): GroupId {
  if (b.status === 'reading' || b.status === 'paused') return 'reading'
  if (isRead(b)) return 'read'
  if (b.status === 'dnf') return 'dnf'
  if (sleepIds.has(b.id)) return 'sleep'
  if (isSomeday(b)) return 'someday'
  return 'pile'
}

export interface BookRowInfo {
  book: Book
  series?: { name: string; index?: number }
  /** the other authors of a co-written book */
  coAuthors: string[]
  sleep: boolean
}

/**
 * Her books by an author in groups, in the page's order, empty groups left out. Read: newest
 * finish first; the others: series books in series order first, then title A–Z.
 */
export function authorGroups(
  author: Pick<Author, 'key' | 'books'>,
  shelf: readonly Book[],
  sleepIds: ReadonlySet<string>,
): Array<{ id: GroupId; title: string; rows: BookRowInfo[] }> {
  const series = detectSeries(shelf.filter((b) => !b.wish) as Book[])
  const rows = author.books.map((book) => ({
    book,
    series: series.get(book.id),
    coAuthors: (book.authors ?? []).map((n) => n.trim()).filter((n) => n && authorNameKey(n) !== author.key),
    sleep: sleepIds.has(book.id),
  }))
  const lastFinish = (b: Book) => finishes(b).sort().at(-1) ?? ''
  const bySeries = (a: BookRowInfo, b: BookRowInfo) => {
    if (a.series && !b.series) return -1
    if (!a.series && b.series) return 1
    if (a.series && b.series) {
      const s = a.series.name.localeCompare(b.series.name) || (a.series.index ?? 999) - (b.series.index ?? 999)
      if (s) return s
    }
    return a.book.title.localeCompare(b.book.title)
  }
  return GROUP_ORDER.map((id) => {
    const inGroup = rows.filter((r) => groupOf(r.book, sleepIds) === id)
    inGroup.sort(id === 'read' ? (a, b) => lastFinish(b.book).localeCompare(lastFinish(a.book)) || a.book.title.localeCompare(b.book.title) : bySeries)
    return { id, title: GROUP_TITLES[id], rows: inGroup }
  }).filter((g) => g.rows.length > 0)
}

/** The muted line of a book row: "★ 4½ · finished 12 Dec 2026 · Lantern Isles #2 · with Ada Brennan · 🌙". */
export function rowLine(r: BookRowInfo): string {
  const b = r.book
  const times = timesRead(b)
  const last = finishes(b).sort().at(-1)
  const parts = [
    isRead(b) && b.rating ? `★ ${starsText(b.rating)}` : '',
    times > 1 ? `read ${times} times` : times === 1 && last ? `finished ${fullDay(last)}` : '',
    b.status === 'reading' ? `${Math.round((b.progress ?? 0) * 100)}%` : '',
    b.status === 'paused' ? 'paused' : '',
    r.series ? `${r.series.name}${r.series.index !== undefined ? ` #${r.series.index}` : ''}` : '',
    r.coAuthors.length ? `with ${r.coAuthors.join(', ')}` : '',
    r.sleep ? '🌙' : '',
  ]
  return parts.filter(Boolean).join(' · ')
}

/** The row's accessible name: "<title>, read, 4½ stars" / "<title>, reading, 40%" / "<title>, on your pile". */
export function rowLabel(r: BookRowInfo, group: GroupId): string {
  const b = r.book
  if (group === 'read') return `${b.title}, read${b.rating ? `, ${starsText(b.rating)} stars` : ''}`
  if (group === 'reading') return b.status === 'paused' ? `${b.title}, paused` : `${b.title}, reading, ${Math.round((b.progress ?? 0) * 100)}%`
  if (group === 'dnf') return `${b.title}, didn't finish`
  if (group === 'sleep') return `${b.title}, sleep read`
  if (group === 'someday') return `${b.title}, on Someday`
  return `${b.title}, on your pile`
}

/** Their series (as the Series page shows them) with at least one of her books by them: open ones first, then completed, A–Z. */
export function authorSeries(author: Pick<Author, 'books'>, rows: readonly SeriesRow[]): SeriesRow[] {
  const ids = new Set(author.books.map((b) => b.id))
  return rows
    .filter((r) => r.slots.some((s) => s.book && ids.has(s.book.id)))
    .sort((a, b) => Number(a.read === a.total) - Number(b.read === b.total) || a.name.localeCompare(b.name))
}
