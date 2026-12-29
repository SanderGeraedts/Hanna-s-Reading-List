import { FAMILY_OF } from './instruments'
import type { Instrument } from './instruments'
import type { PieceNote } from './orchestra'
import { oboeChair } from './seat'
import type { HerInstrument } from './seat'

/**
 * The app's own little score format (Hanna, 5 December 2026): every tune the orchestra, the night
 * stage, the Advent calendar and the Sinterklaas weeks play is a PUBLIC-DOMAIN composition, written
 * out here by hand and arranged by the app itself (no recordings, no modern arrangements, no
 * lyrics). Only the famous part, about 30 to 60 seconds, soft.
 *
 * A score is a melody and one chord (or a few) per bar:
 * - `tune`: notes like `E4:1` (a note and its length in beats), `r:1` a rest; a token without a
 *   length keeps the one before it. Bars are split by `|`. A first bar shorter than the metre is
 *   the pick-up.
 * - `chords`: one entry per bar after the pick-up, split by `|`; a bar with two chords (`C G7`)
 *   splits the bar evenly. `N` is no chord.
 * Nothing here is saved; it is worked out every time.
 */

export interface Score {
  id: string
  title: string
  composer: string
  /** one line about the piece; only facts that are well documented */
  story: string
  /** seconds per beat */
  beat: number
  /** beats per bar */
  meter: number
  tune: string
  chords: string
  /** times played through (a short song twice) */
  repeat?: number
  /** semitones up (or down) for the whole score: written in an easy key, played in its own */
  shift?: number
  /** the broken chords' step, in beats (default 1) */
  step?: number
}

export interface TuneNote {
  /** beats from the start */
  beat: number
  f: number
  beats: number
}

export interface Segment {
  beat: number
  beats: number
  /** root, third, fifth (and a seventh), from the root in octave 3 */
  tones: number[]
}

export interface Parsed {
  beat: number
  meter: number
  pickup: number
  step: number
  notes: TuneNote[]
  segments: Segment[]
  /** beats in all, every repeat */
  total: number
}

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** A note's MIDI number from its name, like 'E4', 'F#3' or 'Bb3'. */
export function midiOf(name: string): number {
  const m = /^([A-G])(b|#)?(\d)$/.exec(name)
  if (!m) throw new Error(`not a note: ${name}`)
  return 12 * (Number(m[3]) + 1) + STEPS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)

/** A note's frequency from its name, like 'E4' or 'Bb3'. */
export const freq = (name: string): number => hz(midiOf(name))

/** A chord's notes (root in octave 3) from its name: C, Dm, G7, F#m, Bb, Bdim, Gmaj7, Am7; null for N. */
export function chordTones(name: string, shift = 0): number[] | null {
  if (name === 'N') return null
  const m = /^([A-G])(b|#)?(maj7|m7|m|dim|aug|7)?$/.exec(name)
  if (!m) throw new Error(`not a chord: ${name}`)
  const root = 48 + ((STEPS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + shift + 120) % 12)
  const q = m[3] ?? ''
  const shape =
    q === 'm' ? [0, 3, 7] : q === 'm7' ? [0, 3, 7, 10] : q === 'dim' ? [0, 3, 6] : q === 'aug' ? [0, 4, 8] : q === '7' ? [0, 4, 7, 10] : q === 'maj7' ? [0, 4, 7, 11] : [0, 4, 7]
  return shape.map((i) => hz(root + i))
}

/** The tune's bars, each its notes as [name or null for a rest, beats]. */
export function tuneBars(score: Pick<Score, 'tune'>): Array<Array<[string | null, number]>> {
  let last = 1
  return score.tune
    .split('|')
    .map((bar) => bar.trim())
    .filter(Boolean)
    .map((bar) =>
      bar.split(/\s+/).map((tok): [string | null, number] => {
        const [name, len] = tok.split(':')
        if (len !== undefined) last = Number(len)
        if (!Number.isFinite(last) || last <= 0) throw new Error(`bad length: ${tok}`)
        return [name === 'r' ? null : name, last]
      }),
    )
}

const sum = (bar: ReadonlyArray<readonly [unknown, number]>) => bar.reduce((n, [, b]) => n + b, 0)

/** The chord names per bar after the pick-up. */
export const chordBars = (score: Pick<Score, 'chords'>): string[][] =>
  score.chords
    .split('|')
    .map((bar) => bar.trim())
    .filter(Boolean)
    .map((bar) => bar.split(/\s+/))

/** The score as notes and chords in beats. */
export function parseScore(score: Score): Parsed {
  const bars = tuneBars(score)
  const shift = score.shift ?? 0
  const first = sum(bars[0] ?? [])
  const pickup = first < score.meter - 1e-9 ? first : 0
  const once: TuneNote[] = []
  let beat = 0
  for (const bar of bars)
    for (const [name, beats] of bar) {
      if (name) once.push({ beat, f: hz(midiOf(name) + shift), beats })
      beat += beats
    }
  const length = beat
  const chords = chordBars(score)
  const onceSegs: Segment[] = []
  chords.forEach((bar, i) => {
    const start = pickup + i * score.meter
    const each = score.meter / bar.length
    bar.forEach((name, k) => {
      const at = start + k * each
      const tones = chordTones(name, shift)
      const beats = Math.min(each, length - at)
      if (tones && beats > 1e-9) onceSegs.push({ beat: at, beats, tones })
    })
  })
  const repeat = Math.max(1, score.repeat ?? 1)
  const notes: TuneNote[] = []
  const segments: Segment[] = []
  for (let r = 0; r < repeat; r++) {
    for (const n of once) notes.push({ ...n, beat: n.beat + r * length })
    for (const s of onceSegs) segments.push({ ...s, beat: s.beat + r * length })
  }
  return { beat: score.beat, meter: score.meter, pickup, step: score.step ?? 1, notes, segments, total: length * repeat }
}

/** How long a score plays, in seconds. */
export const scoreSeconds = (score: Score) => {
  const p = parseScore(score)
  return p.total * p.beat
}

// ---- the orchestra's arrangement ------------------------------------------------------------

/** What each instrument plays in the orchestra's arrangement. */
export type Role = 'melody' | 'pad' | 'bass' | 'low' | 'arp' | 'octave' | 'third' | 'echo' | 'fifth' | 'sparkle' | 'pulse'

export const ROLE_OF: Record<Instrument, Role> = {
  oboe: 'melody', // her own seat always leads the tune, whichever she plays (`arrange`)
  violin: 'pad',
  cello: 'bass',
  doubleBass: 'low',
  bassoon: 'bass',
  tuba: 'low',
  harp: 'arp',
  flute: 'octave',
  clarinet: 'third',
  trumpet: 'echo',
  frenchHorn: 'fifth',
  glockenspiel: 'sparkle',
  timpani: 'pulse',
}

const up = (f: number, octaves: number) => f * Math.pow(2, octaves)

/**
 * The orchestra plays a score together: her oboe (or clarinet, T-0281) the melody, and every instrument in this year's
 * orchestra its own part (each instrument once, however many musicians play it): strings hold the
 * chords and the bass, the harp breaks the chords, the flute sings the tune an octave up, the
 * clarinet and the horn hold a chord note, the trumpet answers on each bar's first note, the
 * glockenspiel sparkles on it and the timpani give a soft beat. When she plays the clarinet, the
 * oboe beside her takes the clarinet's soft held notes, unless a series' clarinet has them.
 */
export function arrange(parsed: Parsed, instruments: Iterable<Instrument>, her: HerInstrument = 'oboe'): PieceNote[] {
  const B = parsed.beat
  const out: PieceNote[] = []
  const roles = new Map<Role, Instrument>([['melody', her]])
  const others = [...instruments]
  for (const i of others) if (!roles.has(ROLE_OF[i])) roles.set(ROLE_OF[i], i)
  if (oboeChair(her, others.length) && !roles.has('third')) roles.set('third', 'oboe')
  const atBar = (beat: number) => {
    const x = (beat - parsed.pickup) / parsed.meter
    return x > -1e-9 && Math.abs(x - Math.round(x)) < 1e-6
  }
  const lastSeg = parsed.segments[parsed.segments.length - 1]
  for (const [role, inst] of roles) {
    const voice = role === 'melody' ? her : FAMILY_OF[inst]
    const push = (beat: number, f: number, beats: number) => out.push({ at: beat * B, f, dur: beats * B, voice })
    switch (role) {
      case 'melody':
        for (const n of parsed.notes) push(n.beat, n.f, n.beats * 0.95)
        break
      case 'octave':
        for (const n of parsed.notes) if (n.beats >= 1) push(n.beat, up(n.f, 1), n.beats * 0.9)
        break
      case 'echo':
        for (const n of parsed.notes) if (atBar(n.beat) && n.beats >= 1) push(n.beat, n.f, n.beats * 0.9)
        break
      case 'sparkle':
        for (const n of parsed.notes) if (atBar(n.beat)) push(n.beat, up(n.f, 1), Math.min(n.beats, 1))
        break
      default:
        for (const s of parsed.segments) {
          const [root, third, fifth] = s.tones
          if (role === 'pad') {
            push(s.beat, up(third, 1), s.beats)
            push(s.beat, up(fifth, 1), s.beats)
          }
          if (role === 'bass') push(s.beat, root, s.beats)
          if (role === 'low') push(s.beat, up(root, -1), s.beats)
          if (role === 'third') push(s.beat, up(third, 1), s.beats)
          if (role === 'fifth') push(s.beat, fifth, s.beats)
          if (role === 'pulse' && atBar(s.beat)) push(s.beat, up(root, -1), Math.min(1, s.beats))
          if (role === 'arp') {
            const cycle = [root, third, fifth, third].map((f) => up(f, 1))
            if (s === lastSeg) push(s.beat, cycle[0], s.beats)
            else for (let k = 0; k * parsed.step < s.beats - 1e-9; k++) push(s.beat + k * parsed.step, cycle[k % 4], Math.min(parsed.step, s.beats - k * parsed.step))
          }
        }
    }
  }
  return out.sort((a, b) => a.at - b.at)
}

/** How many parts play: hers and one per role the instruments bring. The oboe beside her clarinet isn't counted, so her tune is as loud either way. */
export const partsOf = (instruments: Iterable<Instrument>) => new Set(['melody', ...[...instruments].map((i) => ROLE_OF[i])]).size

/**
 * The orchestra's loudness at her calm-sounds volume (0 to 1): about as loud as the calm sounds,
 * shared out over the parts so a big orchestra never gets loud.
 */
export const orchestraVolume = (calm: number, parts: number) => Math.min(1, (Math.max(0, Math.min(1, calm)) * 2.4) / Math.sqrt(Math.max(1, parts)))
