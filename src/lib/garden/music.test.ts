import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { addDays } from '../creatures/days'
import { GENRES } from '../genres'
import { FAMILY_OF, GENRE_INSTRUMENT, INSTRUMENT_NAMES, NO_GENRE_INSTRUMENT, instrumentFor } from '../music/instruments'
import { deriveGarden } from './garden'
import { BANDSTAND_RUN, bandstandDay, comboDays, musiciansWords, orchestra, yearMusic } from './music'
import { hasMark, pathStones } from './path'
import { yearLayout } from './pathView'
import { lawnBox, musicPlaces } from './musicView'
import { BED_D, BED_GAP } from './view'

/**
 * Music in the garden (T-0156 Done when 1, D-0126, D-0127): combo days, golden notes, the bandstand,
 * the orchestra and its instruments; sleep reads never count.
 */

const TODAY = '2026-11-28'
let next = 0
const book = (over: Partial<Book> = {}): Book => ({
  id: `b${next++}`,
  title: `Book ${next}`,
  authors: [],
  color: '#333',
  status: 'reading',
  addedAt: next,
  ...over,
})
const readOn = (days: string[], over: Partial<Book> = {}): Book => book({ readingLog: Object.fromEntries(days.map((d) => [d, 0.1])), ...over })
const run = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))
const set = (days: string[]) => new Set(days)

describe('combo days (D-0126 §1)', () => {
  it('practice and a non-sleep book of her shelf read that day is one', () => {
    expect([...comboDays([readOn(['2026-03-01'])], set(['2026-03-01']), TODAY)]).toEqual(['2026-03-01'])
  })
  it('practice and a finish of a non-sleep book that day is one', () => {
    const b = book({ status: 'read', finished: ['2026-03-02'] })
    expect([...comboDays([b], set(['2026-03-02']), TODAY)]).toEqual(['2026-03-02'])
  })
  it('practice and only a sleep read is not', () => {
    expect(comboDays([readOn(['2026-03-03'], { sleepRead: true })], set(['2026-03-03']), TODAY).size).toBe(0)
    // a sleep series too
    const a = readOn(['2026-03-03'], { series: 'Moomins', seriesIndex: 1, sleepSeries: 'moomins' })
    const b = book({ series: 'Moomins', seriesIndex: 2, sleepSeries: 'moomins' })
    expect(comboDays([a, b], set(['2026-03-03']), TODAY).size).toBe(0)
  })
  it('practice and only a kept day is not (a kept day earns nothing)', () => {
    // a kept day lives outside the books: there is no book here at all
    expect(comboDays([], set(['2026-03-04']), TODAY).size).toBe(0)
    const g = deriveGarden([readOn(['2026-03-10'])], [], { today: TODAY, kept: set(['2026-03-04']), practice: set(['2026-03-04']) })
    const stone = g.years[0].path!.stones.find((s) => s.day === '2026-03-04')!
    expect(hasMark(stone, 'note')).toBe(false)
  })
  it('practice and only a wish is not', () => {
    expect(comboDays([readOn(['2026-03-05'], { wish: true })], set(['2026-03-05']), TODAY).size).toBe(0)
  })
  it('reading without practice is not', () => {
    expect(comboDays([readOn(['2026-03-06'])], set(['2026-03-07']), TODAY).size).toBe(0)
  })
})

describe('golden notes (D-0126 §2)', () => {
  it('a combo day’s stone gets a note mark, beside gold; other stones none', () => {
    const b = readOn(['2026-04-01', '2026-04-02'], { status: 'read', finished: ['2026-04-02'] })
    const stones = pathStones([b], TODAY, undefined, comboDays([b], set(['2026-04-02']), TODAY))
    expect(hasMark(stones[0], 'note')).toBe(false)
    expect(hasMark(stones[1], 'note')).toBe(true)
    expect(hasMark(stones[1], 'gold')).toBe(true)
  })
  it('the garden counts them per year', () => {
    const days = run('2026-05-01', 3)
    const g = deriveGarden([readOn(days)], [], { today: TODAY, practice: set(days) })
    expect(g.years[0].music?.notes).toBe(3)
  })
})

describe('the bandstand (D-0126 §3)', () => {
  it('comes on the 7th combo day in a row, not after 6', () => {
    expect(bandstandDay(set(run('2026-06-01', BANDSTAND_RUN - 1)), 2026)).toBeNull()
    expect(bandstandDay(set(run('2026-06-01', BANDSTAND_RUN)), 2026)).toBe('2026-06-07')
  })
  it('a missed day starts the count again', () => {
    expect(bandstandDay(set([...run('2026-06-01', 4), ...run('2026-06-06', 4)]), 2026)).toBeNull()
  })
  it('stays after a missed day, wherever the run lies', () => {
    expect(bandstandDay(set([...run('2026-02-01', 7), '2026-02-20']), 2026)).toBe('2026-02-07')
  })
  it('is per year: a run over New Year counts in neither', () => {
    const days = set([...run('2025-12-28', 4), ...run('2026-01-01', 3)])
    expect(bandstandDay(days, 2025)).toBeNull()
    expect(bandstandDay(days, 2026)).toBeNull()
    expect(bandstandDay(set(run('2025-03-01', 7)), 2026)).toBeNull()
  })
  it('needs reading as well as practice: practice alone earns none', () => {
    const days = run('2026-07-01', 7)
    expect(deriveGarden([readOn(['2026-07-20'])], [], { today: TODAY, practice: set(days) }).years[0].music?.bandstand ?? null).toBeNull()
    expect(deriveGarden([readOn(days)], [], { today: TODAY, practice: set(days) }).years[0].music?.bandstand).toBe('2026-07-07')
  })
})

/** A series of `n` books, all finished, the last on `last`. */
function series(name: string, n: number, last: string, over: Partial<Book> = {}): Book[] {
  return Array.from({ length: n }, (_, i) =>
    book({ title: `${name} ${i + 1}`, series: name, seriesIndex: i + 1, status: 'read', finished: [i === n - 1 ? last : addDays(last, -(n - i))], ...over }),
  )
}

describe('the orchestra (D-0127)', () => {
  it('one musician per series finished in the year, in finishing order', () => {
    const books = [...series('Throne of Glass', 3, '2026-05-10', { genres: ['Fantasy'] }), ...series('Bridgerton', 2, '2026-03-01', { genres: ['Romance'] }), ...series('Old', 2, '2025-03-01')]
    const m = orchestra(books, 2026, TODAY)
    expect(m.map((x) => x.series)).toEqual(['Bridgerton', 'Throne of Glass'])
    // a random, fixed instrument per series, never two the same in a year while there are new ones (Hanna, 3 December 2026)
    expect(new Set(m.map((x) => x.instrument)).size).toBe(2)
    expect(m.map((x) => x.instrument)).not.toContain('oboe')
    expect(orchestra(books, 2026, TODAY).map((x) => x.instrument)).toEqual(m.map((x) => x.instrument))
    expect(orchestra(books, 2025, TODAY).map((x) => x.series)).toEqual(['Old'])
  })
  it('none for a sleep series or a series with an unread book', () => {
    const sleep = series('Moomins', 2, '2026-04-01', { sleepSeries: 'moomins' })
    const open = [...series('Half', 2, '2026-04-01'), book({ series: 'Half', seriesIndex: 3, status: 'want' })]
    expect(orchestra([...sleep, ...open], 2026, TODAY)).toEqual([])
  })
  it('her oboe seat comes with the first musician', () => {
    expect(yearMusic(series('A', 2, '2026-04-01'), 2026, new Set(), new Set(), TODAY).herSeat).toBe(true)
    expect(yearMusic([readOn(['2026-04-01'])], 2026, new Set(), new Set(), TODAY).herSeat).toBe(false)
  })
  it('musicians stand on the grass without a bandstand, and sit in it with one', () => {
    const books = [...series('A', 2, '2026-04-01'), ...series('B', 2, '2026-04-03', { genres: ['Humour'] })]
    const g = deriveGarden(books, [], { today: TODAY })
    const music = g.years[0].music!
    expect(music.bandstand).toBeNull()
    const layout = yearLayout(g.years[0].beds, 1, true, true, true)
    const grass = musicPlaces(layout, music)!
    expect(grass.bandstand).toBeNull()
    expect(grass.seats.map((s) => s.id)).toEqual(['her', ...music.musicians.map((m) => m.id)])
    expect(grass.seats.every((s) => !s.inside)).toBe(true)
    const inStand = musicPlaces(layout, { ...music, bandstand: '2026-06-07' })!
    expect(inStand.bandstand).not.toBeNull()
    expect(inStand.seats.every((s) => s.inside)).toBe(true)
    // her oboe front and centre
    expect(inStand.seats[0].id).toBe('her')
    expect(inStand.seats[0].z).toBeGreaterThan(inStand.bandstand!.z)
  })
  it('keeps 16 in the bandstand and the rest on the grass around it, all on the lawn below the beds', () => {
    const books = Array.from({ length: 22 }, (_, i) => series(`S${i}`, 2, addDays('2026-02-01', i * 5), { genres: [GENRES[i % GENRES.length]] })).flat()
    const g = deriveGarden(books, [], { today: TODAY })
    const year = g.years[0]
    const layout = yearLayout(year.beds, 1, true, true, true)
    const p = musicPlaces(layout, { ...year.music!, bandstand: '2026-06-07' })!
    expect(p.seats.filter((s) => s.inside)).toHaveLength(16)
    expect(p.seats.filter((s) => !s.inside)).toHaveLength(7)
    const lastBedBottom = BED_GAP + Math.ceil(year.beds / 1) * (BED_D + BED_GAP) - BED_GAP
    const lawn = lawnBox(layout)
    expect(lawn.z0).toBeGreaterThanOrEqual(lastBedBottom)
    for (const s of p.seats) {
      expect(s.z, s.id).toBeGreaterThan(lastBedBottom)
      expect(s.z).toBeLessThan(layout.stripZ)
    }
  })
  it('says how many musicians, nothing for none', () => {
    expect(musiciansWords(0)).toBe('')
    expect(musiciansWords(1)).toBe('1 musician')
    expect(musiciansWords(8)).toBe('8 musicians')
  })
})

describe('instruments (D-0127 §3)', () => {
  it('every genre in GENRES and "no genre" has an instrument, with a name and a family', () => {
    for (const g of GENRES) {
      expect(GENRE_INSTRUMENT[g], g).toBeDefined()
      expect(INSTRUMENT_NAMES[instrumentFor(g)]).toBeTruthy()
      expect(FAMILY_OF[instrumentFor(g)]).toBeTruthy()
    }
    expect(instrumentFor(null)).toBe(NO_GENRE_INSTRUMENT)
    expect(instrumentFor('Something new')).toBe('violin')
  })
  it('uses twelve instruments besides her oboe, the room’s clarinet among them', () => {
    const used = new Set([...Object.values(GENRE_INSTRUMENT), NO_GENRE_INSTRUMENT])
    expect(used.size).toBe(12)
    expect(used.has('clarinet')).toBe(true)
    expect(used.has('oboe')).toBe(false)
  })
})
