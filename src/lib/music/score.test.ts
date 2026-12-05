import { describe, expect, it } from 'vitest'
import { arrange, chordBars, chordTones, freq, orchestraVolume, parseScore, partsOf, scoreSeconds, tuneBars } from './score'
import type { Score } from './score'
import { ORCHESTRA_PIECES } from './repertoire'
import { LULLABY_SCORES } from './lullabies'
import { CAROLS, LIEDJES } from './seasonMusic'

/** The app's own score format and every tune written in it (Hanna, 5 December 2026). */

const ALL: Array<[string, readonly Score[]]> = [
  ['orchestra', ORCHESTRA_PIECES],
  ['lullabies', LULLABY_SCORES],
  ['carols', CAROLS],
  ['liedjes', LIEDJES],
]

describe('every written-out tune', () => {
  for (const [group, scores] of ALL)
    for (const s of scores)
      describe(`${group}: ${s.title}`, () => {
        const bars = tuneBars(s)
        const sums = bars.map((b) => b.reduce((n, [, x]) => n + x, 0))
        const pickup = sums[0] < s.meter - 1e-9 ? sums[0] : 0
        it('has whole bars: a pick-up, full bars, and a last bar that makes up the pick-up', () => {
          sums.slice(pickup ? 1 : 0, -1).forEach((n, i) => expect(n, `bar ${i + 1}`).toBeCloseTo(s.meter, 6))
          const last = sums[sums.length - 1]
          if (pickup) expect(last + pickup).toBeCloseTo(s.meter, 6)
          else expect(last).toBeCloseTo(s.meter, 6)
        })
        it('has one chord entry per bar after the pick-up, each a chord it knows', () => {
          const chords = chordBars(s)
          expect(chords.length).toBe(bars.length - (pickup ? 1 : 0))
          for (const bar of chords) for (const c of bar) expect(() => chordTones(c)).not.toThrow()
        })
        it('stays where an oboe and a music box sing softly (C3 to C6)', () => {
          for (const n of parseScore(s).notes) {
            expect(n.f).toBeGreaterThanOrEqual(freq('C3') - 0.01)
            expect(n.f).toBeLessThanOrEqual(freq('C6') + 0.01)
          }
        })
        it('is short: the famous part, about half a minute to a minute', () => {
          const secs = scoreSeconds(s)
          expect(secs).toBeGreaterThanOrEqual(20)
          expect(secs).toBeLessThanOrEqual(65)
        })
      })

  it('has no two tunes with the same id', () => {
    const ids = ALL.flatMap(([, list]) => list.map((s) => s.id))
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('tells one short line about each piece, never the words of a song', () => {
    for (const [, list] of ALL)
      for (const s of list) {
        expect(s.story.length).toBeGreaterThan(20)
        expect(s.story.length).toBeLessThan(160)
        expect(s.story).not.toMatch(/\n/)
      }
  })
})

const TINY: Score = { id: 't', title: 'T', composer: 'x', story: 'x', beat: 0.5, meter: 2, tune: 'G4:1 | C5:1 E5 | G5:2 | C5:1', chords: 'C | G7 | C', repeat: 2 }

describe('parseScore', () => {
  it('reads the notes, the pick-up, the chords and the repeats', () => {
    const p = parseScore(TINY)
    expect(p.pickup).toBe(1)
    expect(p.total).toBe(12)
    expect(p.notes.map((n) => n.beat)).toEqual([0, 1, 2, 3, 5, 6, 7, 8, 9, 11])
    expect(p.notes[0].f).toBeCloseTo(freq('G4'))
    expect(p.segments.map((s) => s.beat)).toEqual([1, 3, 5, 7, 9, 11])
    expect(p.segments[1].tones.length).toBe(4)
    expect(scoreSeconds(TINY)).toBe(6)
  })
  it('plays a score shifted into its own key', () => {
    const p = parseScore({ ...TINY, shift: 2, repeat: 1 })
    expect(p.notes[0].f).toBeCloseTo(freq('A4'))
    expect(p.segments[0].tones[0]).toBeCloseTo(freq('D3'))
  })
  it('keeps a rest silent and a length for the notes after it', () => {
    const p = parseScore({ ...TINY, tune: 'C4:1 r | C4:0.5 D4 E4 F4', chords: 'C | C', repeat: 1 })
    expect(p.notes.map((n) => [n.beat, n.beats])).toEqual([
      [0, 1],
      [2, 0.5],
      [2.5, 0.5],
      [3, 0.5],
      [3.5, 0.5],
    ])
  })
  it('knows major, minor, seventh and major-seventh chords', () => {
    expect(chordTones('Am')!.map(Math.round)).toEqual([220, 262, 330])
    expect(chordTones('N')).toBeNull()
    expect(chordTones('Gmaj7')!.length).toBe(4)
    expect(() => chordTones('H')).toThrow()
  })
})

describe('arrange: the orchestra plays a score together', () => {
  const p = parseScore(ORCHESTRA_PIECES[0])
  it('her oboe alone plays the tune', () => {
    const notes = arrange(p, [])
    expect(new Set(notes.map((n) => n.voice))).toEqual(new Set(['oboe']))
    expect(notes.length).toBe(p.notes.length)
  })
  it('each instrument adds its own part in its family voice, once however many play it', () => {
    const one = arrange(p, ['cello'])
    const two = arrange(p, ['cello', 'cello'])
    expect(two.length).toBe(one.length)
    expect(one.filter((n) => n.voice === 'strings').length).toBe(p.segments.length)
    const full = arrange(p, ['violin', 'cello', 'doubleBass', 'harp', 'flute', 'clarinet', 'trumpet', 'frenchHorn', 'glockenspiel', 'timpani', 'tuba', 'bassoon'])
    expect(new Set(full.map((n) => n.voice))).toEqual(new Set(['oboe', 'strings', 'woodwinds', 'brass', 'percussion']))
    expect(full.every((n) => n.at >= 0 && n.dur > 0 && n.f > 20)).toBe(true)
  })
  it('plays soft: about the calm sounds’ loudness, shared over the parts', () => {
    expect(partsOf([])).toBe(1)
    expect(partsOf(['cello', 'bassoon', 'violin'])).toBe(3)
    expect(orchestraVolume(0.25, 1)).toBeCloseTo(0.6)
    expect(orchestraVolume(0.25, 9)).toBeCloseTo(0.2)
    expect(orchestraVolume(5, 1)).toBe(1)
    expect(orchestraVolume(0, 4)).toBe(0)
  })
})
