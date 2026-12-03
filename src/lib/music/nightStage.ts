import type { Book } from '../library'
import { localDay } from '../library'
import { sleepNightDays } from '../sleepNights'

/**
 * The night stage (Hanna, 3 December 2026, TODO LIST parts 16 and 17): every 30 nights with a
 * sleep read in a year bring one NIGHT INSTRUMENT, soft ones only, on a small moonlit stage of
 * their own beside the orchestra's. Per year, like the orchestra: each year starts a fresh night
 * stage. Which instruments come is random but fixed (a shuffle seeded by the year), so every device
 * shows the same ones. They are a bonus apart from the year's orchestra: they never count for its
 * size, its bandstand or its concert.
 *
 * ▶ Play: the whole night stage plays BRAHMS' LULLABY (Wiegenlied, 1868, public domain) together,
 * each instrument a part. The notes below are written out here; nothing is fetched or recorded.
 * Worked out from her books; nothing is saved.
 */

export type NightVoice = 'pluck' | 'bell' | 'bowl' | 'flute'

export type NightInstrumentId =
  | 'harp'
  | 'celesta'
  | 'music-box'
  | 'glockenspiel'
  | 'kalimba'
  | 'wind-chimes'
  | 'singing-bowl'
  | 'lullaby-flute'
  | 'lyre'
  | 'ocarina'
  | 'vibraphone'
  | 'dulcimer'

export const NIGHT_INSTRUMENTS: ReadonlyArray<{ id: NightInstrumentId; name: string; voice: NightVoice; tint: string }> = [
  { id: 'harp', name: 'Harp', voice: 'pluck', tint: '#e8c77a' },
  { id: 'celesta', name: 'Celesta', voice: 'bell', tint: '#b9a3d8' },
  { id: 'music-box', name: 'Music box', voice: 'bell', tint: '#e9a3b8' },
  { id: 'glockenspiel', name: 'Glockenspiel', voice: 'bell', tint: '#a9c8ec' },
  { id: 'kalimba', name: 'Kalimba', voice: 'pluck', tint: '#d9b48a' },
  { id: 'wind-chimes', name: 'Wind chimes', voice: 'bell', tint: '#c9e0f0' },
  { id: 'singing-bowl', name: 'Singing bowl', voice: 'bowl', tint: '#e0b45a' },
  { id: 'lullaby-flute', name: 'Lullaby flute', voice: 'flute', tint: '#d8e6c8' },
  { id: 'lyre', name: 'Lyre', voice: 'pluck', tint: '#f0d890' },
  { id: 'ocarina', name: 'Ocarina', voice: 'flute', tint: '#c8a88a' },
  { id: 'vibraphone', name: 'Vibraphone', voice: 'bell', tint: '#9fb6d8' },
  { id: 'dulcimer', name: 'Dulcimer', voice: 'pluck', tint: '#c89a6a' },
]

/** One night instrument per this many sleep-read nights in a year. */
export const NIGHTS_PER_INSTRUMENT = 30

export interface NightInstrument {
  id: NightInstrumentId
  name: string
  voice: NightVoice
  tint: string
  /** the night that brought it: the 30th, 60th… sleep-read night of the year */
  day: string
}

export interface NightStage {
  year: number
  /** sleep-read nights that year, up to today */
  nights: number
  instruments: NightInstrument[]
  /** nights to go until the next one */
  toNext: number
}

/** A small seeded random number generator (mulberry32 over a text hash), the same on every device. */
function seeded(text: string) {
  let h = 1779033703 ^ text.length
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The order the year's night instruments come in: every one once (then again, in a new shuffle). */
export function nightOrder(year: number, count: number): NightInstrumentId[] {
  const out: NightInstrumentId[] = []
  for (let round = 0; out.length < count; round++) {
    const ids = NIGHT_INSTRUMENTS.map((n) => n.id)
    const rand = seeded(`night-stage|${year}|${round}`)
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[ids[i], ids[j]] = [ids[j], ids[i]]
    }
    out.push(...ids)
  }
  return out.slice(0, count)
}

/** The year's night stage. */
export function nightStage(books: readonly Book[], year: number, today = localDay()): NightStage {
  const nights = sleepNightDays(books).filter((d) => d.startsWith(`${year}-`) && d <= today)
  const count = Math.floor(nights.length / NIGHTS_PER_INSTRUMENT)
  const byId = new Map(NIGHT_INSTRUMENTS.map((n) => [n.id, n]))
  const instruments = nightOrder(year, count).map((id, i) => ({ ...byId.get(id)!, day: nights[(i + 1) * NIGHTS_PER_INSTRUMENT - 1] }))
  return { year, nights: nights.length, instruments, toNext: NIGHTS_PER_INSTRUMENT - (nights.length % NIGHTS_PER_INSTRUMENT) }
}

/** What the night stage says under it. */
export function nightStageLine(stage: NightStage): string {
  const n = stage.instruments.length
  const next = `${stage.toNext} more ${stage.toNext === 1 ? 'night' : 'nights'} with a sleep read ${n ? 'bring the next' : 'bring the first'} night instrument.`
  if (!n) return `The night stage waits for its first instrument: ${next}`
  return `${n} night ${n === 1 ? 'instrument' : 'instruments'} from ${stage.nights} sleep-read nights in ${stage.year}. ${next}`
}

/** After 22:00 (and until morning) the night instruments glow and sway. */
export const isLate = (hour: number) => hour >= 22 || hour < 6

// ---- Brahms' lullaby (Wiegenlied, Op. 49 No. 4), written out by hand, in C major, 3/4 ----------

/** A note's frequency from its name, like 'E4' or 'Bb3'. */
export function freq(name: string): number {
  const m = /^([A-G])(b|#)?(\d)$/.exec(name)
  if (!m) throw new Error(`not a note: ${name}`)
  const step = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1] as 'C']
  const midi = 12 * (Number(m[3]) + 1) + step + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)
  return 440 * Math.pow(2, (midi - 69) / 12)
}

/** The tune: [note, beats]. Two quavers before the first bar, then sixteen bars of three beats. */
export const LULLABY_TUNE: ReadonlyArray<readonly [string, number]> = [
  ['E4', 0.5], ['E4', 0.5],
  ['G4', 2], ['E4', 0.5], ['E4', 0.5],
  ['G4', 2], ['E4', 0.5], ['G4', 0.5],
  ['C5', 1], ['B4', 1.5], ['A4', 0.5],
  ['A4', 1], ['G4', 1], ['D4', 0.5], ['E4', 0.5],
  ['F4', 1], ['D4', 1], ['D4', 0.5], ['E4', 0.5],
  ['F4', 2], ['D4', 0.5], ['F4', 0.5],
  ['B4', 0.5], ['A4', 0.5], ['G4', 1], ['B4', 1],
  ['C5', 2], ['C4', 0.5], ['C4', 0.5],
  ['C5', 2], ['A4', 0.5], ['F4', 0.5],
  ['G4', 2], ['E4', 0.5], ['C4', 0.5],
  ['F4', 1], ['G4', 1], ['A4', 1],
  ['G4', 2], ['C4', 0.5], ['C4', 0.5],
  ['C5', 2], ['A4', 0.5], ['F4', 0.5],
  ['G4', 2], ['E4', 0.5], ['C4', 0.5],
  ['F4', 1], ['E4', 1], ['D4', 1],
  ['C4', 3],
] // prettier-ignore

/** Beats before the first bar line. */
export const PICKUP = 1
export const BEATS_PER_BAR = 3

/** Each bar's chord, as its notes from the root up (in octave 3). */
const C = ['C3', 'E3', 'G3']
const F = ['F3', 'A3', 'C4']
const G = ['G3', 'B3', 'D4']
export const LULLABY_CHORDS: ReadonlyArray<readonly string[]> = [C, C, G, C, G, G, G, C, F, C, G, C, F, C, G, C]

/** Seconds per beat: slow, for falling asleep. */
export const LULLABY_BEAT = 0.62

export interface LullabyNote {
  /** seconds from the start */
  at: number
  f: number
  dur: number
  /** which instrument on the night stage plays it (its place in the row) */
  part: number
}

const up = (f: number, octaves: number) => f * Math.pow(2, octaves)

/**
 * The lullaby for `count` instruments, each a part: the first plays the tune, the second the bass,
 * the third a broken chord, the fourth a sparkle an octave up on each bar's first note, the fifth a
 * held fifth, the sixth a soft answer on each bar's second beat; from the seventh on they double
 * those again, an octave higher. No instruments: no notes.
 */
export function lullaby(count: number): LullabyNote[] {
  const out: LullabyNote[] = []
  if (count < 1) return out
  const B = LULLABY_BEAT
  const barAt = (bar: number) => (PICKUP + bar * BEATS_PER_BAR) * B
  // the tune, with where each note starts in beats
  const tune: Array<{ beat: number; f: number; beats: number }> = []
  let beat = 0
  for (const [name, beats] of LULLABY_TUNE) {
    tune.push({ beat, f: freq(name), beats })
    beat += beats
  }
  const total = beat
  for (let part = 0; part < count; part++) {
    const role = part % 6
    const lift = part >= 6 ? 1 : 0
    const push = (at: number, f: number, dur: number) => out.push({ at, f: up(f, lift), dur, part })
    if (role === 0) for (const n of tune) push(n.beat * B, n.f, n.beats * B)
    LULLABY_CHORDS.forEach((chord, bar) => {
      const at = barAt(bar)
      const last = bar === LULLABY_CHORDS.length - 1
      const [root, third, fifth] = chord.map(freq)
      if (role === 1) push(at, root, BEATS_PER_BAR * B)
      if (role === 2) (last ? [root] : [root, third, fifth]).forEach((f, i) => push(at + i * B, up(f, 1), last ? 3 * B : B))
      if (role === 3) {
        const first = tune.find((n) => Math.abs(n.beat - (PICKUP + bar * BEATS_PER_BAR)) < 1e-9)
        if (first) push(at, up(first.f, 1), B * 1.5)
      }
      if (role === 4) push(at, fifth, BEATS_PER_BAR * B)
      if (role === 5 && !last) push(at + B, up(third, 1), B)
    })
  }
  return out.filter((n) => n.at < total * B + 1e-9).sort((a, b) => a.at - b.at || a.part - b.part)
}

/** How long the lullaby lasts, in seconds. */
export const lullabyLength = (notes: readonly LullabyNote[]) => notes.reduce((n, x) => Math.max(n, x.at + x.dur), 0)
