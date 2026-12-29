import type { Book } from '../library'
import { localDay } from '../library'
import { sleepReadIds } from '../sleepSeries'
import { allFinishes } from '../stats'
import type { ChoiceEvent } from '../creatures/choices'
import { EARLIER_YEAR, GARDEN_ITEMS, itemSpec, GROWN_FROM, GROW_READING_DAYS, REREAD_CAP, REREAD_STEP, SPROUT_SCALE, YOUNG_FROM } from './numbers'
import type { GardenItemId } from './numbers'
import { blooming, kindOf } from './plants'
import type { PlantKind } from './plants'
import { seasonOf } from './seasons'
import type { Season } from './seasons'
import { weatherOf } from './weather'
import type { GardenWeather } from './weather'
import { readingSoFar, sceneryFor } from './scenery'
import type { SceneryId } from './scenery'
import { doneToday } from './kindness'
import type { KindnessId } from './kindness'
import { pathStones, yearPaths } from './path'
import type { GardenPath } from './path'
import { comboDays, yearMusic } from './music'
import type { YearMusic } from './music'
import { readingDays } from '../keptDays'
import { yearCorner } from './corner'
import type { YearCorner } from './corner'
import { pathGifts, treeGifts } from '../tree/choiceTree'
import type { Tree } from '../tree/store'

/**
 * The reading garden, worked out from her shelf and her reading log (T-0060,
 * D-0050 §1): every finished book is a plant, the book decides its kind, her
 * reading grows it, a re-read makes it bigger, and what she unlocks stands there
 * by itself (D-0156); the map (`mapLayout.ts`) finds each thing its place. Nothing of the creatures is read or written here.
 */

export type Stage = 'sprout' | 'young' | 'grown'

export interface Plant {
  /** the book's id; also its key in the choice log */
  id: string
  book: Book
  kind: PlantKind
  /** the year garden it belongs to; 0 for finishes with no day */
  year: number
  /** the day it was first finished, when known */
  since?: string
  /** how often the book has been finished (a re-read grows this plant, D-0050 §5) */
  reads: number
  /** 0..1, from the reading days since it was finished */
  growth: number
  stage: Stage
  /** how big it is drawn, 1 being a full-grown plant read once */
  scale: number
  /** a sleep read: night-blooming (D-0050 §6) */
  night: boolean
  /** showing flowers in this season */
  blooming: boolean
}

export interface YearGarden {
  /** the reading year, or 0 for the garden of finishes with no day */
  year: number
  /** "2026" or "Earlier" */
  label: string
  /** in the order she finished the books */
  plants: Plant[]
  /** how many plants show flowers right now */
  blooming: number
  /** the stepping-stone path through this year (T-0135, D-0103); none for "Earlier" or a year with no reading day */
  path?: GardenPath
  /** golden notes, the bandstand and the orchestra (T-0156, D-0126, D-0127); none without a bandstand or musician */
  music?: YearMusic
  /** the reading tree, the series pond and the reading bench (Garden part 1); none for "Earlier" */
  corner?: YearCorner
}

export interface NextUnlock {
  item: GardenItemId
  name: string
  books: number
  toGo: number
}

export interface Garden {
  today: string
  season: Season
  /** the day's weather, invented from the day and never fetched (D-0083 §1) */
  weather: GardenWeather
  /** the scenery that has arrived with her reading, in the order it arrived (D-0083 §2) */
  scenery: SceneryId[]
  /** the small kindnesses already done today (D-0083 §3) */
  kindness: KindnessId[]
  /** the year gardens, newest year first, "Earlier" last */
  years: YearGarden[]
  /** every plant, all years */
  plants: number
  /** finished books all time, which is what unlocks the garden items */
  finished: number
  unlocked: GardenItemId[]
  /** the unlocked items that show right now: a seasonal one only in its own season (T-0066) */
  available: GardenItemId[]
  /** the next item to unlock, or null when she has them all */
  next: NextUnlock | null
}

export interface GardenOptions {
  /** her kept days (T-0143, D-0110): reading days of books she removed, for the plants' growth */
  kept?: ReadonlySet<string>
  /** her practised days (T-0156, D-0125), for golden notes, the bandstand and the year's concert */
  practice?: ReadonlySet<string>
  /** her repaired days (skip days): a pale stone with a shield on the path, keeping the benches' run */
  repaired?: ReadonlySet<string>
  /** her 🌳 Choice tree picks (T-0190): its garden path steps stand by their finish's stone */
  tree?: Tree
  /** her seat in the orchestra, for each year's instrument (T-0281) */
  seat?: string
  /** the device's day; the season follows it */
  today?: string
  /** another season than the real one: only for trying one on the dev server (D-0156 §5) */
  season?: Season
  /** her town's weather when the room's window has it (D-0135); else the garden's own */
  weather?: GardenWeather
  /** also this year's garden before she has read or finished anything in it (the garden page) */
  now?: boolean
}

/** Every day she read something, oldest first (a day with a share of more than nothing). */
export function readingDayList(books: readonly Book[], kept?: ReadonlySet<string>): string[] {
  return [...readingDays(books, kept)].sort()
}

/**
 * Growth 0..1 for a plant finished on `since`, from the reading days after it
 * (D-0050 §4). `logged` is whether the book itself has a reading log: a book
 * finished before the app kept one (and a finish with no day at all) starts
 * fully grown, so old years are not a field of sprouts.
 */
export function growthOf(since: string | undefined, readingDays: readonly string[], logged = true): number {
  if (!since || !logged || readingDays.length === 0) return 1
  let read = 0
  for (const day of readingDays) if (day > since) read++
  return Math.min(1, read / GROW_READING_DAYS)
}

export const stageOf = (growth: number): Stage => (growth < YOUNG_FROM ? 'sprout' : growth < GROWN_FROM ? 'young' : 'grown')

/** How big a plant is drawn: from a sprout up to full size, plus a step per re-read. */
export function scaleOf(growth: number, reads: number): number {
  const grown = SPROUT_SCALE + (1 - SPROUT_SCALE) * growth
  const extra = 1 + REREAD_STEP * Math.min(REREAD_CAP, Math.max(0, reads - 1))
  return grown * extra
}

const yearLabel = (year: number) => (year === EARLIER_YEAR ? 'Earlier' : String(year))

/** The whole garden. `log` is her choice log (D-0052); without it nothing is done today. */
export function deriveGarden(books: readonly Book[], log: readonly ChoiceEvent[] = [], opts: GardenOptions = {}): Garden {
  const today = opts.today ?? localDay()
  const season = opts.season ?? seasonOf(today) ?? 'winter'
  const sleep = sleepReadIds(books as Book[])
  const readingDays = readingDayList(books, opts.kept)

  // one plant per finished book: its first finish decides the year, every finish counts as a read
  const first = new Map<string, { book: Book; since?: string; reads: number }>()
  for (const f of allFinishes(books as Book[])) {
    const had = first.get(f.book.id)
    if (!had) first.set(f.book.id, { book: f.book, since: f.day, reads: 1 })
    else {
      had.reads++
      if (f.day && (!had.since || f.day < had.since)) had.since = f.day
    }
  }

  const byYear = new Map<number, Array<{ book: Book; since?: string; reads: number }>>()
  for (const p of first.values()) {
    const year = p.since ? Number(p.since.slice(0, 4)) : EARLIER_YEAR
    const list = byYear.get(year) ?? []
    list.push(p)
    byYear.set(year, list)
  }

  const years: YearGarden[] = []
  for (const [year, list] of byYear) {
    // in the order she finished the books, and only that (D-0071 §1)
    list.sort((a, b) => (a.since ?? '').localeCompare(b.since ?? '') || a.book.addedAt - b.book.addedAt || a.book.id.localeCompare(b.book.id))
    const plants = list.map((p): Plant => {
      const kind = kindOf(p.book)
      const night = sleep.has(p.book.id)
      const growth = growthOf(p.since, readingDays, Object.keys(p.book.readingLog ?? {}).length > 0)
      return {
        id: p.book.id,
        book: p.book,
        kind,
        year,
        since: p.since,
        reads: p.reads,
        growth,
        stage: stageOf(growth),
        scale: scaleOf(growth, p.reads),
        night,
        blooming: blooming(kind, season, { night, reads: p.reads }),
      }
    })
    years.push({
      year,
      label: yearLabel(year),
      plants,
      blooming: plants.filter((p) => p.blooming).length,
    })
  }
  // the stepping-stone path (D-0103): each year garden gets its own, and a year she read in but
  // finished nothing in still gets a garden, with only its path
  const combo = comboDays(books, opts.practice ?? new Set(), today)
  const treeSteps = opts.tree ? pathGifts(treeGifts(opts.tree, books, today)) : undefined
  for (const [year, path] of yearPaths(pathStones(books, today, opts.kept, combo, opts.repaired, treeSteps))) {
    const had = years.find((y) => y.year === year)
    if (had) had.path = path
    else
      years.push({
        year,
        label: yearLabel(year),
        plants: [],
        blooming: 0,
        path,
      })
  }
  const thisYear = Number(today.slice(0, 4))
  if (opts.now && !years.some((y) => y.year === thisYear)) years.push({ year: thisYear, label: yearLabel(thisYear), plants: [], blooming: 0 })
  // music (T-0156): every reading year's bandstand and orchestra, worked out, never saved
  for (const y of years) {
    if (y.year === EARLIER_YEAR) continue
    const music = yearMusic(books, y.year, opts.practice ?? new Set(), combo, today, opts.seat)
    if (music.bandstand !== null || music.musicians.length > 0 || music.practiceDays > 0) y.music = music
    // the reading corner (Garden part 1): every reading year keeps its own tree; worked out, never saved
    y.corner = yearCorner(books, y.year, season, today)
  }
  // newest year first, "Earlier" last
  years.sort((a, b) => (a.year === EARLIER_YEAR ? 1 : b.year === EARLIER_YEAR ? -1 : b.year - a.year))

  // today's kindnesses (D-0083 §3), in the garden she is reading in now: a watered plant is in flower today.
  // Which one it is depends on the map (`gardenJobs.ts`)
  const kindness = [...doneToday(log, today)]
  const tended = years.find((y) => y.year === thisYear) ?? years[0]
  if (kindness.includes('water') && tended && tended.blooming < tended.plants.length) tended.blooming++

  const finished = first.size
  const unlocked: GardenItemId[] = GARDEN_ITEMS.filter((i) => finished >= i.books).map((i) => i.id)
  // a seasonal item is unlocked for good, but only stands in the garden in its own season
  const available = unlocked.filter((id) => {
    const season_ = itemSpec(id).season
    return season_ === null || season_ === season
  })
  const nextItem = GARDEN_ITEMS.find((i) => finished < i.books)
  // what her reading has brought to the garden all by itself (D-0083 §2)
  const so = readingSoFar(finished, readingDays.length)
  return {
    today,
    season,
    weather: opts.weather ?? weatherOf(today),
    scenery: sceneryFor(so),
    kindness,
    years,
    plants: first.size,
    finished,
    unlocked,
    available,
    next: nextItem ? { item: nextItem.id, name: nextItem.name, books: nextItem.books, toGo: nextItem.books - finished } : null,
  }
}

/** The year garden to show first: this year when she has one, else the newest. */
export function startYear(garden: Garden, today = garden.today): number | null {
  if (!garden.years.length) return null
  const year = Number(today.slice(0, 4))
  return garden.years.some((y) => y.year === year) ? year : garden.years[0].year
}

export const yearOf = (garden: Garden, year: number | null): YearGarden | null => garden.years.find((y) => y.year === year) ?? null
