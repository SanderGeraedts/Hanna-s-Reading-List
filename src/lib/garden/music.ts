import type { Book } from '../library'
import { localDay } from '../library'
import { addDays, isDay } from '../creatures/days'
import { seriesGenre } from '../creatures/seriesEggs'
import { sleepReadIds } from '../sleepSeries'
import { allFinishes } from '../stats'
import { shelfBooks } from '../wishlist'
import { FAMILY_OF, instrumentForSeries } from '../music/instruments'
import type { Instrument as SeriesInstrument } from '../music/instruments'
import type { Family, Instrument } from '../music/instruments'
import { seatIn } from '../music/seat'
import type { HerInstrument } from '../music/seat'
import { seriesFinishes } from './path'

/**
 * Music in the garden (T-0156, D-0126, D-0127): golden notes, the bandstand and the orchestra,
 * all worked out from her books and her practice ticks (D-0125), never saved.
 *
 * Sleep reads never count: not for a combo day, a golden note, the bandstand or a musician.
 */

/** The 7th combo day in a row in a reading year earns that year's bandstand (D-0126 §3). */
export const BANDSTAND_RUN = 7
/** At most this many seats in the bandstand in 3D, her own included (D-0127 §5). */
export const BANDSTAND_SEATS = 16

/**
 * Combo days (D-0126 §1): practised days on which she read (`> 0`) or finished a book on her shelf
 * (never a wish) that is not a sleep read. A kept day alone never counts (D-0110 §5: no reward).
 */
export function comboDays(all: readonly Book[], practice: ReadonlySet<string>, today = localDay()): Set<string> {
  const out = new Set<string>()
  if (!practice.size) return out
  const books = shelfBooks(all as Book[])
  const sleep = sleepReadIds(books)
  for (const b of books) {
    if (sleep.has(b.id)) continue
    for (const [day, amount] of Object.entries(b.readingLog ?? {})) if (amount > 0 && isDay(day) && day <= today && practice.has(day)) out.add(day)
  }
  for (const f of allFinishes(books)) if (f.day && isDay(f.day) && f.day <= today && !sleep.has(f.book.id) && practice.has(f.day)) out.add(f.day)
  return out
}

/**
 * The day a year's garden earned its bandstand: the 7th combo day in a row in that year (a missed
 * day starts the count again; the count never runs over New Year), or null. Once earned it stays,
 * wherever the run lies (D-0126 §3).
 */
export function bandstandDay(combo: ReadonlySet<string>, year: number): string | null {
  const days = [...combo].filter((d) => d.startsWith(`${year}-`)).sort()
  let run = 0
  let prev = ''
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1
    prev = d
    if (run >= BANDSTAND_RUN) return d
  }
  return null
}

export interface Musician {
  /** stable: the series' key, for "seen" marks */
  id: string
  /** the series' name */
  series: string
  /** the day the series was finished */
  day: string
  genre: string | null
  instrument: Instrument
  family: Family
  /** for a standalones musician (Hanna, 3 Dec 2026): the five standalones that brought it, in finishing order */
  standalones?: string[]
}

/** Every this many finished standalones bring one musician; the count carries over between years. */
export const STANDALONES_PER_MUSICIAN = 5

export interface StandaloneFinish {
  book: Book
  day: string
}

/**
 * Finished standalones, oldest first (Hanna, 3 Dec 2026): books on her shelf with no series name
 * at all (a one-book series counts as a series), every dated finish (rereads too), never a sleep
 * read, never after today.
 */
export function standaloneFinishes(all: readonly Book[], today = localDay()): StandaloneFinish[] {
  const books = shelfBooks(all as Book[])
  const sleep = sleepReadIds(books)
  const out: StandaloneFinish[] = []
  for (const f of allFinishes(books.filter((b) => !b.series?.trim() && !sleep.has(b.id))))
    if (f.day && isDay(f.day) && f.day <= today) out.push({ book: f.book, day: f.day })
  return out.sort((a, b) => a.day.localeCompare(b.day) || a.book.title.localeCompare(b.book.title))
}

interface StandaloneGroup {
  id: string
  /** the day of the 5th standalone: the day the musician joins */
  day: string
  titles: string[]
}

/** The standalones musicians, all years: one per 5 finished standalones, dated by the 5th. */
function standaloneGroups(all: readonly Book[], today: string): StandaloneGroup[] {
  const f = standaloneFinishes(all, today)
  const out: StandaloneGroup[] = []
  for (let i = STANDALONES_PER_MUSICIAN; i <= f.length; i += STANDALONES_PER_MUSICIAN) {
    const five = f.slice(i - STANDALONES_PER_MUSICIAN, i)
    out.push({ id: `standalones-${i / STANDALONES_PER_MUSICIAN}`, day: five[five.length - 1].day, titles: five.map((x) => x.book.title) })
  }
  return out
}

/** Standalones still to finish before the next standalones musician joins (1 to 5). */
export const standalonesToGo = (all: readonly Book[], today = localDay()) =>
  STANDALONES_PER_MUSICIAN - (standaloneFinishes(all, today).length % STANDALONES_PER_MUSICIAN)

/** The year's interludes for the concert programme: its finished standalones' titles, in finishing order. */
export const interludes = (all: readonly Book[], year: number, today = localDay()) =>
  standaloneFinishes(all, today)
    .filter((f) => f.day.startsWith(`${year}-`))
    .map((f) => f.book.title)

/** The years in which a standalones musician joined. */
export const standaloneYears = (all: readonly Book[], today = localDay()) => standaloneGroups(all, today).map((g) => Number(g.day.slice(0, 4)))

/**
 * The year's orchestra (D-0127 §1): one musician per series finished in that year, by the lantern
 * rule (the same function, `seriesFinishes`), and one per 5 finished standalones that joined in it
 * (Hanna, 3 Dec 2026), in the order they joined.
 */
export function orchestra(all: readonly Book[], year: number, today = localDay()): Musician[] {
  // a random, fixed instrument per series, as mixed as can be within the year (Hanna, 3 December 2026)
  const taken = new Set<SeriesInstrument>()
  const inYear = (day: string) => day.startsWith(`${year}-`)
  const joins: Array<Omit<Musician, 'instrument' | 'family'>> = [
    ...seriesFinishes(all, today)
      .filter((f) => inYear(f.day))
      .map(({ row, day }) => ({ id: row.key, series: row.name, day, genre: seriesGenre(row.slots.flatMap((s) => (s.book ? [s.book] : []))) })),
    ...standaloneGroups(all, today)
      .filter((g) => inYear(g.day))
      .map((g) => ({ id: g.id, series: 'Standalones', day: g.day, genre: null, standalones: g.titles })),
  ]
  // a stable sort: series keep their own order, standalones come after series on the same day
  return joins
    .sort((a, b) => a.day.localeCompare(b.day))
    .map((j) => {
      const instrument = instrumentForSeries(j.id, taken)
      taken.add(instrument)
      return { ...j, instrument, family: FAMILY_OF[instrument] }
    })
}

export interface YearMusic {
  /** the day the bandstand was earned, or null */
  bandstand: string | null
  musicians: Musician[]
  /** her own seat: there from the year's first musician (D-0150 §1) */
  herSeat: boolean
  /** what she plays in it that year (T-0281); left out = the oboe */
  her?: HerInstrument
  /** practised days in the year, for the year's concert */
  practiceDays: number
  /** golden notes on the year's path */
  notes: number
  /** the year's finished standalones, for the programme's Interludes (Hanna, 3 Dec 2026) */
  interludes?: string[]
}

/** Everything musical in one year's garden. */
export function yearMusic(all: readonly Book[], year: number, practice: ReadonlySet<string>, combo: ReadonlySet<string>, today = localDay(), seat?: string): YearMusic {
  const musicians = orchestra(all, year, today)
  let practiceDays = 0
  for (const d of practice) if (d.startsWith(`${year}-`) && d <= today) practiceDays++
  let notes = 0
  for (const d of combo) if (d.startsWith(`${year}-`)) notes++
  const her = seatIn(seat, year)
  return { bandstand: bandstandDay(combo, year), musicians, herSeat: musicians.length > 0, ...(her !== 'oboe' && { her }), practiceDays, notes, interludes: interludes(all, year, today) }
}

/** The garden has something musical to draw: a bandstand or a musician. */
export const hasMusic = (m: YearMusic | undefined): m is YearMusic => !!m && (m.bandstand !== null || m.musicians.length > 0)

/** "8 musicians" for the garden's summary; nothing when there are none (Design B1). */
export const musiciansWords = (n: number) => (n === 0 ? '' : `${n} ${n === 1 ? 'musician' : 'musicians'}`)

/** For the garden's summary (Design A6, B1): "With a bandstand and 8 musicians." — nothing when there is neither. */
export function musicSentence(m: YearMusic | undefined | null): string {
  if (!m) return ''
  const parts = [m.bandstand ? 'a bandstand' : '', musiciansWords(m.musicians.length)].filter(Boolean)
  return parts.length ? `With ${parts.join(' and ')}.` : ''
}
