import type { Book } from '../library'
import { localDay, timesRead } from '../library'
import { addDays } from '../creatures/days'
import { allSeries } from '../seriesPage'
import { sleepSeriesKeys } from '../sleepSeries'
import { notOutYet } from '../upcoming'
import { BANDSTAND_RUN, orchestra, standaloneYears, standalonesToGo, yearMusic } from '../garden/music'
import type { Musician, YearMusic } from '../garden/music'
import { seriesFinishes } from '../garden/path'
import { FAMILY_OF, INSTRUMENT_NAMES, instrumentForSeries } from './instruments'
import { oboeChair } from './seat'
import type { HerInstrument } from './seat'
import type { Family, Instrument } from './instruments'
import { WOODWIND_SCALE } from '../sounds'

/**
 * The 🎻 Orchestra tab (Hanna, 2 Dec 2026): her musicians on a little stage, her practice, the
 * year's concert and the earlier ones, who is in the orchestra and what brings the next one, and
 * a short piece they play together when she presses ▶ Play. All worked out from her books and
 * practice ticks (`garden/music.ts`); nothing here is saved.
 */

export interface MusicYear {
  year: number
  music: YearMusic
}

/**
 * This year first (always, even when it is still quiet), then every earlier year with a
 * musician, a bandstand or a practised day, newest first.
 */
export function orchestraYears(all: readonly Book[], practice: ReadonlySet<string>, combo: ReadonlySet<string>, today = localDay(), seat?: string): MusicYear[] {
  const now = Number(today.slice(0, 4))
  const years = new Set<number>([now])
  for (const f of seriesFinishes(all, today)) years.add(Number(f.day.slice(0, 4)))
  for (const y of standaloneYears(all, today)) years.add(y)
  for (const d of practice) if (d <= today) years.add(Number(d.slice(0, 4)))
  return [...years]
    .filter((y) => Number.isInteger(y) && y <= now)
    .sort((a, b) => b - a)
    .map((year) => ({ year, music: yearMusic(all, year, practice, combo, today, seat) }))
    .filter((y, i) => i === 0 || y.music.musicians.length > 0 || y.music.bandstand !== null || y.music.practiceDays > 0)
}

/** "3 May" for a `yyyy-mm-dd` day. */
export const shortDay = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })

/** Who brought this musician: "Brought by finishing the Throne of Glass series on 3 May". */
export const broughtBy = (m: Musician) =>
  m.standalones
    ? `Brought by finishing ${m.standalones.length} standalones, the last on ${shortDay(m.day)}`
    : `Brought by finishing the ${m.series} series on ${shortDay(m.day)}`

/** The standalones hint under the next musician: "2 more standalones and a musician joins." */
export function standalonesLine(all: readonly Book[], today = localDay()): string {
  const n = standalonesToGo(all, today)
  return `${n} more ${n === 1 ? 'standalone' : 'standalones'} and a musician joins.`
}

/** "Violin · strings" for a musician's heading. */
export const musicianTitle = (m: Musician) => `${INSTRUMENT_NAMES[m.instrument]} · ${m.family}`

export interface NextMusician {
  series: string
  /** books of it still to read (out already, not sleep reads) */
  left: number
  instrument: Instrument
}

/**
 * The series closest to bringing the next musician: started (a book read or being read), not
 * finished, not a sleep series, with the fewest books still to read that are out. Null if none.
 */
export function nextMusician(all: readonly Book[], today = localDay()): NextMusician | null {
  const shelf = all.filter((b) => !b.wish) as Book[]
  const sleep = sleepSeriesKeys(shelf)
  let best: NextMusician | null = null
  // the instrument it will bring: its own random one, skipping those already in this year's orchestra
  const taken = new Set(orchestra(all, Number(today.slice(0, 4)), today).map((m) => m.instrument))
  for (const row of allSeries(shelf)) {
    if (sleep.has(row.key)) continue
    const books = row.slots.flatMap((s) => (s.book ? [s.book] : []))
    const started = books.some((b) => timesRead(b) > 0 || b.status === 'reading')
    if (!started) continue
    // a number the series skips (not on her shelf) is a book to get and read too
    const missing = row.slots.filter((s) => !s.book).length
    const left = missing + books.filter((b) => !(b.status === 'read' || timesRead(b) > 0) && !notOutYet(b, today)).length
    if (left === 0) continue
    if (!best || left < best.left || (left === best.left && row.name.localeCompare(best.series) < 0))
      best = { series: row.name, left, instrument: instrumentForSeries(row.key, taken) }
  }
  return best
}

/** "Finish Throne of Glass (2 books to go) and a harp joins." */
export function nextMusicianLine(next: NextMusician | null): string {
  if (!next) return 'Finish a series of two books or more and a new musician joins.'
  const name = INSTRUMENT_NAMES[next.instrument].toLowerCase()
  const a = /^[aeiou]/.test(name) ? 'an' : 'a'
  return `Finish ${next.series} (${next.left} ${next.left === 1 ? 'book' : 'books'} to go) and ${a} ${name} joins.`
}

/** Combo days in a row up to today (or up to yesterday while today has none yet), this year only. */
export function comboRun(combo: ReadonlySet<string>, today = localDay()): number {
  const year = today.slice(0, 4)
  let day = combo.has(today) ? today : addDays(today, -1)
  let run = 0
  while (combo.has(day) && day.startsWith(year)) {
    run++
    day = addDays(day, -1)
  }
  return run
}

/** The bandstand's line: earned, or how far the run of reading-and-practising days has come. */
export function bandstandLine(music: YearMusic, run: number): string {
  if (music.bandstand) return `Bandstand earned on ${shortDay(music.bandstand)} 🎪`
  const left = Math.max(1, BANDSTAND_RUN - run)
  if (run === 0) return `Read and practise on ${BANDSTAND_RUN} days in a row to earn this year's bandstand.`
  return `${run} of ${BANDSTAND_RUN} days in a row of reading and practising: ${left} more for this year's bandstand.`
}

// ---- the practice calendar ------------------------------------------------------------------

export interface PracticeCell {
  day: string
  date: number
  practised: boolean
  today: boolean
  future: boolean
}

/** A month as weeks from Monday; blanks are null. */
export function practiceMonth(month: string, practice: ReadonlySet<string>, today = localDay()): { weeks: Array<Array<PracticeCell | null>>; count: number } {
  const [y, m] = month.split('-').map(Number)
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7
  const cells: Array<PracticeCell | null> = Array.from({ length: lead }, () => null)
  let count = 0
  for (let d = 1; d <= days; d++) {
    const day = `${month}-${String(d).padStart(2, '0')}`
    const practised = practice.has(day) && day <= today
    if (practised) count++
    cells.push({ day, date: d, practised, today: day === today, future: day > today })
  }
  while (cells.length % 7) cells.push(null)
  const weeks: Array<Array<PracticeCell | null>> = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return { weeks, count }
}

/** The month before or after a `yyyy-mm`. */
export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + by, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

export const monthName = (month: string) => new Date(`${month}-15T12:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

// ---- the short piece ------------------------------------------------------------------------

/** Who plays a note: her own instrument (oboe or clarinet, T-0281) or one of the families. */
export type Voice = HerInstrument | Family

export interface PieceNote {
  /** seconds from the start */
  at: number
  /** Hz */
  f: number
  /** seconds */
  dur: number
  voice: Voice
}

/** One beat of the piece, in seconds. */
export const BEAT = 0.5
/** The tune she leads, as steps on the calm sounds' scale (D E G A B D). */
const TUNE = [3, 4, 3, 2, 1, 2, 3, -1, 2, 3, 4, 5, 4, 3, 2, 3]
/** The chords under it, one per bar of four beats: D, G, A, D (roots on the same scale). */
const BASS = [293.66 / 2, 392.0 / 2, 440.0 / 2, 293.66 / 2]

/**
 * The short piece the orchestra plays together on ▶ Play: 16 beats (8 seconds). She always leads
 * the tune (when she plays the clarinet, the oboe beside her joins the woodwinds, T-0281); each family that has a musician joins: strings hold the chords, woodwinds echo
 * the tune an octave up, brass add a call at the start of each bar, percussion a soft beat.
 */
export function piece(families: Iterable<Family>, her: HerInstrument = 'oboe'): PieceNote[] {
  const has = new Set(families)
  if (oboeChair(her, has.size)) has.add('woodwinds')
  const out: PieceNote[] = []
  TUNE.forEach((step, i) => {
    if (step < 0) return
    out.push({ at: i * BEAT, f: WOODWIND_SCALE[step], dur: BEAT * 0.95, voice: her })
    if (has.has('woodwinds') && i % 2 === 1) out.push({ at: i * BEAT, f: WOODWIND_SCALE[step] * 2, dur: BEAT * 0.8, voice: 'woodwinds' })
  })
  BASS.forEach((root, bar) => {
    const at = bar * 4 * BEAT
    if (has.has('strings')) {
      out.push({ at, f: root, dur: 4 * BEAT, voice: 'strings' })
      out.push({ at, f: root * 1.5, dur: 4 * BEAT, voice: 'strings' })
    }
    if (has.has('brass')) out.push({ at, f: root * 2, dur: BEAT * 1.5, voice: 'brass' })
    if (has.has('percussion')) for (let b = 0; b < 4; b += 2) out.push({ at: at + b * BEAT, f: root / 2, dur: BEAT * 0.6, voice: 'percussion' })
  })
  // everyone together on the last note, a D
  const end = TUNE.length * BEAT
  out.push({ at: end, f: WOODWIND_SCALE[0], dur: BEAT * 3, voice: her })
  for (const v of has) out.push({ at: end, f: v === 'strings' || v === 'percussion' ? 146.83 : 587.33, dur: BEAT * 3, voice: v })
  return out.sort((a, b) => a.at - b.at)
}

/** How long a piece plays, in seconds. */
export const pieceLength = (notes: readonly PieceNote[]) => notes.reduce((n, x) => Math.max(n, x.at + x.dur), 0)

/** The families playing: always her oboe's woodwinds' own line, plus each family with a musician. */
export const familiesOf = (musicians: readonly Pick<Musician, 'instrument'>[]) => new Set(musicians.map((m) => FAMILY_OF[m.instrument]))
