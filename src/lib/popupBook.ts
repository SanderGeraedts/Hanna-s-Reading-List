import type { Book } from './library'
import type { Season } from './garden/seasons'
import { lookSeason } from './seasonLook'
import { christmasDays } from './christmas'
import { allFinishes } from './stats'
import { sleepReadIds } from './sleepSeries'
import { seriesFinishes } from './garden/path'
import { allSeries } from './seriesPage'
import { shelfBooks } from './wishlist'
import { NIGHT_WORD, nightPieces, sleepNights } from './bedtime'
import type { NightPiece } from './bedtime'

/**
 * The Pop-up book in My books (T-0237, Hanna 15 December 2026): one paper page per garden season
 * (`lookSeason`), from Winter 2026–27 on. Every series builds one paper scene that suits it, a
 * piece per finished book, carried over into later seasons; a finished series (D-0127's rule)
 * flies a pennant. Stand-alone books pop up as little open books; reading days add small paper
 * touches. Worked out from her books every time, like the snow globes were (D-0141): nothing is
 * saved.
 */

/** The book's first page: Winter 2026–27 (no pages for seasons before, Hanna said no). */
export const POPUP_START = '2026-12-01'
/** The dev demo shelf (T-0153) marks this browser, so its pop-up book starts a year earlier (dev server only). */
export const POPUP_DEMO_KEY = 'hannas-reading-list:popup-demo'
/** The demo's first page: the winter a year before today's season's year. */
export const demoStart = (today: string) => `${pageOf(today).year - 1}-12-01`

/** Paper touches on a page at most: one per reading day. */
export const MAX_TOUCHES = 60
/** What fits on the page itself; the rest goes on the fold-out flap. */
export const PAGE_SCENES = 2
export const PAGE_BOOKS = 6
/** Pieces a scene can show (a longer series keeps its count, the drawing stops growing). */
export const MAX_PIECES = 8

export const SEASON_ORDER: readonly Season[] = ['winter', 'spring', 'summer', 'autumn']

export type SceneKind = 'castle' | 'town' | 'ship' | 'garden'

/** What each finished book adds, in order (versioned: new pieces only ever go at the end). */
export const PIECE_NAMES: Record<SceneKind, readonly string[]> = {
  castle: ['the keep', 'a tower', 'the gate', 'a wall', 'a second tower', 'a bridge', 'a turret', 'a banner tower'],
  town: ['a house', 'a bakery', 'a lamp post', 'a tall house', 'a little bridge', 'a clock tower', 'a cottage', 'a tree'],
  ship: ['the hull', 'a fin', 'a window row', 'the engine glow', 'a moon', 'a planet', 'a satellite', 'a comet'],
  garden: ['a cottage', 'a rose arch', 'a bench', 'a tree', 'a picket fence', 'a well', 'a flower bed', 'a swing'],
}

export const KIND_LABEL: Record<SceneKind, string> = { castle: 'a castle', town: 'a little town', ship: 'a starship', garden: 'a cottage garden' }

/** What a page's reading days scatter over its sky. */
export const TOUCH_WORD: Record<Season, string> = { winter: 'snowflakes', spring: 'blossoms', summer: 'stars', autumn: 'leaves' }

/** The scene that suits a series, from its books' genres. */
export function sceneKind(genres: readonly string[]): SceneKind {
  const g = genres.map((x) => x.toLowerCase())
  if (g.some((x) => x.includes('science fiction') || x.includes('sci-fi') || x.includes('space'))) return 'ship'
  if (g.some((x) => x.includes('fantasy'))) return 'castle'
  if (g.some((x) => x.includes('romance'))) return 'garden'
  return 'town'
}

export interface Piece {
  book: Book
  /** the day she first finished it (within the book) */
  day: string
  /** 1, 2, 3...: the scene's nth piece */
  n: number
  name: string
  /** added on this page's season */
  isNew: boolean
}

export interface Scene {
  key: string
  name: string
  kind: SceneKind
  pieces: Piece[]
  /** the day the whole series was finished, when it was by the end of this page's season */
  finishedDay?: string
  /** finished in this page's season: the paper burst */
  finishedHere: boolean
}

export interface StandaloneBook {
  book: Book
  day: string
}

export interface PopupPage {
  season: Season
  /** the year its winter starts in: Winter 2026–27 to Autumn 2027 are year 2026 */
  year: number
  /** reading days in the season */
  days: number
  scenes: Scene[]
  books: StandaloneBook[]
  /** a softly glowing night piece per night she read herself to sleep in the season (T-0226) */
  nights: NightPiece[]
  /** how many nights she read to sleep in the season (the pieces stop at MAX_NIGHTS) */
  nightCount: number
  /** what doesn't fit on the page itself, for the fold-out flap */
  flap: { scenes: Scene[]; books: StandaloneBook[] }
}

/** The page a day belongs to. December starts a new year of pages. */
export function pageOf(day: string): { season: Season; year: number } {
  const y = Number(day.slice(0, 4))
  const m = Number(day.slice(5, 7))
  return { season: lookSeason(day), year: m === 12 ? y : y - 1 }
}

/** A night piece's label: "A lantern: you read yourself to sleep with Bedtime Fox 2 on 3 March 2027". */
export function nightText(n: Pick<NightPiece, 'kind' | 'day' | 'book'>): string {
  return `${NIGHT_WORD[n.kind]}: you read yourself to sleep with ${n.book.title} on ${dayWords(n.day)}`
}

/** "Winter 2026–27", "Spring 2027". */
export function pageLabel(season: Season, year: number): string {
  const name = season[0].toUpperCase() + season.slice(1)
  return season === 'winter' ? `${name} ${year}–${String(year + 1).slice(2)}` : `${name} ${year + 1}`
}

/** A sortable number for a page: year, then season. */
const rank = (p: { season: Season; year: number }) => p.year * 4 + SEASON_ORDER.indexOf(p.season)

/**
 * Every page from `start` (Winter 2026–27) up to `today`'s season, oldest first; this season's
 * page is always there, bare when she hasn't read yet. `start` is moved only by the dev demo.
 */
export function popupPages(all: readonly Book[], today: string, start = POPUP_START): PopupPage[] {
  if (today < start) return []
  const books = shelfBooks(all as Book[])
  const inRange = (d: string | undefined): d is string => !!d && d >= start && d <= today
  const first = rank(pageOf(start))
  const last = rank(pageOf(today))
  const pages: PopupPage[] = []
  for (let r = first; r <= last; r++)
    pages.push({ season: SEASON_ORDER[r % 4], year: Math.floor(r / 4), days: 0, scenes: [], books: [], nights: [], nightCount: 0, flap: { scenes: [], books: [] } })
  const at = (day: string) => pages[rank(pageOf(day)) - first]

  for (const d of christmasDays(books)) if (inRange(d)) at(d).days++

  // each sleep-read night lights a night piece on its season's page (T-0226, Hanna 17 December 2026)
  const byPage = new Map<number, Map<string, Book[]>>()
  for (const [d, list] of sleepNights(books)) {
    if (!inRange(d)) continue
    const r = rank(pageOf(d))
    const m = byPage.get(r) ?? new Map<string, Book[]>()
    m.set(d, list)
    byPage.set(r, m)
  }
  for (const [r, m] of byPage) Object.assign(pages[r - first], { nights: nightPieces(m, start, today), nightCount: m.size })

  const sleep = sleepReadIds(books)
  const rows = allSeries(books)
  const rowOf = new Map<string, (typeof rows)[number]>()
  for (const row of rows) for (const sl of row.slots) if (sl.book) rowOf.set(sl.book.id, row)
  const done = new Map(seriesFinishes(books, today, rows).map((s) => [s.row.key, s.day]))

  // each series: its books by the day she first finished them (books read before the first page
  // stand in its scene already, so book 3 is always the third piece)
  const seriesDays = new Map<string, Array<{ book: Book; day: string }>>()
  const finishes = allFinishes(books)
    .filter((f): f is { book: Book; day: string } => !!f.day && f.day <= today && !sleep.has(f.book.id))
    .sort((a, b) => a.day.localeCompare(b.day) || a.book.title.localeCompare(b.book.title))
  for (const f of finishes) {
    const row = rowOf.get(f.book.id)
    if (!row) {
      if (inRange(f.day)) at(f.day).books.push({ book: f.book, day: f.day })
      continue
    }
    const list = seriesDays.get(row.key) ?? []
    if (!list.some((x) => x.book.id === f.book.id)) list.push(f)
    seriesDays.set(row.key, list)
  }

  for (const row of rows) {
    const list = seriesDays.get(row.key)
    if (!list) continue
    const kind = sceneKind(row.slots.flatMap((s) => s.book?.genres ?? []))
    const names = PIECE_NAMES[kind]
    const ranks = new Set(list.filter((x) => x.day >= start).map((x) => rank(pageOf(x.day))))
    for (const r of ranks) {
      const page = pages[r - first]
      const pieces = list
        .filter((x) => rank(pageOf(x.day)) <= r)
        .map((x, i) => ({ book: x.book, day: x.day, n: i + 1, name: names[Math.min(i, names.length - 1)], isNew: rank(pageOf(x.day)) === r }))
      const fin = done.get(row.key)
      const finished = fin && fin >= start && rank(pageOf(fin)) <= r ? fin : undefined
      page.scenes.push({ key: row.key, name: row.name, kind, pieces, finishedDay: finished, finishedHere: !!finished && rank(pageOf(finished)) === r })
    }
  }

  for (const p of pages) {
    // the busiest scenes first: the most new pieces, then the most pieces
    p.scenes.sort((a, b) => countNew(b) - countNew(a) || b.pieces.length - a.pieces.length || a.name.localeCompare(b.name))
    p.flap = { scenes: p.scenes.slice(PAGE_SCENES), books: p.books.slice(PAGE_BOOKS) }
    p.scenes = p.scenes.slice(0, PAGE_SCENES)
    p.books = p.books.slice(0, PAGE_BOOKS)
  }
  return pages
}

const countNew = (s: Scene) => s.pieces.filter((p) => p.isNew).length

/** The page for today's season (the last one). */
export const currentPageIndex = (pages: readonly PopupPage[]) => Math.max(0, pages.length - 1)

/** Whether a page needs its fold-out flap. */
export const hasFlap = (p: PopupPage) => p.flap.scenes.length > 0 || p.flap.books.length > 0

/* ---- words ---------------------------------------------------------------------------- */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "3 March 2027". */
export function dayWords(day: string): string {
  return `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`
}

/** A piece's name and its label card: "Book Two (The Hollow Crown, book 2): finished 3 March 2027". */
export function pieceText(scene: Pick<Scene, 'name'>, piece: Pick<Piece, 'book' | 'day' | 'n'>): string {
  return `${piece.book.title} (${scene.name}, book ${piece.n}): finished ${dayWords(piece.day)}`
}

/** A stand-alone book's label: "The Quiet Sea: finished 3 March 2027". */
export function bookText(b: StandaloneBook): string {
  return `${b.book.title}: finished ${dayWords(b.day)}`
}

/** A finished series' pennant: "The Hollow Crown: the whole series, finished 3 March 2027". */
export function pennantText(scene: Pick<Scene, 'name' | 'finishedDay'>): string {
  return `${scene.name}: the whole series, finished ${dayWords(scene.finishedDay ?? '')}`
}

/** Under the title: "23 reading days, 4 books, 1 series finished", or the new-page line. */
export function pageLine(p: PopupPage): string {
  const scenes = [...p.scenes, ...p.flap.scenes]
  const books = [...p.books, ...p.flap.books].length + scenes.reduce((n, s) => n + countNew(s), 0)
  const finished = scenes.filter((s) => s.finishedHere).length
  if (books === 0 && p.days === 0) return `A new page for ${p.season}. Finish a book and it pops up here.`
  const parts = [`${p.days} reading ${p.days === 1 ? 'day' : 'days'}`, `${books} ${books === 1 ? 'book' : 'books'}`]
  if (finished) parts.push(`${finished} ${finished === 1 ? 'series' : 'series'} finished`)
  if (p.nightCount) parts.push(`${p.nightCount} ${p.nightCount === 1 ? 'night' : 'nights'} read to sleep`)
  return parts.join(', ')
}

/* ---- pull-tabs (Hanna, 17 December 2026) ------------------------------------------------- */

/** What a pull-tab moves: the starship flies, a door opens, the sun or the moon rises. */
export type PullKind = 'ship' | 'door' | 'sun' | 'moon'

export interface PullTab {
  kind: PullKind
  /** the scene it moves (ship, door) */
  scene?: string
  /** which page of the spread its tab sticks out of: 0 left, 1 right */
  side: 0 | 1
  /** "the sun rises" */
  what: string
}

const DOOR_WORDS: Record<Exclude<SceneKind, 'ship'>, string> = { castle: 'the castle door opens', town: 'the house door opens', garden: 'the cottage door opens' }

/**
 * A spread's pull-tabs, one or two, from what is on it: its first series scene (the starship
 * flies across, or the door of its first piece opens), then the sky's sun (spring, summer) or
 * moon (autumn, winter), which is always there on the right page.
 */
export function pullTabs(p: Pick<PopupPage, 'season' | 'scenes'>): PullTab[] {
  const tabs: PullTab[] = []
  const scene = p.scenes.find((s) => s.pieces.some((x) => x.n === 1))
  if (scene) tabs.push(scene.kind === 'ship' ? { kind: 'ship', scene: scene.key, side: 0, what: 'the starship flies across' } : { kind: 'door', scene: scene.key, side: 0, what: DOOR_WORDS[scene.kind] })
  const moon = p.season === 'winter' || p.season === 'autumn'
  tabs.push({ kind: moon ? 'moon' : 'sun', side: 1, what: moon ? 'the moon rises' : 'the sun rises' })
  return tabs
}

/* ---- the phone: one page at a time ------------------------------------------------------- */

export interface PhoneSpot {
  /** the season's page */
  at: number
  /** the side of its spread: 0 left, 1 right, 2 the fold-out flap */
  side: number
}

/**
 * One step on a phone (‹ › or a swipe): to the other side of the spread, then on to the next
 * season's left page (or back to the right page of the season before). `sides` is how many
 * sides this spread shows (2, or 3 with its flap unfolded). Null at either end of the book.
 */
export function phoneStep(spot: PhoneSpot, dir: 1 | -1, pages: number, sides = 2): PhoneSpot | null {
  const side = spot.side + dir
  if (side >= 0 && side < sides) return { at: spot.at, side }
  const at = spot.at + dir
  if (at < 0 || at >= pages) return null
  return { at, side: dir > 0 ? 0 : 1 }
}
