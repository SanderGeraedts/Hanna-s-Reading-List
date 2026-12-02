import { describe, expect, it } from 'vitest'
import type { Musician } from '../garden/music'
import { FAMILY_OF, FAMILY_TINT, HER_TINT } from './instruments'
import type { Instrument } from './instruments'
import { concertStage, fitName, HER_SCALE, orchestraWords, PER_ROW, STAGE_W } from './concertStage'

/** The concert as instruments in a row (Hanna, 2 December 2026). */

const m = (series: string, instrument: Instrument): Musician => ({ id: series, series, day: '2026-03-01', genre: null, instrument, family: FAMILY_OF[instrument] })
const kinds: Instrument[] = ['tuba', 'harp', 'flute', 'timpani', 'violin', 'trumpet', 'cello', 'clarinet', 'glockenspiel', 'doubleBass', 'frenchHorn', 'bassoon']

describe('the concert stage', () => {
  it('has only her oboe, lilac, bigger, when nobody has joined yet', () => {
    const s = concertStage([])
    expect(s.places).toHaveLength(1)
    expect(s.places[0]).toMatchObject({ id: 'her', instrument: 'oboe', colour: HER_TINT, name: 'You', her: true, x: STAGE_W / 2 })
  })
  it('stands them in one row, strings left of her oboe in the middle, each with its family colour', () => {
    const s = concertStage([m('Dune', 'glockenspiel'), m('Emma', 'violin'), m('Hobbit', 'harp')])
    expect(s.rows).toHaveLength(1)
    expect(s.places.map((p) => p.instrument)).toEqual(['violin', 'oboe', 'harp', 'glockenspiel'])
    expect(s.places.find((p) => p.id === 'Dune')!.colour).toBe(FAMILY_TINT.percussion)
    const her = s.places.find((p) => p.her)!
    const violin = s.places.find((p) => p.id === 'Emma')!
    expect(her.scale / violin.scale).toBeCloseTo(HER_SCALE)
    // in a row, left to right, all on the stage
    const xs = s.places.map((p) => p.x)
    expect([...xs].sort((a, b) => a - b)).toEqual(xs)
    for (const p of s.places) {
      expect(p.x - p.slot / 2).toBeGreaterThanOrEqual(0)
      expect(p.x + p.slot / 2).toBeLessThanOrEqual(STAGE_W)
    }
  })
  it('a few instruments stand big: a woodwind at least the old figure size', () => {
    const s = concertStage([m('A', 'violin'), m('B', 'flute')])
    expect(s.places.every((p) => p.scale >= 0.9)).toBe(true)
  })
  it('a big orchestra goes on risers behind, rows of at most 7, her in front', () => {
    const many = [...kinds, ...kinds].map((k, i) => m(`S${i}`, k))
    const s = concertStage(many)
    expect(s.places).toHaveLength(25)
    expect(s.rows.length).toBe(Math.ceil(25 / PER_ROW))
    const her = s.places.find((p) => p.her)!
    expect(her.y).toBe(s.rows[0])
    expect(Math.max(...s.rows)).toBe(s.rows[0])
    for (const y of s.rows) expect(s.places.filter((p) => p.y === y).length).toBeLessThanOrEqual(PER_ROW)
    for (const p of s.places) expect(p.x + p.slot / 2).toBeLessThanOrEqual(STAGE_W)
  })
  it('tells a screen reader every instrument and whose it is, hers first', () => {
    expect(orchestraWords([m('Dune', 'glockenspiel'), m('Emma', 'doubleBass')])).toBe('Your orchestra: oboe (you), glockenspiel (Dune), double bass (Emma)')
    expect(orchestraWords([])).toBe('Your orchestra: oboe (you)')
  })
  it('cuts a long name to fit under its instrument', () => {
    expect(fitName('Emma', 50, 9)).toBe('Emma')
    const cut = fitName('The Lord of the Rings', 40, 9)
    expect(cut.endsWith('…')).toBe(true)
    expect(cut.length).toBeLessThan(10)
  })
})
