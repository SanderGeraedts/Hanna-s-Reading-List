import type { Book } from './library'
import { timesRead } from './library'
import { readingDays } from './keptDays'
import { pastel } from './paperBoats'
import { seriesGroups } from './series'
import { allSeries, splitCompleted } from './seriesPage'
import { sleepReadIds } from './sleepSeries'
import { goalBooks } from './stats'

/**
 * The 🐠 Aquarium page (Hanna, 9 December 2026, T-0177): a fish for every book she finished, one
 * drawn tank per reading year, newest first. The kind of fish follows the book's genre, its colours
 * the cover (softened to pastel), its size the pages. Each tank earns decorations: a plant for every
 * month she read that year, a treasure chest for reaching that year's book goal and a little castle
 * for that year's favourite series. Everything is worked out from her books (and the goal she
 * already keeps): nothing new is saved.
 */

export type FishKind = 'seahorse' | 'angelfish' | 'pufferfish' | 'clownfish' | 'goldfish' | 'jellyfish' | 'turtle' | 'minnow'

/** What each kind is called, for the label and for a screen reader. */
export const FISH_NAMES: Record<FishKind, string> = {
  seahorse: 'seahorse',
  angelfish: 'angelfish',
  pufferfish: 'pufferfish',
  clownfish: 'clownfish',
  goldfish: 'goldfish',
  jellyfish: 'jellyfish',
  turtle: 'sea turtle',
  minnow: 'minnow',
}

/** A genre (as written on her shelf, any case) → the kind of fish; checked in this order. */
const KIND_RULES: Array<[FishKind, RegExp]> = [
  // cosy mysteries first, so "Cozy mystery" is a clownfish and not a thriller's pufferfish
  ['clownfish', /\bco[sz]y|myster|whodunit/],
  ['seahorse', /fantas|myth|fairy/],
  ['angelfish', /romanc|love/],
  ['pufferfish', /thrill|crime|suspense|horror/],
  ['goldfish', /classic|literary|poetry|historical/],
  ['jellyfish', /science fiction|sci-?fi|dystop/],
  ['turtle', /non-?fiction|biograph|memoir|self-help|history/],
]

/** The kind of fish for a book: its first genre that has one; no known genre is a minnow. */
export function fishKind(genres: readonly string[] | undefined): FishKind {
  for (const g of genres ?? []) {
    const text = g.toLowerCase()
    const hit = KIND_RULES.find(([, re]) => re.test(text))
    if (hit) return hit[0]
  }
  return 'minnow'
}

/** How big a fish is drawn: 1 for about 300 pages, from 0.7 (short) to 1.4 (a doorstopper). */
export function fishSize(pages: number | undefined): number {
  if (!pages || !Number.isFinite(pages) || pages <= 0) return 1
  const s = 0.6 + pages / 750
  return Math.round(Math.min(1.4, Math.max(0.7, s)) * 100) / 100
}

/** A sleep read is a little sleepy fish: this much of its usual size. */
export const SLEEPY_SIZE = 0.75

/** The fish's two colours: its body from the cover, its fins from the cover's second colour (or a deeper body). */
export function fishColours(book: Pick<Book, 'color' | 'accent'>): { body: string; fin: string } {
  return { body: pastel(book.color, 0.5), fin: book.accent ? pastel(book.accent, 0.4) : pastel(book.color, 0.2) }
}

/** A small, steady number from text (the same book always swims in the same place). */
export function seedOf(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export interface Fish {
  /** unique in the tank: the book's id */
  key: string
  bookId: string
  title: string
  kind: FishKind
  body: string
  fin: string
  /** how big it is drawn, 1 = usual */
  size: number
  /** a sleep read: dozes near the bottom */
  sleepy: boolean
  /** where it swims in the tank, in percent of its width and height (the fish's centre) */
  x: number
  y: number
  /** faces left (else right) */
  left: boolean
  /** how long one swim takes (s) and when it starts (s, negative = already on its way) */
  speed: number
  delay: number
  /** the day it was finished, when known */
  day?: string
  /** rated 5 stars: a shimmering golden fish (T-0185) */
  golden?: boolean
}

export interface Tank {
  year: number
  /** her fish, in the order she finished them (undated ones first) */
  fish: Fish[]
  /** one plant per month she read in this year (1–12) */
  months: number[]
  /** she reached that year's book goal: a treasure chest */
  chest: boolean
  /** that year's favourite series (the one she finished most books of, at least two): a castle */
  castle?: string
  /** the year's book goal, when she set one */
  goal?: number
  /** a seashell on the sand per author she finished 3+ books of that year (T-0185) */
  shells?: string[]
  /** a starfish on the glass per series she completed that year (T-0185) */
  starfish?: string[]
  /** she read 14+ days in a row that year: a little diver (T-0185) */
  diver?: boolean
}

/** Books by one author in a year for a shell, and days in a row for the diver (Hanna, 10 December 2026). */
export const SHELL_BOOKS = 3
export const DIVER_DAYS = 14

/** The golden fish's colours: the same kind, in pastel gold. */
export const GOLDEN = { body: '#f6d77a', fin: '#e9b949' }

interface Placed {
  book: Book
  day?: string
  year: number
}

/** The year a day falls in, or the year a book was added when it has no finish day. */
const yearOfAdded = (b: Book) => new Date(b.addedAt || 0).getFullYear()
const monthOfAdded = (b: Book) => new Date(b.addedAt || 0).getMonth() + 1

/**
 * Where each finished book swims: one fish per book per year she finished it (a re-read in another
 * year swims in that year's tank too, never twice in one tank). A book finished without any noted
 * day counts in the year it was added (Hanna, 9 December 2026).
 */
function placements(books: readonly Book[]): Placed[] {
  const out: Placed[] = []
  for (const book of books) {
    if (book.wish) continue
    const days = [...(book.finished ?? [])].filter((d) => /^\d{4}-\d{2}-\d{2}/.test(d)).sort()
    if (days.length === 0) {
      if (timesRead(book) > 0) out.push({ book, year: yearOfAdded(book) })
      continue
    }
    const lastInYear = new Map<number, string>()
    for (const d of days) lastInYear.set(Number(d.slice(0, 4)), d)
    for (const [year, day] of lastInYear) out.push({ book, year, day })
  }
  return out
}

/** Her favourite series of a year: the one she finished most books of (at least two); a tie goes to the later finish. */
function favouriteSeries(placed: readonly Placed[], groups: ReturnType<typeof seriesGroups>): string | undefined {
  const by = new Map<string, { name: string; n: number; last: string }>()
  for (const p of placed) {
    const g = groups.get(p.book.id)
    if (!g?.key) continue
    const was = by.get(g.key) ?? { name: g.name, n: 0, last: '' }
    by.set(g.key, { name: was.name, n: was.n + 1, last: (p.day ?? '') > was.last ? (p.day ?? '') : was.last })
  }
  const best = [...by.values()].filter((s) => s.n >= 2).sort((a, b) => b.n - a.n || b.last.localeCompare(a.last) || a.name.localeCompare(b.name))[0]
  return best?.name
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** One fish, placed in its tank from the book's id (the same place every visit). */
export function fishOf(book: Book, sleepy: boolean, day?: string): Fish {
  const seed = seedOf(book.id)
  const r = (shift: number, mod: number) => ((seed >>> shift) % mod) / mod
  const golden = (book.rating ?? 0) >= 5
  const { body, fin } = golden ? GOLDEN : fishColours(book)
  const kind = fishKind(book.genres)
  return {
    key: book.id,
    bookId: book.id,
    title: book.title,
    kind,
    body,
    fin,
    size: Math.round(fishSize(book.pages) * (sleepy ? SLEEPY_SIZE : 1) * 100) / 100,
    sleepy,
    x: Math.round(8 + r(0, 997) * 84),
    // awake fish swim in the upper three-quarters; sleepy ones doze just above the sand
    y: Math.round(sleepy ? 74 + r(10, 991) * 8 : clamp(12 + r(10, 991) * 54, 12, 66)),
    left: (seed & 1) === 1,
    speed: Math.round((sleepy ? 9 : 6) + r(5, 89) * 5),
    delay: -Math.round(r(13, 83) * 8),
    ...(day && { day }),
    ...(golden && { golden }),
  }
}

/** The authors she finished at least SHELL_BOOKS different books of among a year's fish, A–Z. */
function shellAuthors(placed: readonly Placed[]): string[] {
  const by = new Map<string, Set<string>>()
  for (const p of placed) for (const a of new Set(p.book.authors ?? [])) if (a.trim()) by.set(a, (by.get(a) ?? new Set()).add(p.book.id))
  return [...by.entries()]
    .filter(([, ids]) => ids.size >= SHELL_BOOKS)
    .map(([a]) => a)
    .sort((a, b) => a.localeCompare(b))
}

const dayNumber = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 86_400_000

/** The longest run of reading days in a row within each year (a run over New Year counts in each year for its own days). */
export function longestRunByYear(days: Iterable<string>): Map<number, number> {
  const out = new Map<number, number>()
  const sorted = [...new Set([...days].filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort()
  let run = 0
  let prev: string | null = null
  for (const d of sorted) {
    const sameYear = prev !== null && prev.slice(0, 4) === d.slice(0, 4)
    run = sameYear && dayNumber(d) === dayNumber(prev!) + 1 ? run + 1 : 1
    const y = Number(d.slice(0, 4))
    out.set(y, Math.max(out.get(y) ?? 0, run))
    prev = d
  }
  return out
}

/** The day a book first counted as read: its first finish, or the day it was added when no finish day is noted. */
function firstRead(b: Book): string {
  const days = (b.finished ?? []).filter((d) => /^\d{4}-\d{2}-\d{2}/.test(d)).sort()
  if (days[0]) return days[0].slice(0, 10)
  const d = new Date(b.addedAt || 0)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Each series she completed (the Series page's Completed shelf), in the year its last missing book was read. */
export function completedSeriesByYear(books: readonly Book[]): Map<number, string[]> {
  const out = new Map<number, string[]>()
  for (const row of splitCompleted(allSeries(books)).completed) {
    const last = row.slots
      .flatMap((s) => (s.book ? [firstRead(s.book)] : []))
      .sort()
      .at(-1)
    if (!last) continue
    const y = Number(last.slice(0, 4))
    out.set(y, [...(out.get(y) ?? []), row.name])
  }
  return out
}

/**
 * Her tanks, one per reading year, newest first, each with its fish and its earned decorations.
 * `goals` is year → books (the goal she set on the Challenges page); `goalDone` how far she got,
 * counted as the goal ring counts (a sleep read is half a book).
 */
export function aquariumTanks(
  books: readonly Book[],
  goals: Readonly<Record<number, number>> = {},
  goalDone: (year: number) => number = (year) => goalBooks(books as Book[], year),
  kept?: ReadonlySet<string>,
): Tank[] {
  const all = books as Book[]
  const sleep = sleepReadIds(all)
  const groups = seriesGroups(all)
  // reading days as the streak counts them: a day with reading logged, or a kept day
  const runs = longestRunByYear(readingDays(all, kept))
  const completed = completedSeriesByYear(all)
  const byYear = new Map<number, Placed[]>()
  for (const p of placements(books)) byYear.set(p.year, [...(byYear.get(p.year) ?? []), p])
  return [...byYear.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, placed]) => {
      const sorted = [...placed].sort((a, b) => (a.day ?? '').localeCompare(b.day ?? '') || a.book.title.localeCompare(b.book.title))
      const months = new Set<number>()
      for (const p of sorted) months.add(p.day ? Number(p.day.slice(5, 7)) : monthOfAdded(p.book))
      const goal = goals[year]
      const castle = favouriteSeries(sorted, groups)
      const shells = shellAuthors(sorted)
      const starfish = completed.get(year) ?? []
      const diver = (runs.get(year) ?? 0) >= DIVER_DAYS
      return {
        year,
        fish: sorted.map((p) => fishOf(p.book, sleep.has(p.book.id), p.day)),
        months: [...months].filter((m) => m >= 1 && m <= 12).sort((a, b) => a - b),
        chest: !!goal && goal > 0 && goalDone(year) >= goal,
        ...(castle && { castle }),
        ...(goal && goal > 0 && { goal }),
        ...(shells.length > 0 && { shells }),
        ...(starfish.length > 0 && { starfish }),
        ...(diver && { diver }),
      }
    })
}

/** The line under a tank's year: how many fish, and what it earned. */
export function tankLine(t: Tank): string {
  const parts = [`${t.fish.length} fish`]
  if (t.months.length > 0) parts.push(`${t.months.length} ${t.months.length === 1 ? 'plant' : 'plants'} for the months you read`)
  if (t.chest) parts.push(`a treasure chest for reaching your goal of ${t.goal} books`)
  if (t.castle) parts.push(`a castle for ${t.castle}`)
  // the finds of T-0185, short: "1 golden fish · 2 shells · 1 starfish · diver"
  const golden = t.fish.filter((f) => f.golden).length
  if (golden > 0) parts.push(`${golden} golden fish`)
  const shells = t.shells?.length ?? 0
  if (shells > 0) parts.push(`${shells} ${shells === 1 ? 'shell' : 'shells'}`)
  const stars = t.starfish?.length ?? 0
  if (stars > 0) parts.push(`${stars} starfish`)
  if (t.diver) parts.push('diver')
  return parts.join(' · ')
}

/** How tall a tank is drawn (px): roomier the more fish swim in it, so a busy year doesn't crowd. */
export function tankHeight(fish: number, wide: boolean): number {
  const base = wide ? 260 : 220
  const per = wide ? 6 : 10
  return Math.round(clamp(base + fish * per, base, wide ? 520 : 640))
}
