import type { Book } from '../library'
import { localDay, timesRead } from '../library'
import { GENRES } from '../genres'
import { allSeries } from '../seriesPage'
import type { SeriesRow } from '../seriesPage'
import { isSleepRead } from '../sleepSeries'
import { notOutYet } from '../upcoming'
import { startDays } from '../bookshop/rescue'
import { mixedHash, seededHash } from './hash'
import { SERIES_EGGS_START } from './numbers'
import { SPECIES, speciesById } from './species'
import type { SpeciesId, Tier } from './species'

/**
 * Series eggs (T-0136, D-0104 §6–11): starting book 1 of a series of 2+ books on or after
 * SERIES_EGGS_START gives a special egg. It wobbles more with every book of the series read,
 * and hatches inside the big "Series finished!" party once every book of the series is read.
 * Its creature comes from the series' genre. Worked out from her books, never stored; the hatch
 * itself is the existing `hatch` event with the egg's id.
 */

/**
 * The genre → creature table (T-0136 Design §3, with Hanna's answer of 28 November 2026: a
 * fantasy series has one legendary to hope for, the book dragon; the unicorn stays a normal
 * egg's surprise). A seeded hash of the egg id picks one creature from the line.
 */
export const GENRE_SPECIES: Readonly<Record<string, readonly SpeciesId[]>> = {
  Fantasy: ['book-dragon', 'red-fox', 'axolotl'],
  Romance: ['otter', 'red-panda', 'cat'],
  'Science fiction': ['platypus', 'axolotl', 'emperor-penguin'],
  Dystopian: ['hedgehog', 'polar-bear', 'african-penguin'],
  Mystery: ['cat', 'red-fox', 'library-owl'],
  Thriller: ['red-fox', 'hedgehog', 'ring-tailed-lemur'],
  Crime: ['cat', 'red-panda', 'ring-tailed-lemur'],
  Horror: ['hedgehog', 'axolotl', 'ring-tailed-lemur'],
  Mythology: ['red-fox', 'ring-tailed-lemur', 'starlight-unicorn'],
  'Historical fiction': ['red-squirrel', 'hedgehog', 'koala'],
  Adventure: ['adelie-penguin', 'polar-bear', 'emperor-penguin'],
  'Young adult': ['red-panda', 'axolotl', 'capybara'],
  "Children's": ['red-squirrel', 'hedgehog', 'koala', 'bookmark-fox'],
  Classics: ['cat', 'red-squirrel', 'giant-panda'],
  Humour: ['capybara', 'platypus', 'adelie-penguin'],
  'Graphic novel': ['red-panda', 'giant-panda', 'platypus'],
  Poetry: ['otter', 'giant-panda', 'red-panda'],
  Biography: ['koala', 'giant-panda', 'emperor-penguin'],
  'Self-help': ['capybara', 'koala', 'giant-panda'],
  'Non-fiction': ['adelie-penguin', 'platypus', 'polar-bear'],
}

/**
 * The id of a series' egg: `m:segg-<seeded hash of the id of its first book, base 36>`. Keyed on
 * the book, not the series' name, so renaming the series or fixing a typo in it never gives a
 * second egg (T-0136 test send-back). Book ids never change.
 */
export const seriesEggId = (firstBookId: string) => `m:segg-${seededHash(firstBookId).toString(36)}`

export const isSeriesEggId = (id: string) => /^m:segg-[a-z0-9]+$/.test(id)

/** The genre most of the series' books have; a tie goes by the order of GENRES. Null when none has one. */
export function seriesGenre(books: readonly Book[]): string | null {
  const count = new Map<string, number>()
  for (const b of books) for (const g of new Set(b.genres ?? [])) count.set(g, (count.get(g) ?? 0) + 1)
  let best: string | null = null
  let most = 0
  for (const g of GENRES) {
    const n = count.get(g) ?? 0
    if (n > most) {
      best = g
      most = n
    }
  }
  return best
}

/** The creature a series egg hatches: from its genre's line, or from every creature without a genre. */
export function seriesEggSpecies(id: string, genre: string | null): SpeciesId {
  const list = (genre && GENRE_SPECIES[genre]) || SPECIES.map((s) => s.id)
  return list[mixedHash(`species:${id}`) % list.length]
}

const isRead = (b: Book) => b.status === 'read' || timesRead(b) > 0

/** Every book of the series that is out has been read, and none is announced: the series is complete. */
export function seriesComplete(row: SeriesRow): boolean {
  return row.slots.every((s) => !!s.book && isRead(s.book))
}

/**
 * Every book that is out has been read, but another is announced: "All caught up!" (Hanna, 28
 * November 2026). The book that comes next, with its number when known.
 */
export function announcedNext(row: SeriesRow, today = localDay()): { book: Book; index?: number } | null {
  for (const s of row.slots) {
    if (!s.book) return null
    if (isRead(s.book)) continue
    return notOutYet(s.book, today) ? { book: s.book, index: s.index } : null
  }
  return null
}

/** The day the series became completely read: the latest first finish of its books, or null. */
export function completedOn(row: SeriesRow): string | null {
  if (!row.slots.every((s) => !!s.book && isRead(s.book))) return null
  const firsts = row.slots.map((s) => [...(s.book!.finished ?? [])].sort()[0])
  if (firsts.some((d) => !d)) return null
  return firsts.sort().at(-1)!
}

export interface SeriesEgg {
  id: string
  /** the series' name */
  label: string
  /** the series' key (as in `seriesGroups`) */
  key: string
  /** the day it was earned: book 1's first start */
  day: string
  /** books of the series read */
  read: number
  /** books of the series that are out (one dot each) */
  out: number
  /** read ÷ out, 0..1 */
  wobble: number
  /** every book read: it hatches in the series party */
  ready: boolean
  /** the day the series was completely read, when ready */
  readyDay: string | null
  /** the books still to come out, when every book that is out is read */
  waitingFor: { book: Book; index?: number } | null
  genre: string | null
  species: SpeciesId
  tier: Tier
}

const bookDays = (b: Book) => [...startDays(b), ...(b.finished ?? []), ...Object.keys(b.readingLog ?? {}).filter((d) => (b.readingLog?.[d] ?? 0) > 0)]

/**
 * Every series egg she has earned up to `today`, oldest first. A series counts when it has 2 or
 * more books on her shelf, is not a sleep series, its first book (number 1, or the first of an
 * unnumbered series) was the first she started, on or after SERIES_EGGS_START, and no book of it
 * was started, read or finished before that day.
 */
export function seriesEggs(books: Book[], today = localDay(), start = SERIES_EGGS_START): SeriesEgg[] {
  const out: SeriesEgg[] = []
  for (const row of allSeries(books)) {
    const members = row.slots.flatMap((s) => (s.book ? [s.book] : []))
    if (row.total < 2 || members.some((b) => isSleepRead(b, books))) continue
    const first = row.slots[0]
    if (!first.book || (first.index !== undefined && first.index !== 1)) continue
    const begun = startDays(first.book)[0]
    if (!begun || begun < start || begun > today) continue
    const earliest = members.flatMap(bookDays).sort()[0]
    if (earliest && earliest < begun) continue // another book of the series came first
    // a book of it read without any dates was read before: she was already in this series
    if (members.some((b) => isRead(b) && !b.finished?.length)) continue
    const read = members.filter(isRead).length
    const outCount = row.slots.filter((s) => !s.book || isRead(s.book) || !notOutYet(s.book, today)).length
    const ready = seriesComplete(row)
    const id = seriesEggId(first.book.id)
    const genre = seriesGenre(members)
    const species = seriesEggSpecies(id, genre)
    out.push({
      id,
      label: row.name,
      key: row.key,
      day: begun,
      read,
      out: Math.max(1, outCount),
      wobble: outCount > 0 ? Math.min(1, read / outCount) : 0,
      ready,
      readyDay: ready ? completedOn(row) : null,
      waitingFor: ready ? null : read >= outCount ? announcedNext(row, today) : null,
      genre,
      species,
      tier: speciesById(species).tier,
    })
  }
  return out.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.id < b.id ? -1 : 1))
}

/**
 * The days on which she completely finished a series (2+ books, every book read, not a sleep
 * series), oldest first: each one grows every series creature hatched before it (D-0104 §11).
 */
export function seriesFinishDays(books: Book[]): string[] {
  const days: string[] = []
  for (const row of allSeries(books)) {
    if (row.total < 2) continue
    const members = row.slots.flatMap((s) => (s.book ? [s.book] : []))
    if (members.some((b) => isSleepRead(b, books))) continue
    const day = completedOn(row)
    if (day) days.push(day)
  }
  return days.sort()
}
