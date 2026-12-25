import type { Book } from './library'
import { localDay, timesRead } from './library'
import { PILE_ORDERS, pileLength, sortBySeries, sortPile } from './pileOrder'
import type { PileOrder } from './pileOrder'
import { somedayChoices } from './readNext'
import { SOMEDAY_FROM, isSomeday, pileStateAt, sleepShelfIds, somedayStartDay } from './someday'
import { toReadPartOf } from './toRead'

/**
 * Someday, round 2 (Hanna, 10 December 2026, T-0192): order choices for the Someday bookcase, a
 * Tidy Someday session, the ☁️ Let go cloud, Dream of the week and the dream sky. Nothing new is
 * saved on a book: a let-go book carries the `someday.letGo` it already could (D-0133), moves use
 * the patches in someday.ts, and the rest is worked out from her books. What is only a way of
 * looking or a session in progress (the order, the tidy queue, the one swap of the week, which
 * "dream came true" she has seen) is kept on this device.
 */

// ---- device storage ----------------------------------------------------------------------------

/** This visit's values when the device's storage is blocked (a private window). */
const visitOnly = new Map<string, string | null>()

function readKey(key: string): string | null {
  if (visitOnly.has(key)) return visitOnly.get(key)!
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeKey(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
    visitOnly.delete(key)
  } catch {
    visitOnly.set(key, value)
  }
}

function readJson<T>(key: string, fallback: T, valid: (v: unknown) => v is T): T {
  const raw = readKey(key)
  if (!raw) return fallback
  try {
    const v: unknown = JSON.parse(raw)
    return valid(v) ? v : fallback
  } catch {
    return fallback
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string')

// ---- days --------------------------------------------------------------------------------------

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000
const fromNumber = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10)
const validDays = (days: readonly string[] | undefined) => (days ?? []).filter((d) => DAY_RE.test(d))
const addedDay = (b: Book) => localDay(new Date(b.addedAt))

/** The Monday of the week `day` is in (weeks start on Monday). */
export function weekOf(day: string): string {
  const n = dayNumber(day)
  // 1970-01-05 (day 4) was a Monday
  return fromNumber(n - ((((n - 4) % 7) + 7) % 7))
}

// ---- the order (six choices) -------------------------------------------------------------------

/** The pile's four orders and two of Someday's own (Hanna, 10 December 2026). */
export type SomedayOrder = PileOrder | 'author' | 'newest'

export const SOMEDAY_ORDERS: Array<{ id: SomedayOrder; label: string }> = [
  ...PILE_ORDERS.map(({ id, label }) => ({ id, label })),
  { id: 'author', label: 'By author' },
  { id: 'newest', label: 'Newest saved' },
]

export const isSomedayOrder = (v: unknown): v is SomedayOrder => SOMEDAY_ORDERS.some((o) => o.id === v)

/** Kept on this device, apart from the pile's order. */
export const SOMEDAY_ORDER_KEY = 'hannas-reading-list:someday-order'

export function readSomedayOrder(): SomedayOrder | null {
  const v = readKey(SOMEDAY_ORDER_KEY)
  return isSomedayOrder(v) ? v : null
}

export function writeSomedayOrder(order: SomedayOrder | null) {
  writeKey(SOMEDAY_ORDER_KEY, order)
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })
const surname = (b: Book) => (b.authors[0] ?? '').trim().split(/\s+/).at(-1) ?? ''
/** Since when a book rests on Someday: the day it went there, else the day she added it. */
export const onSomedaySince = (b: Book) => (b.someday?.since && DAY_RE.test(b.someday.since) ? b.someday.since : addedDay(b))

/**
 * The Someday books in that order; ties keep the order they came in. Shortest and longest are the
 * pile's; waiting longest counts from the day a book went to Someday; series order puts the next
 * Someday book of a series she can start first; by author is by surname; newest saved is the
 * newest added first. `shelf` is her whole shelf (for series).
 */
export function sortSomeday(someday: readonly Book[], order: SomedayOrder, shelf: readonly Book[] = someday, today = localDay()): Book[] {
  const at = new Map(someday.map((b, i) => [b.id, i]))
  const keep = (a: Book, b: Book) => at.get(a.id)! - at.get(b.id)!
  switch (order) {
    case 'shortest':
    case 'longest':
      return sortPile(someday, order, shelf)
    case 'waiting':
      return [...someday].sort((a, b) => onSomedaySince(a).localeCompare(onSomedaySince(b)) || keep(a, b))
    case 'series':
      return sortBySeries(someday, shelf, new Set(somedayChoices([...shelf], today).map((b) => b.id)))
    case 'author':
      return [...someday].sort((a, b) => {
        const x = a.authors[0]
        const y = b.authors[0]
        if (!x || !y) return x === y ? keep(a, b) : x ? -1 : 1
        return collator.compare(surname(a), surname(b)) || collator.compare(x, y) || collator.compare(a.title, b.title) || keep(a, b)
      })
    case 'newest':
      return [...someday].sort((a, b) => b.addedAt - a.addedAt || keep(a, b))
  }
}

// ---- what stands on the Someday bookcase, and the cloud -----------------------------------------

const letGo = (b: Book) => !!b.someday?.letGo

/**
 * The books on the Someday shelves of the To read bookcase: Someday, not let go, not a sleep read,
 * and not the month's Someday guest, who stands on the pile (T-0198). The same rule as the
 * bookcase's sign (toReadPartOf), so the corner's "39 dreams" and "☁️ Someday · 39" agree (T-0259).
 */
export function dreamShelf(books: readonly Book[], sleep: ReadonlySet<string> = sleepShelfIds(books), guest?: string): Book[] {
  return books.filter((b) => toReadPartOf(b, sleep, guest) === 'someday')
}

/** When she let a book go, on this device (the cloud lists the newest first). */
export const LET_GO_KEY = 'hannas-reading-list:someday-let-go'

export function readLetGoDays(): Record<string, string> {
  return readJson(LET_GO_KEY, {}, (v): v is Record<string, string> => isObject(v) && Object.values(v).every((d) => typeof d === 'string'))
}

export function noteLetGo(id: string, day = localDay()) {
  writeKey(LET_GO_KEY, JSON.stringify({ ...readLetGoDays(), [id]: day }))
}

/**
 * The ☁️ Let go cloud: every let-go book still on Someday (kept forever, never deleted), the newest
 * let go first: the day this device saw it go, else the day it went to Someday.
 */
export function cloudBooks(books: readonly Book[], letGoDays: Record<string, string> = {}, sleep: ReadonlySet<string> = sleepShelfIds(books)): Book[] {
  const day = (b: Book) => letGoDays[b.id] ?? onSomedaySince(b)
  return books
    .filter((b) => isSomeday(b) && letGo(b) && !sleep.has(b.id))
    .sort((a, b) => day(b).localeCompare(day(a)) || b.addedAt - a.addedAt || a.id.localeCompare(b.id))
}

/** How many lines the cloud shows at a time ("show more" adds as many again). */
export const CLOUD_PAGE = 10

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** The cloud's search: every word in the title or an author. */
export function searchCloud(cloud: readonly Book[], query: string): Book[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return [...cloud]
  return cloud.filter((b) => {
    const text = fold([b.title, ...b.authors].join(' '))
    return words.every((w) => text.includes(w))
  })
}

/** "Back to Someday" from the cloud: on the bookcase again, and never asked "Still want it?" again. */
export const backToSomedayPatch = (b: Book, day = localDay()): Pick<Book, 'someday'> => ({ someday: { since: b.someday?.since ?? day } })

// ---- Tidy Someday ------------------------------------------------------------------------------

/** How many covers one Tidy Someday session shows. */
export const TIDY_SIZE = 10

export const TIDY_KEY = 'hannas-reading-list:someday-tidy'

/** A tidy session on this device: the books still to show, and the ones she kept (not shown again this round). */
export interface TidyState {
  left: string[]
  kept: string[]
}

const isTidy = (v: unknown): v is TidyState => isObject(v) && isStringArray(v.left) && isStringArray(v.kept)

export const readTidy = (): TidyState => readJson(TIDY_KEY, { left: [], kept: [] }, isTidy)
export const writeTidy = (s: TidyState) => writeKey(TIDY_KEY, JSON.stringify(s))

/**
 * The session to show: the one she left off (its books still on the bookcase), or a new one of
 * TIDY_SIZE books, longest on Someday first, skipping the ones she kept this round. Once she has
 * kept them all, a new round starts.
 */
export function tidySession(shelf: readonly Book[], state: TidyState): TidyState {
  const on = new Set(shelf.map((b) => b.id))
  const left = state.left.filter((id) => on.has(id))
  if (left.length > 0) return { ...state, left }
  const order = [...shelf].sort((a, b) => onSomedaySince(a).localeCompare(onSomedaySince(b)) || a.addedAt - b.addedAt || a.id.localeCompare(b.id))
  let kept = state.kept.filter((id) => on.has(id))
  let fresh = order.filter((b) => !kept.includes(b.id))
  if (fresh.length === 0) {
    kept = []
    fresh = order
  }
  return { left: fresh.slice(0, TIDY_SIZE).map((b) => b.id), kept }
}

export type TidyChoice = 'keep' | 'letgo' | 'pile'

/** Her answer for one cover: it leaves the session; a kept book isn't shown again this round. */
export function tidyAnswer(state: TidyState, id: string, choice: TidyChoice): TidyState {
  return { left: state.left.filter((x) => x !== id), kept: choice === 'keep' && !state.kept.includes(id) ? [...state.kept, id] : state.kept }
}

// ---- Dream of the week -------------------------------------------------------------------------

/** The first week with a dream (the Monday before Hanna asked for it). */
export const DREAMS_FROM = '2026-12-07'
/** Silver stars count Someday books finished from this day on. */
export const SKY_FROM = '2026-12-10'

/** A 32-bit FNV-1a hash, the same on every device. */
function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  h ^= h >>> 15
  h = Math.imul(h, 0x2c1b3c6d)
  h ^= h >>> 12
  return h >>> 0
}

/**
 * Was this book a Someday book she hadn't read on `monday`, one that could be that week's dream?
 * Never a wish, a sleep read or a let-go book. A book started or finished that week still counts,
 * so the dream stays put once she starts it.
 */
function dreamable(b: Book, monday: string, sleep: ReadonlySet<string>): boolean {
  if (b.wish || sleep.has(b.id) || letGo(b)) return false
  if (pileStateAt(b, monday) !== 'someday') return false
  const dated = [...validDays(b.started), ...validDays(b.finished)]
  if (dated.some((d) => d < monday)) return false
  if (timesRead(b) > validDays(b.finished).length) return false
  return b.status === 'want' || dated.length > 0
}

/**
 * The dream of the week of `monday`: a random Someday book, the same on every device. Each book
 * gets a score from the week and its id and the highest wins, so a book added or let go later
 * never changes another week's dream. `skip` is the one she swapped away that week (this device).
 */
export function dreamOfWeek(books: readonly Book[], monday: string, skip?: string, sleep: ReadonlySet<string> = sleepShelfIds(books)): Book | undefined {
  let best: Book | undefined
  let bestScore = -1
  for (const b of books) {
    if (b.id === skip || !dreamable(b, monday, sleep)) continue
    const score = hash(`${monday}|${b.id}`)
    if (score > bestScore || (score === bestScore && best && b.id < best.id)) {
      best = b
      bestScore = score
    }
  }
  return best
}

export const DREAM_KEY = 'hannas-reading-list:someday-dream'

/** This device's dream memory: the book swapped away per week, and the dreams come true she has seen. */
export interface DreamMemory {
  swaps: Record<string, string>
  seen: string[]
}

const isDreamMemory = (v: unknown): v is DreamMemory =>
  isObject(v) && isObject(v.swaps) && Object.values(v.swaps).every((x) => typeof x === 'string') && isStringArray(v.seen)

export const readDreams = (): DreamMemory => readJson(DREAM_KEY, { swaps: {}, seen: [] }, isDreamMemory)
export const writeDreams = (m: DreamMemory) => writeKey(DREAM_KEY, JSON.stringify(m))

/** "Dream of another": one swap a week. */
export function swapDream(m: DreamMemory, monday: string, out: string): DreamMemory {
  if (m.swaps[monday]) return m
  return { ...m, swaps: { ...m.swaps, [monday]: out } }
}

/** The first day she started (or, without a start, finished) a book. */
const firstOpened = (b: Book) => [...validDays(b.started), ...validDays(b.finished)].sort()[0]

// ---- the dream sky -----------------------------------------------------------------------------

export interface DreamStar {
  book: Book
  /** gold: a dream book started in its week; silver: any other Someday book finished */
  kind: 'gold' | 'silver'
  /** the day the dream came true */
  day: string
}

/** Did this book rest on Someday before it was read (started from it, or moved from it to the pile)? */
function cameFromSomeday(b: Book, sleep: boolean): boolean {
  if (somedayStartDay(b, sleep)) return true
  if (b.pileFrom && DAY_RE.test(b.pileFrom) && b.pileFrom > SOMEDAY_FROM) {
    return pileStateAt({ ...b, pileFrom: undefined, someday: undefined }, fromNumber(dayNumber(b.pileFrom) - 1), sleep) === 'someday'
  }
  return false
}

/**
 * The stars in her dream sky, oldest first, worked out from her books: gold for a dream of the
 * week she started that week, silver for any other Someday book she finished from SKY_FROM on.
 * `swaps` are this device's swapped dreams (a swapped-in dream counts as that week's).
 */
export function dreamStars(books: readonly Book[], swaps: Record<string, string> = {}, today = localDay()): DreamStar[] {
  const sleep = sleepShelfIds(books)
  const dreams = new Map<string, string | undefined>()
  const dreamId = (monday: string) => {
    if (!dreams.has(monday)) dreams.set(monday, dreamOfWeek(books, monday, swaps[monday], sleep)?.id)
    return dreams.get(monday)
  }
  const stars: DreamStar[] = []
  for (const book of books) {
    if (book.wish) continue
    const opened = firstOpened(book)
    if (opened && opened >= DREAMS_FROM && opened <= today && dreamId(weekOf(opened)) === book.id) {
      stars.push({ book, kind: 'gold', day: opened })
      continue
    }
    if (sleep.has(book.id)) continue
    const finish = validDays(book.finished)
      .filter((d) => d >= SKY_FROM && d <= today)
      .sort()[0]
    if (finish && cameFromSomeday(book, false)) stars.push({ book, kind: 'silver', day: finish })
  }
  return stars.sort((a, b) => a.day.localeCompare(b.day) || a.book.id.localeCompare(b.book.id))
}

/** Where a star sits in the sky (0..1 across, 0..1 down), the same every time for that book. */
export function starSpot(id: string): { x: number; y: number } {
  const h = hash(`star|${id}`)
  return { x: 0.06 + ((h & 0xffff) / 0xffff) * 0.88, y: 0.15 + ((h >>> 16) / 0xffff) * 0.7 }
}

/** "48 dreams on Someday · 6 came true this year" */
export function dreamCountLine(onShelf: number, stars: readonly DreamStar[], today = localDay()): string {
  const year = today.slice(0, 4)
  const came = stars.filter((s) => s.day.startsWith(year)).length
  return `${onShelf} ${onShelf === 1 ? 'dream' : 'dreams'} on Someday · ${came} came true this year`
}

/** "12 December 2026" */
export function longDay(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

/** The book's length in a few words for the dream card, when known. */
export function lengthWords(b: Book): string | undefined {
  if (b.minutes && b.minutes > 0 && !b.pages) return `${Math.round(b.minutes / 60)} h listen`
  const n = pileLength(b)
  return n ? `${n} pages` : undefined
}
