import { beforeEach, describe, expect, it } from 'vitest'
import type { Musician, YearMusic } from '../garden/music'
import { FAMILY_OF } from './instruments'
import type { Instrument } from './instruments'
import { concertFrom, concertName, finishWithNotes, programmeOrchestra, programmePieces, programmeShare } from './concert'
import { BANDSTAND_LINE, bandstandIsNew, joinLine, markMusicSeen, newMusicians, seatLabel } from '../garden/musicSeen'

/** The year's concert, its programme, join concerts and notes at a finish (T-0156 part B). */

const m = (series: string, instrument: Instrument): Musician => ({ id: series.toLowerCase(), series, day: '2026-03-01', genre: null, instrument, family: FAMILY_OF[instrument] })
const music = (musicians: Musician[], over: Partial<YearMusic> = {}): YearMusic => ({ bandstand: null, musicians, herSeat: musicians.length > 0, practiceDays: 0, notes: 0, ...over })

describe('the concert slide (Design B4)', () => {
  it('names the series in finishing order, at most 3 and "and N more" past 4', () => {
    expect(concertFrom([m('The Hobbit', 'harp'), m('Dune', 'glockenspiel')])).toBe('From: The Hobbit, Dune')
    const many = ['A', 'B', 'C', 'D', 'E', 'F'].map((s) => m(s, 'violin'))
    expect(concertFrom(many.slice(0, 4))).toBe('From: A, B, C, D')
    expect(concertFrom(many)).toBe('From: A, B, C and 3 more')
  })
  it('tells a screen reader the musicians, the series and the practice days (left out at 0)', () => {
    expect(concertName(music([m('Dune', 'flute')], { practiceDays: 42 }))).toBe("The year's concert: 1 musician, from Dune, 42 practice days")
    expect(concertName(music([m('Dune', 'flute'), m('Emma', 'violin')]))).toBe("The year's concert: 2 musicians, from Dune, Emma")
  })
})

describe('the programme leaflet (Design B5)', () => {
  it('numbers the pieces; more than 12: the first 11 and "and N more"', () => {
    expect(programmePieces([m('Dune', 'flute'), m('Emma', 'violin')])).toEqual(['1. Dune', '2. Emma'])
    const p = programmePieces(Array.from({ length: 15 }, (_, i) => m(`S${i}`, 'violin')))
    expect(p).toHaveLength(12)
    expect(p.at(-1)).toBe('and 4 more')
  })
  it('lists her oboe first, then each instrument with a count', () => {
    expect(programmeOrchestra([m('A', 'violin'), m('B', 'harp'), m('C', 'violin')])).toEqual(['Oboe · you', 'Violin × 2', 'Harp'])
  })
  it('saves as a picture with the pieces and the orchestra', () => {
    const spec = programmeShare(2026, music([m('Dune', 'flute')]))
    expect(spec.title).toBe('Concert programme 2026')
    expect(spec.subtitle.startsWith('Oboe · you')).toBe(true)
    expect(spec.tiles.map((t) => t.caption)).toEqual(['1. Dune'])
  })
})

describe('join concerts and the bandstand, once per device (Design A6, B2)', () => {
  beforeEach(() => localStorage.clear())
  it('plays once per musician and rises once per year', () => {
    const y = music([m('Dune', 'flute'), m('Emma', 'violin')], { bandstand: '2026-06-07' })
    expect(newMusicians(2026, y).map((x) => x.id)).toEqual(['dune', 'emma'])
    expect(bandstandIsNew(2026, y)).toBe(true)
    markMusicSeen(2026, true, y.musicians)
    expect(newMusicians(2026, y)).toEqual([])
    expect(bandstandIsNew(2026, y)).toBe(false)
    const more = music([...y.musicians, m('Persuasion', 'harp')], { bandstand: '2026-06-07' })
    expect(newMusicians(2026, more).map((x) => x.id)).toEqual(['persuasion'])
  })
  it('says one line, never a pop-up', () => {
    expect(joinLine([m('Dune', 'harp')])).toBe('A new musician joined: Harp 🎵')
    expect(joinLine([m('A', 'harp'), m('B', 'flute'), m('C', 'tuba')])).toBe('3 new musicians joined 🎵')
    expect(BANDSTAND_LINE).toBe('A bandstand for your music! 🎵')
  })
  it('labels a musician and her seat', () => {
    expect(seatLabel({ id: 'x', musician: m('Pride and Prejudice', 'violin'), instrument: 'violin' })).toBe('Violin · Pride and Prejudice')
    expect(seatLabel({ id: 'her', musician: null, instrument: 'oboe' })).toBe('Oboe · your seat')
  })
})

describe('a note at a finish (Design B3)', () => {
  it('comes on about one finish in three, always the same for a book', () => {
    const ids = Array.from({ length: 300 }, (_, i) => `book-${i}`)
    const with_ = ids.filter(finishWithNotes).length
    expect(with_).toBeGreaterThan(70)
    expect(with_).toBeLessThan(130)
    expect(finishWithNotes('book-7')).toBe(finishWithNotes('book-7'))
  })
})
