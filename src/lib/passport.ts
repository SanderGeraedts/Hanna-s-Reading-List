import type { Book } from './library'
import { MAP_COUNTRIES, MAP_COUNTRY_SET } from './mapCountries'
import { landKey, placesOf } from './places'
import { coverFelt } from './journalCover'

/**
 * 🛂 The reading passport (T-0255): one felt passport per year from 2027, a stamp per country
 * where a finished story is set and an "Imaginary lands" stamp per made-up world. Everything is
 * worked out from the books' finish days and places; the only thing saved is the optional
 * `passportPlace` on a book she set by hand (D-0002). Pure, so it is tested on its own.
 */

/** The first passport: 2027, empty on 1 January. There is no 2026 passport. */
export const FIRST_PASSPORT_YEAR = 2027

/** `passportPlace` for "Not in my passport". */
export const NOT_IN_PASSPORT = '-'

export type StampKind = 'country' | 'land'

export interface StampPlace {
  kind: StampKind
  /** a country by the map's name, or a made-up land's name */
  name: string
}

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

const MAP_BY_FOLD = new Map(MAP_COUNTRIES.map((c) => [fold(c), c]))

/** A chosen value as a stamp: a map country (any capitals), else a made-up land; `-` or empty is none. */
export function chosenStamp(value: string): StampPlace | null {
  const v = value.replace(/\s+/g, ' ').trim()
  if (!v || v === NOT_IN_PASSPORT) return null
  const country = MAP_BY_FOLD.get(fold(v))
  return country ? { kind: 'country', name: country } : { kind: 'land', name: v }
}

/**
 * The stamp a book gets (one per book): her choice on the book if set ("Not in my passport" is
 * none); otherwise from its places: a made-up world wins over a real country (Hanna, 24 Dec 2026),
 * else its first country, else none ("Where is it set?").
 */
export function stampOf(book: Pick<Book, 'places' | 'passportPlace'>, known: ReadonlySet<string> = MAP_COUNTRY_SET): StampPlace | null {
  if (book.passportPlace !== undefined) return chosenStamp(book.passportPlace)
  return autoStamp(book, known)
}

/** The stamp from the book's places alone ("Back to automatic"). */
export function autoStamp(book: Pick<Book, 'places'>, known: ReadonlySet<string> = MAP_COUNTRY_SET): StampPlace | null {
  const p = placesOf(book.places ?? [], known)
  if (p.imaginary.length) return { kind: 'land', name: p.imaginary[0] }
  if (p.countries.length) return { kind: 'country', name: p.countries[0] }
  return null
}

/** The map's short names written out for a stamp ("Bosnia and Herz." → "Bosnia and Herzegovina"). */
const LONG_NAMES: Record<string, string> = {
  'Bosnia and Herz.': 'Bosnia and Herzegovina',
  'Central African Rep.': 'Central African Republic',
  'Dem. Rep. Congo': 'DR Congo',
  'Dominican Rep.': 'Dominican Republic',
  'Eq. Guinea': 'Equatorial Guinea',
  'Falkland Is.': 'Falkland Islands',
  'Fr. S. Antarctic Lands': 'French Southern Lands',
  'N. Cyprus': 'Northern Cyprus',
  'S. Sudan': 'South Sudan',
  'Solomon Is.': 'Solomon Islands',
  'W. Sahara': 'Western Sahara',
}
export const stampName = (name: string) => LONG_NAMES[name] ?? name

export interface Stamp {
  kind: StampKind
  name: string
  /** the first finish of the year with this stamp (yyyy-mm-dd) */
  first: string
  /** its books, in the order of their first finish that year */
  books: Book[]
}

export interface Passport {
  year: number
  /** countries, in the order of their first stamp */
  countries: Stamp[]
  /** made-up worlds, in the order of their first stamp */
  lands: Stamp[]
  /** the year's finished books with no stamp and not taken out ("Where is it set?") */
  unplaced: Book[]
  /** books in the passport (with a stamp) */
  stamped: number
}

/** The book's first finish in that year (a re-read the same year counts once), if any. */
export const firstFinishIn = (book: Pick<Book, 'finished'>, year: number): string | undefined =>
  (book.finished ?? []).filter((d) => d.startsWith(`${year}-`)).sort()[0]

/** The years with a passport on `today`: 2027 up to this year; none before 2027. */
export function passportYears(today: string): number[] {
  const now = Number(today.slice(0, 4))
  const out: number[] = []
  for (let y = FIRST_PASSPORT_YEAR; y <= now; y++) out.push(y)
  return out
}

export function passportOf(books: readonly Book[], year: number, known: ReadonlySet<string> = MAP_COUNTRY_SET): Passport {
  const finished = books
    .filter((b) => !b.wish)
    .map((b) => ({ b, at: firstFinishIn(b, year) }))
    .filter((x): x is { b: Book; at: string } => !!x.at)
    .sort((x, y) => x.at.localeCompare(y.at) || x.b.title.localeCompare(y.b.title))
  const countries = new Map<string, Stamp>()
  const lands = new Map<string, Stamp>()
  const unplaced: Book[] = []
  let stamped = 0
  for (const { b, at } of finished) {
    const s = stampOf(b, known)
    if (!s) {
      if (b.passportPlace !== NOT_IN_PASSPORT) unplaced.push(b)
      continue
    }
    stamped++
    const m = s.kind === 'country' ? countries : lands
    const key = s.kind === 'country' ? s.name : landKey(s.name)
    const stamp = m.get(key)
    if (stamp) stamp.books.push(b)
    else m.set(key, { kind: s.kind, name: s.name, first: at, books: [b] })
  }
  return { year, countries: [...countries.values()], lands: [...lands.values()], unplaced, stamped }
}

export type StampShape = 'circle' | 'oval' | 'rect' | 'hex'
const SHAPES: readonly StampShape[] = ['circle', 'oval', 'rect', 'hex']

const hash = (s: string) => {
  let h = 2166136261
  for (const ch of s.toLowerCase()) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619)
  return h >>> 0
}

/** A country's ink shape, picked from its name so it stays the same; made-up worlds are stars or clouds. */
export function stampShape(name: string, kind: StampKind = 'country'): StampShape | 'star' | 'cloud' {
  const h = hash(name)
  if (kind === 'land') return h % 2 ? 'cloud' : 'star'
  return SHAPES[h % SHAPES.length]
}

/** A small tilt in degrees (−6 … 6), from the name. */
export const stampTilt = (name: string) => (hash(`tilt:${name}`) % 13) - 6

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** "12 MAR 2027" for the ink, "12 March 2027" for a screen reader. */
export const stampDate = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`
export const spokenDate = (day: string) => `${Number(day.slice(8, 10))} ${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`

/** "7 countries · 12 books · 2 imaginary lands" */
export function passportSummary(p: Passport): string {
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`
  return [n(p.countries.length, 'country', 'countries'), n(p.stamped, 'book', 'books'), n(p.lands.length, 'imaginary land', 'imaginary lands')].join(' · ')
}

/** The felt cover's colour, from that year's covers (the spine colours), like the reading journal's. */
export const passportFelt = (p: Passport) => coverFelt([...p.countries, ...p.lands, { books: p.unplaced }].flatMap((s) => s.books.map((b) => b.color)), p.year)

export type PassportPage =
  | { kind: 'cover' }
  | { kind: 'first' }
  | { kind: 'stamps'; stamps: Stamp[]; empty?: 'first-use' | 'no-countries' }
  | { kind: 'lands'; stamps: Stamp[] }
  | { kind: 'back' }

/** Two stamps per page. */
export const STAMPS_PER_PAGE = 2

const chunks = <T>(list: readonly T[], n: number): T[][] => {
  const out: T[][] = []
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n))
  return out
}

/** The pages in order: cover, first page, stamp pages, Imaginary lands (when there are any), back cover. */
export function passportPages(p: Passport): PassportPage[] {
  const stamps: PassportPage[] = p.countries.length
    ? chunks(p.countries, STAMPS_PER_PAGE).map((s) => ({ kind: 'stamps', stamps: s }))
    : [{ kind: 'stamps', stamps: [], empty: p.lands.length ? 'no-countries' : 'first-use' }]
  const lands: PassportPage[] = chunks(p.lands, STAMPS_PER_PAGE).map((s) => ({ kind: 'lands', stamps: s }))
  return [{ kind: 'cover' }, { kind: 'first' }, ...stamps, ...lands, { kind: 'back' }]
}

/**
 * What is shown at a time: one page on a phone; on a wide screen the cover and back cover alone
 * and the inside pages as two-page spreads. Each view is a list of page indexes.
 */
export function passportViews(pageCount: number, spread: boolean): number[][] {
  if (!spread || pageCount < 3) return Array.from({ length: pageCount }, (_, i) => [i])
  const inside = Array.from({ length: pageCount - 2 }, (_, i) => i + 1)
  return [[0], ...chunks(inside, 2), [pageCount - 1]]
}

export interface PlaceChoice {
  /** the value to save in `passportPlace` */
  value: string
  label: string
  kind: StampKind
}

/** The book's own countries and worlds, first in the picker ("France", "Narnia ✨"). */
export function ownChoices(book: Pick<Book, 'places'>, known: ReadonlySet<string> = MAP_COUNTRY_SET): PlaceChoice[] {
  const p = placesOf(book.places ?? [], known)
  return [
    ...p.countries.map((c) => ({ value: c, label: stampName(c), kind: 'country' as const })),
    ...p.imaginary.map((l) => ({ value: l, label: `${l} ✨`, kind: 'land' as const })),
  ]
}

/** Map countries for "Another country…": names starting with the text first, then containing it. */
export function countrySuggestions(typed: string, limit = 8): PlaceChoice[] {
  const q = fold(typed)
  if (!q) return []
  const named = MAP_COUNTRIES.map((c) => ({ c, f: fold(stampName(c)), s: fold(c) }))
  const starts = named.filter((x) => x.f.startsWith(q) || x.s.startsWith(q))
  const has = named.filter((x) => !starts.includes(x) && (x.f.includes(q) || x.s.includes(q)))
  return [...starts, ...has].slice(0, limit).map((x) => ({ value: x.c, label: stampName(x.c), kind: 'country' }))
}

/** Whether the book panel shows the "🛂 Passport stamp" row: finished in 2027 or later. */
export const inAPassport = (book: Pick<Book, 'finished'>) => (book.finished ?? []).some((d) => Number(d.slice(0, 4)) >= FIRST_PASSPORT_YEAR)

/** The row's words: "France", "Narnia", or null for none yet. */
export function stampLabel(book: Pick<Book, 'places' | 'passportPlace'>): string | null {
  const s = stampOf(book)
  return s ? stampName(s.name) : null
}
