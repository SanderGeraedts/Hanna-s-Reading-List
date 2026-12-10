import type { Book } from '../library'
import { localDay } from '../library'
import { addDays, isDay } from '../creatures/days'
import { finishedSeries } from '../finishParty'
import { allSeries } from '../seriesPage'
import type { SeriesRow } from '../seriesPage'
import { sleepReadIds } from '../sleepSeries'
import { allFinishes } from '../stats'
import { shelfBooks } from '../wishlist'
import { EARLIER_YEAR } from './numbers'

/**
 * The stepping-stone path (T-0135, D-0103): one stone for every day she read, in the colour of
 * the book she read most that day, gold on a day she finished a book, a lantern by the day a
 * series was finished and a bench after every 7th day in a row. Worked out from her books every
 * time and never saved (D-0103 §7): nothing here reads or writes the choice log.
 *
 * A sleep read counts for a stone and for a bench's run, never for a gold stone or a lantern
 * (Hanna, 28 November 2026). A wish never counts for anything.
 */

/** A kept day's stone (D-0110 §5): plain grey, no book, no colour of its own. */
export const KEPT_STONE = '#9a9a9a'

/** A repaired day's stone (skip days, 30 November 2026): pale, with a little shield; no book, no colour of its own. */
export const REPAIRED_STONE = '#e4e0d8'

/** What can stand on or beside a stone. Later features add their own kind (D-0103 §8). */
export type MarkKind = 'gold' | 'lantern' | 'bench' | 'shield' | (string & {})

export interface StoneMark {
  kind: MarkKind
  /** gold: the books finished that day, latest added first */
  books?: readonly Book[]
  /** lantern: the series finished that day */
  series?: readonly string[]
  /** gold: a book of a series was finished, so a lantern may one day stand by it */
  inSeries?: boolean
  /** lantern, bench: the place on the route the mark stands in, kept free of stones (T-0135 review, fix 4) */
  place?: number
  /** tree: the Choice tree's garden path steps picked for that day's finish (T-0190), 1 … 5 */
  steps?: number[]
}

export interface Stone {
  /** yyyy-mm-dd */
  day: string
  /** the spine colour of the book she read most that day (D-0103 §2) */
  color: string
  /** that book; none on a kept day (the book was removed, T-0143, D-0110 §5) */
  book?: Book
  /** gold, lantern, bench… — a list, so a later mark needs no new shape */
  marks: StoneMark[]
}

export interface PathStone extends Stone {
  /** its place along the year's route: a missed day or run is one place of grass (T-0135 Design §1) */
  place: number
}

export interface GardenPath {
  year: number
  stones: PathStone[]
  gold: number
  lanterns: number
  benches: number
}

export const markOf = (s: Stone, kind: MarkKind): StoneMark | undefined => s.marks.find((m) => m.kind === kind)
export const hasMark = (s: Stone, kind: MarkKind): boolean => s.marks.some((m) => m.kind === kind)
export const isGold = (s: Stone) => hasMark(s, 'gold')

/** A bench after every this many stone days in a row (D-0103 §5). */
export const BENCH_RUN = 7

/** The day a series was finished: the latest first finish among its books, if any is known. */
function seriesDay(row: SeriesRow): string | undefined {
  let day: string | undefined
  for (const slot of row.slots) {
    const first = [...(slot.book?.finished ?? [])].filter(isDay).sort()[0]
    if (first && (!day || first > day)) day = first
  }
  return day
}

/** A finished series and the day it was finished (the lantern rule, D-0103 §4). */
export interface SeriesFinish {
  row: SeriesRow
  /** yyyy-mm-dd: the latest first finish among its books */
  day: string
}

/**
 * **The one function** for "which series did she finish, and when" (D-0103 §4, D-0127 §1): the
 * finishing party's own rule (2+ books, every book that is out read, never a sleep series), dated
 * by the latest first finish. The lanterns and the orchestra both count with it, oldest first.
 */
export function seriesFinishes(all: readonly Book[], today = localDay(), rows: readonly SeriesRow[] = allSeries(shelfBooks(all as Book[]))): SeriesFinish[] {
  const out: SeriesFinish[] = []
  for (const row of rows) {
    const first = row.slots.find((sl) => sl.book)?.book
    if (!first || !finishedSeries(first, all as Book[], today)) continue
    const day = seriesDay(row)
    if (day && day <= today) out.push({ row, day })
  }
  return out.sort((a, b) => a.day.localeCompare(b.day) || a.row.name.localeCompare(b.row.name))
}

interface DayRead {
  book: Book
  amount: number
}

/**
 * Every stone, all years, oldest first. `today` keeps out anything dated after it. This is the
 * per-day lookup later features call (item 4, "Your week"): `stonesByDay` wraps it in a map.
 */
export function pathStones(
  all: readonly Book[],
  today = localDay(),
  kept?: ReadonlySet<string>,
  combo?: ReadonlySet<string>,
  repaired?: ReadonlySet<string>,
  tree?: ReadonlyMap<string, readonly number[]>,
): Stone[] {
  const books = shelfBooks(all as Book[])
  const sleep = sleepReadIds(books)
  const reads = new Map<string, DayRead[]>()
  const finishes = new Map<string, Book[]>()
  for (const book of books)
    for (const [day, amount] of Object.entries(book.readingLog ?? {})) {
      if (!(amount > 0) || !isDay(day) || day > today) continue
      const list = reads.get(day) ?? []
      list.push({ book, amount })
      reads.set(day, list)
    }
  for (const f of allFinishes(books)) {
    if (!f.day || !isDay(f.day) || f.day > today) continue
    const list = finishes.get(f.day) ?? []
    if (!list.includes(f.book)) list.push(f.book)
    finishes.set(f.day, list)
  }

  const rows = allSeries(books)
  const inSeries = new Set(rows.flatMap((r) => r.slots.flatMap((sl) => (sl.book ? [sl.book.id] : []))))
  // a kept day (a removed book's reading day, D-0110) with nothing else on it: a plain grey stone
  const keptOnly = [...(kept ?? [])].filter((d) => isDay(d) && d <= today && !reads.has(d) && !finishes.has(d))
  // a repaired day (skip days) with nothing else on it: a pale stone with a shield, which keeps the bench's run going
  const repairedOnly = new Set([...(repaired ?? [])].filter((d) => isDay(d) && d <= today && !reads.has(d) && !finishes.has(d) && !keptOnly.includes(d)))
  const days = [...new Set([...reads.keys(), ...finishes.keys(), ...keptOnly, ...repairedOnly])].sort()
  const stones: Stone[] = []
  for (const day of days) {
    const done = finishes.get(day) ?? []
    const pool: DayRead[] = [...(reads.get(day) ?? [])]
    if (repairedOnly.has(day)) {
      stones.push({ day, color: REPAIRED_STONE, marks: [{ kind: 'shield' }] })
      continue
    }
    if (pool.length === 0 && done.length === 0) {
      stones.push({ day, color: KEPT_STONE, marks: [] })
      continue
    }
    for (const b of done) if (!pool.some((r) => r.book === b)) pool.push({ book: b, amount: 0 })
    // the nightly sleep read only colours a day she read nothing else (D-0103 §2)
    const awake = pool.filter((r) => !sleep.has(r.book.id))
    const choose = awake.length ? awake : pool
    choose.sort(
      (a, b) =>
        b.amount - a.amount ||
        Number(done.includes(b.book)) - Number(done.includes(a.book)) ||
        a.book.title.localeCompare(b.book.title) ||
        a.book.id.localeCompare(b.book.id),
    )
    const top = choose[0].book
    const marks: StoneMark[] = []
    const gold = done.filter((b) => !sleep.has(b.id)).sort((a, b) => b.addedAt - a.addedAt || a.title.localeCompare(b.title))
    if (gold.length) marks.push({ kind: 'gold', books: gold, inSeries: gold.some((b) => inSeries.has(b.id)) })
    stones.push({ day, color: top.color, book: top, marks })
  }

  // lanterns: by the stone of the day each finished series was finished
  const byDay = new Map(stones.map((s) => [s.day, s]))
  // the finishing party's own rule for a finished series (T-0134, D-0102 §4), so the two never disagree
  for (const { row, day } of seriesFinishes(all, today, rows)) {
    const stone = byDay.get(day)
    if (!stone) continue
    const had = markOf(stone, 'lantern')
    if (had) had.series = [...(had.series ?? []), row.name]
    else stone.marks.push({ kind: 'lantern', series: [row.name] })
  }

  // golden notes (T-0156, D-0126 §2): a day she practised and read a book of her shelf that isn't a sleep read
  if (combo?.size) for (const s of stones) if (combo.has(s.day)) s.marks.push({ kind: 'note' })

  // the Choice tree's garden path steps (T-0190): by the stone of the finish each was picked for
  if (tree?.size)
    for (const s of stones) {
      const steps = tree.get(s.day)
      if (steps?.length) s.marks.push({ kind: 'tree', steps: [...steps] })
    }

  // benches: after every 7th stone day in a row; a missed day starts the count again
  let run = 0
  let prev = ''
  for (const s of stones) {
    run = prev && addDays(prev, 1) === s.day ? run + 1 : 1
    prev = s.day
    // a repaired day keeps the run going but gets no bench of its own (no rewards)
    if (run % BENCH_RUN === 0 && !hasMark(s, 'shield')) s.marks.push({ kind: 'bench' })
  }
  return stones
}

/** The stones by day, for anything outside the garden that wants a day's stone. */
export const stonesByDay = (books: readonly Book[], today = localDay(), kept?: ReadonlySet<string>): Map<string, Stone> =>
  new Map(pathStones(books, today, kept).map((s) => [s.day, s]))

/**
 * The places a stone keeps free after it, for marks to stand in beside it, never on a stone
 * (T-0135 review, fix 4): one after a gold stone of a series book (where a lantern may stand, now
 * or later) and one after a bench's stone. Both depend only on that day and the days before it,
 * so a mark arriving or leaving never moves a stone.
 */
export function marksRoom(s: Stone): { lantern?: number; bench?: number; room: number } {
  let room = 0
  const out: { lantern?: number; bench?: number; room: number } = { room: 0 }
  if (markOf(s, 'gold')?.inSeries) out.lantern = ++room
  if (hasMark(s, 'bench')) out.bench = ++room
  out.room = room
  return out
}

/**
 * One path per reading year (D-0103 §6), each stone with its place along the route: the next
 * place after yesterday's stone (and after the places its marks keep), or one place of grass
 * further after a missed day or run. A stone's place depends only on the days before it, so
 * tomorrow never moves today's stone.
 */
export function yearPaths(stones: readonly Stone[]): Map<number, GardenPath> {
  const out = new Map<number, GardenPath>()
  for (const s of stones) {
    const year = Number(s.day.slice(0, 4))
    if (year === EARLIER_YEAR) continue
    let path = out.get(year)
    if (!path) out.set(year, (path = { year, stones: [], gold: 0, lanterns: 0, benches: 0 }))
    const last = path.stones.at(-1)
    const after = last ? last.place + 1 + marksRoom(last).room : 0
    const place = !last ? 0 : addDays(last.day, 1) === s.day ? after : after + 1
    const room = marksRoom(s)
    const marks = s.marks.map((m) =>
      m.kind === 'lantern' && room.lantern ? { ...m, place: place + room.lantern } : m.kind === 'bench' && room.bench ? { ...m, place: place + room.bench } : { ...m },
    )
    path.stones.push({ ...s, marks, place })
    if (hasMark(s, 'gold')) path.gold++
    if (hasMark(s, 'lantern')) path.lanterns++
    if (hasMark(s, 'bench')) path.benches++
  }
  return out
}
