import type { Book } from '../library'
import { readingTree, seriesPond } from './corner'
import type { ReadingTree, SeriesPond } from './corner'
import type { GardenPath } from './path'
import { isGold } from './path'
import { realDay } from './seasons'
import type { Season } from './seasons'

/**
 * The garden album (Garden part 2, Hanna's choices of 29 November 2026): at the end of every
 * season the app makes a picture of her garden (the reading tree, the pond and the path) as it was
 * on the season's last day, collected in a small album per reading year. Nothing is stored: a page
 * is worked out again from her books whenever the album is opened, so it can always be redrawn
 * (and saved or shared as a picture, `snapshotImage.ts`).
 *
 * A year's album has five pages: the end of winter (the last day of February), of spring (31 May),
 * of summer (31 August), of autumn (30 November), and the year's end (31 December). A page appears
 * the day after its last day.
 */

export type AlbumPageId = 'winter' | 'spring' | 'summer' | 'autumn' | 'year-end'

export interface AlbumPage {
  /** `2026-spring` */
  id: string
  year: number
  page: AlbumPageId
  season: Season
  /** "Spring 2026" */
  label: string
  /** the season's last day: the garden as it was then */
  day: string
  tree: ReadingTree
  pond: SeriesPond | null
  /** the path's stones up to that day, oldest first: their colour, and gold for a finish */
  stones: Array<{ color: string; gold: boolean }>
}

const PAGES: ReadonlyArray<{ page: AlbumPageId; season: Season; label: string; end: (year: number) => string }> = [
  { page: 'winter', season: 'winter', label: 'Winter', end: (y) => (realDay(`${y}-02-29`) ? `${y}-02-29` : `${y}-02-28`) },
  { page: 'spring', season: 'spring', label: 'Spring', end: (y) => `${y}-05-31` },
  { page: 'summer', season: 'summer', label: 'Summer', end: (y) => `${y}-08-31` },
  { page: 'autumn', season: 'autumn', label: 'Autumn', end: (y) => `${y}-11-30` },
  { page: 'year-end', season: 'winter', label: 'Year’s end', end: (y) => `${y}-12-31` },
]

/** The last days of a year's album pages, in order. */
export const albumDays = (year: number) => PAGES.map((p) => ({ page: p.page, day: p.end(year) }))

/** A year's album: every page whose season is over by `today`, oldest first. */
export function yearAlbum(books: readonly Book[], path: GardenPath | null | undefined, year: number, today: string): AlbumPage[] {
  if (!year) return []
  const out: AlbumPage[] = []
  for (const p of PAGES) {
    const day = p.end(year)
    if (day >= today) continue
    out.push({
      id: `${year}-${p.page}`,
      year,
      page: p.page,
      season: p.season,
      label: `${p.label} ${year}`,
      day,
      tree: readingTree(books, year, p.season, day),
      pond: seriesPond(books, year, p.season, day),
      stones: (path?.stones ?? []).filter((s) => s.day <= day).map((s) => ({ color: s.color, gold: isGold(s) })),
    })
  }
  return out
}

/** When the next page comes: "31 May" for a year still under way, or null when the album is full. */
export function nextPageLine(year: number, today: string): string | null {
  const next = PAGES.find((p) => p.end(year) >= today)
  if (!next) return null
  const day = next.end(year)
  const month = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(day.slice(5, 7)) - 1]
  return `The next picture comes after ${Number(day.slice(8, 10))} ${month}.`
}

/** The line under a picture: "23 books · 2 series · 61 reading days". */
export function pageLine(p: AlbumPage): string {
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`
  const parts = [n(p.tree.books, 'book', 'books')]
  if (p.pond) parts.push(n(p.pond.series, 'series', 'series'))
  parts.push(n(p.stones.length, 'reading day', 'reading days'))
  return parts.join(' · ')
}

const SEEN_KEY = 'hrl-garden-album-seen'

/**
 * The newest page she hasn't seen on this device yet (only a "seen" mark is kept, on this device),
 * or null. The very first visit only remembers, so the pages that were already there don't all
 * call out at once.
 */
export function newPage(pages: readonly AlbumPage[], seen: string | null): AlbumPage | null {
  const last = pages[pages.length - 1]
  if (!last || seen === null || last.day <= seen) return null
  return last
}

export function readSeen(): string | null {
  try {
    return localStorage.getItem(SEEN_KEY)
  } catch {
    return null
  }
}

export function markSeen(day: string) {
  try {
    const was = localStorage.getItem(SEEN_KEY)
    if (!was || was < day) localStorage.setItem(SEEN_KEY, day)
  } catch {
    /* storage blocked: it calls out again next time, which is harmless */
  }
}
