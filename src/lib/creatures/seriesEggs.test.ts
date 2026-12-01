import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { GENRES } from '../genres'
import { finishedSeries, earnedParts, partyHeading, comingLine } from '../finishParty'
import { readingDays } from './cookies'
import { deriveCreatures, isShinyEgg } from './creature'
import { addDays } from './days'
import { earnedEggs, eggTier } from './eggs'
import { SERIES_EGGS_START, SERIES_GROWTH_LEVELS } from './numbers'
import { GENRE_SPECIES, isSeriesEggId, seriesEggId, seriesEggSpecies, seriesEggs, seriesFinishDays } from './seriesEggs'
import { SPECIES, isSpeciesId, speciesById } from './species'
import type { ChoiceEvent } from './choices'
import { levelOf } from './creature'

/** Series eggs (T-0136, D-0104 §6–11). */

const S = SERIES_EGGS_START
const day = (n: number) => addDays(S, n)

const book = (id: string, over: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['Someone'], color: '#333', status: 'want', addedAt: 0, ...over })

/** A series of `n` books; `read` of them read in order from `start`, one a day; the next one being read. */
function series(name: string, n: number, read: number, start = S, over: Partial<Book> = {}): Book[] {
  return Array.from({ length: n }, (_, i) => {
    const d = addDays(start, i * 2)
    const base = book(`${name}-${i + 1}`, { title: `${name} ${i + 1}`, series: name, seriesIndex: i + 1, pages: 200, ...over })
    if (i < read) return { ...base, status: 'read', started: [d], finished: [addDays(d, 1)], readingLog: { [d]: 0.5, [addDays(d, 1)]: 0.5 }, progress: 1 }
    if (i === read) return { ...base, status: 'reading', started: [d], readingLog: { [d]: 0.1 }, progress: 0.1 }
    return base
  })
}

describe('series eggs, earning', () => {
  it('gives one egg with an m:segg- id for book 1 of a 3-book series started on or after the start day', () => {
    const books = series('Wheel', 3, 0)
    const eggs = seriesEggs(books, day(5))
    expect(eggs).toHaveLength(1)
    expect(eggs[0].id).toMatch(/^m:segg-[a-z0-9]+$/)
    expect(eggs[0].id.length).toBeLessThanOrEqual(60)
    expect(eggs[0]).toMatchObject({ day: S, label: 'Wheel', read: 0, out: 3, wobble: 0, ready: false })
    expect(eggTier(eggs[0].id)).not.toBeNull()
    expect(isSeriesEggId(eggs[0].id)).toBe(true)
  })

  it('gives none for a series with a book started or finished before the start day', () => {
    expect(seriesEggs(series('Old', 3, 1, day(-3)), day(5))).toEqual([])
    const books = series('Wheel', 3, 0)
    books[2] = { ...books[2], status: 'read', finished: [day(-30)] }
    expect(seriesEggs(books, day(5))).toEqual([])
  })

  it('gives none when a book of the series is marked read without any dates (read before), also on a re-read', () => {
    const books = series('Wheel', 3, 0)
    books[1] = { ...books[1], status: 'read', addedAt: Date.parse('2024-03-01') }
    expect(seriesEggs(books, day(5))).toEqual([])
    // an old series saved without dates, read again from book 1 now
    const again = series('Old', 2, 0).map((b, i) => (i === 0 ? { ...b, readCount: 1 } : { ...b, status: 'read' as const }))
    expect(seriesEggs(again, day(5))).toEqual([])
  })

  it('gives no new egg when the series is renamed or its typo fixed after the egg hatched', () => {
    const books = series('Dragons', 3, 3, S, { genres: ['Fantasy'] })
    const egg = seriesEggs(books, day(9))[0]
    const log: ChoiceEvent[] = [
      { id: 'w', at: Date.parse(`${day(0)}T10:00:00`), kind: 'hatch', egg: 'welcome', species: 'cat' },
      { id: 'h', at: Date.parse(`${day(9)}T10:00:00`), kind: 'hatch', egg: egg.id, species: egg.species },
    ]
    const now = new Date(`${day(10)}T12:00:00`)
    for (const name of ['Dragon Saga', 'Dragns', 'dragons ']) {
      const renamed = books.map((b) => ({ ...b, series: name }))
      expect(seriesEggs(renamed, day(10)).map((e) => e.id)).toEqual([egg.id])
      const c = deriveCreatures(renamed, log, now)
      expect(c.eggs.filter((e) => e.kind === 'seriesEgg')).toEqual([])
      expect(c.pets.filter((p) => p.id.startsWith('m:segg-')).map((p) => p.id)).toEqual([egg.id])
    }
  })

  it('gives none for a 1-book series, a sleep series, or starting book 2 first', () => {
    expect(seriesEggs(series('Solo', 1, 0), day(5))).toEqual([])
    expect(seriesEggs(series('Night', 3, 0, S, { sleepRead: true }), day(5))).toEqual([])
    const books: Book[] = series('Wheel', 3, 0).map((b) => ({ ...b, status: 'want', started: undefined, readingLog: undefined, progress: 0 }))
    books[1] = { ...books[1], status: 'reading', started: [S], readingLog: { [S]: 0.1 } }
    books[0] = { ...books[0], status: 'reading', started: [day(1)], readingLog: { [day(1)]: 0.1 } }
    expect(seriesEggs(books, day(5))).toEqual([])
  })
})

describe('series eggs, wobble and hatch', () => {
  it('wobbles books read ÷ books out: 0, 1/3, 2/3', () => {
    expect(seriesEggs(series('W', 3, 0), day(9))[0].wobble).toBe(0)
    expect(seriesEggs(series('W', 3, 1), day(9))[0].wobble).toBeCloseTo(1 / 3)
    expect(seriesEggs(series('W', 3, 2), day(9))[0].wobble).toBeCloseTo(2 / 3)
  })

  it("is ready to hatch exactly when finishedSeries says the series is finished, and complete", () => {
    for (const read of [0, 1, 2, 3]) {
      const books = series('W', 3, read)
      const egg = seriesEggs(books, day(9))[0]
      expect(egg.ready).toBe(finishedSeries(books[2], books, day(9)) !== null)
    }
  })

  it('does not hatch on "All caught up!": every book out read, the next one announced', () => {
    const books = series('W', 3, 2)
    books[2] = { ...books[2], status: 'want', started: undefined, readingLog: undefined, progress: 0, releaseDate: '2030-03-12' }
    const row = finishedSeries(books[1], books, day(9))
    expect(row).not.toBeNull()
    expect(partyHeading(books[1], row)).toBe('All caught up!')
    expect(comingLine(row!, day(9))).toBe('Book 3 comes out 12 Mar 2030')
    const egg = seriesEggs(books, day(9))[0]
    expect(egg).toMatchObject({ ready: false, read: 2, out: 2, wobble: 1, waitingFor: { index: 3 } })
    expect(earnedParts({ copies: 0, rescued: false, seriesEgg: { kind: 'waiting', index: 3 } })[0].text).toBe('Series egg waits for book 3')
  })

  it("gives a series egg's series no m:series- egg", () => {
    const books = series('W', 3, 3)
    const list = earnedEggs(books, readingDays(books), day(9))
    expect(list.some((e) => e.id.startsWith('m:series-'))).toBe(false)
    expect(list.filter((e) => e.kind === 'seriesEgg').map((e) => e.id)).toEqual([seriesEggId('W-1')])
    // a series she was already in still gives its old egg
    const old = series('Old', 2, 2, day(-1))
    expect(earnedEggs(old, readingDays(old), day(9)).some((e) => e.id.startsWith('m:series-'))).toBe(true)
  })

  it("takes the species from the genre table, the same on every run; shiny and duplicate as D-0033", () => {
    const books = series('Dragons', 3, 3, S, { genres: ['Fantasy'] })
    const egg = seriesEggs(books, day(9))[0]
    expect(GENRE_SPECIES.Fantasy).toContain(egg.species)
    expect(seriesEggs(books, day(9))[0].species).toBe(egg.species)
    expect(egg.tier).toBe(speciesById(egg.species).tier)
    const log: ChoiceEvent[] = [
      { id: 'w', at: Date.parse(`${day(0)}T10:00:00`), kind: 'hatch', egg: 'welcome', species: 'cat' },
      { id: 'h', at: Date.parse(`${day(9)}T10:00:00`), kind: 'hatch', egg: egg.id },
    ]
    const c = deriveCreatures(books, log, new Date(`${day(9)}T12:00:00`))
    const pet = c.pets.find((p) => p.id === egg.id) ?? c.duplicates.find((d) => d.egg === egg.id)
    expect(pet?.species).toBe(egg.species)
    expect(pet?.shiny).toBe(isShinyEgg(egg.id, egg.species === 'cat'))
    // without a genre: any creature
    expect(SPECIES.map((s) => s.id)).toContain(seriesEggSpecies('m:segg-x', null))
  })
})

describe('a hatched series pet keeps its creature (T-0136 review)', () => {
  it('uses the creature saved in the hatch event, whatever the series is called or its genres become later', () => {
    const books = series('Dragons', 3, 3, S, { genres: ['Fantasy'] })
    const egg = seriesEggs(books, day(9))[0]
    const other = GENRE_SPECIES.Romance.find((s) => s !== egg.species)!
    const log: ChoiceEvent[] = [
      { id: 'w', at: Date.parse(`${day(0)}T10:00:00`), kind: 'hatch', egg: 'welcome', species: 'cat' },
      { id: 'h', at: Date.parse(`${day(9)}T10:00:00`), kind: 'hatch', egg: egg.id, species: other },
    ]
    const now = new Date(`${day(9)}T12:00:00`)
    const find = (c: ReturnType<typeof deriveCreatures>) => c.pets.find((p) => p.id === egg.id) ?? c.duplicates.find((d) => d.egg === egg.id)
    expect(find(deriveCreatures(books, log, now))?.species).toBe(other)
    expect(find(deriveCreatures(books, log, now))?.tier ?? speciesById(other).tier).toBe(speciesById(other).tier)
    // the series renamed and its genres changed: still the same creature
    const renamed = books.map((b) => ({ ...b, series: 'Something else', genres: ['Horror'] }))
    expect(find(deriveCreatures(renamed, log, now))?.species).toBe(other)
  })

  it('offers the creature with a ready series egg, for the hatch event', () => {
    const books = series('Dragons', 3, 3, S, { genres: ['Fantasy'] })
    const ready = earnedEggs(books, readingDays(books), day(9)).find((e) => e.kind === 'seriesEgg')!
    expect(ready.species).toBe(seriesEggs(books, day(9))[0].species)
  })
})

describe('genre table', () => {
  it('has an entry with known species for every genre in GENRES', () => {
    for (const g of GENRES) {
      expect(GENRE_SPECIES[g], g).toBeDefined()
      expect(GENRE_SPECIES[g].length).toBeGreaterThan(0)
      for (const s of GENRE_SPECIES[g]) expect(isSpeciesId(s), `${g}: ${s}`).toBe(true)
    }
  })

  it('keeps one legendary for a fantasy series: the book dragon (Hanna, 28 November 2026)', () => {
    expect(GENRE_SPECIES.Fantasy.filter((s) => speciesById(s).tier === 'legendary')).toEqual(['book-dragon'])
  })
})

describe('growth', () => {
  const hatchLog = (egg: string, d: string): ChoiceEvent[] => [
    { id: 'w', at: Date.parse(`${day(0)}T09:00:00`), kind: 'hatch', egg: 'welcome', species: 'cat' },
    { id: 'h', at: Date.parse(`${d}T09:00:00`), kind: 'hatch', egg, species: undefined },
  ]

  it('gives a series creature exactly SERIES_GROWTH_LEVELS level per series finished after its hatch day, none before or for a sleep series', () => {
    const mine = series('Mine', 2, 2) // finished day(3)
    const egg = seriesEggId('Mine-1')
    const before = series('Before', 2, 2, day(-1)) // finished day(1): before the hatch
    const after = series('After', 2, 2, day(10)) // finished day(13)
    const sleepy = series('Sleepy', 2, 2, day(10), { sleepRead: true })
    const books = [...mine, ...before, ...after, ...sleepy]
    expect(seriesFinishDays(books)).not.toContain(day(13 + 100))
    const log = hatchLog(egg, day(4))
    const now = new Date(`${day(20)}T12:00:00`)
    const pet = deriveCreatures(books, log, now).pets.find((p) => p.id === egg)!
    expect(pet).toBeDefined()
    expect(pet.series).toBe('Mine')
    const withoutAfter = deriveCreatures([...mine, ...before, ...sleepy], log, now).pets.find((p) => p.id === egg)!
    expect(withoutAfter.seriesGrowth).toBe(0)
    expect(levelOf(pet.growth).level - levelOf(pet.growth - pet.seriesGrowth).level).toBe(SERIES_GROWTH_LEVELS)
  })
})
