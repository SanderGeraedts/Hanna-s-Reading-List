import { describe, expect, it } from 'vitest'
import {
  MUSEUM_AT,
  creatureTreasures,
  curatorHello,
  curatorLines,
  dartsTreasures,
  hallLine,
  hallSlots,
  museumOpen,
  museumOpenedOn,
  museumTreasures,
  plaqueLines,
  previewTreasures,
  sortTreasures,
  topBook,
  treasureLabel,
  NIGHT_CASE_MAX,
  nightCase,
  nightLine,
} from './museum'
import type { MuseumDarts, MuseumPet, Treasure } from './museum'
import { NIGHT_KINDS, fishLook } from './aquarium'
import type { Book } from './library'

const pet = (id: string, over: Partial<MuseumPet> = {}): MuseumPet => ({
  id,
  species: 'cat',
  shiny: false,
  tier: 'common',
  name: id,
  hatchDay: '2026-03-01',
  stage: 'young',
  ...over,
})

const books = [
  { id: 'b1', title: 'Circe' },
  { id: 'b2', title: 'Piranesi' },
]

const win = (code: string, short: string, full: string, start: string, end: string, over: object = {}) => ({
  window: { code, start, end },
  tournament: { code, short, full },
  champion: true,
  over: true,
  reached: 4,
  ...over,
})

const darts = (over: Partial<MuseumDarts> = {}): MuseumDarts =>
  ({
    game: null,
    tournaments: [],
    rawByDay: {},
    ...over,
  }) as MuseumDarts

describe('creatureTreasures', () => {
  it('keeps shiny creatures of any tier and rare-or-rarer ones, and nothing else', () => {
    const list = creatureTreasures([
      pet('common'),
      pet('uncommon', { tier: 'uncommon', species: 'hedgehog' }),
      pet('shinyCat', { shiny: true }),
      pet('koala', { tier: 'rare', species: 'koala' }),
      pet('unicorn', { tier: 'legendary', species: 'starlight-unicorn' }),
      pet('shinyAxo', { tier: 'epic', species: 'axolotl', shiny: true }),
    ])
    expect(list.map((t) => t.name)).toEqual(['shinyCat', 'koala', 'unicorn', 'shinyAxo'])
    expect(list.map((t) => t.kind)).toEqual(['shiny', 'rare', 'rare', 'shiny'])
    expect(list.map((t) => t.tag)).toEqual(['Shiny', 'Rare', 'Legendary', 'Shiny · Epic'])
    expect(list[0].sub).toBe('House cat')
    expect(list[1].how).toBe('Hatched from a rare egg')
    expect(list[3].how).toBe('Hatched shiny from an epic egg. Only a few eggs ever sparkle!')
    expect(list.every((t) => t.hall === 'creature')).toBe(true)
  })
})

describe('dartsTreasures', () => {
  it('has nothing without a darts season', () => {
    expect(dartsTreasures(null, books, '2026-12-09')).toEqual([])
  })

  it('turns a won, finished tournament into a trophy with its star book', () => {
    const d = darts({
      tournaments: [
        win('w', 'Worlds', 'World Championship', '2025-12-11', '2026-01-03'),
        win('m', 'World Matchplay', 'World Matchplay', '2026-07-12', '2026-07-20', { champion: false }),
        win('u', 'UK Open', 'UK Open', '2026-12-01', '2026-12-20', { over: false }),
      ] as unknown as MuseumDarts['tournaments'],
      rawByDay: {
        '2025-12-12': { pages: 80, books: { b1: 30, b2: 50 } },
        '2025-12-20': { pages: 40, books: { b1: 40 } },
        '2026-02-01': { pages: 900, books: { b2: 900 } },
      },
    })
    const list = dartsTreasures(d, books, '2026-12-09')
    // these made-up tournaments have no brackets, so no creature earns Order of Merit points (T-0205): she tops 2025 too
    expect(list.map((t) => t.name)).toEqual(['Worlds 2026', 'Order of Merit 2025'])
    expect(list[0]).toMatchObject({ kind: 'tournament', name: 'Worlds 2026', sub: 'World Championship trophy', day: '2026-01-03', how: 'Won the Worlds 2026 with Circe' })
  })

  it('takes the day of the final round when the knock-out knows it', () => {
    const d = darts({
      tournaments: [win('m', 'World Matchplay', 'World Matchplay', '2026-07-12', '2026-07-20', { ko: { roundDays: [['2026-07-12'], ['2026-07-18']] } })] as unknown as MuseumDarts['tournaments'],
    })
    const [t] = dartsTreasures(d, books, '2026-12-09')
    expect(t.day).toBe('2026-07-18')
    expect(t.how).toBe('Won the World Matchplay 2026')
  })

  it('finds nine-darters in the legs she won', () => {
    const d = darts({
      game: {
        legs: [
          { match: 2, number: 5, winner: 'her', moments: [{ day: '2026-05-04', kind: 'nine-darter' }], checkout: { bookId: 'b2', title: 'Piranesi', pages: 200 } },
          { match: 3, number: 1, winner: 'worm', moments: [{ day: '2026-06-01', kind: 'nine-darter' }] },
          { match: 3, number: 2, winner: 'her', moments: [{ day: '2026-06-02', kind: '180' }] },
        ],
        matches: [],
      } as unknown as MuseumDarts['game'],
    })
    const list = dartsTreasures(d, books, '2026-12-09')
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ id: 'n-2-5', kind: 'nine-darter', day: '2026-05-04', how: 'A perfect leg in match 2, checked out with Piranesi' })
  })

  it('never counts the Order of Merit of the year still running', () => {
    // a huge pile of wins this year: top of the table, but the year isn't over
    const d = darts({ tournaments: [win('w', 'Worlds', 'World Championship', '2026-01-01', '2026-01-05')] as unknown as MuseumDarts['tournaments'] })
    expect(dartsTreasures(d, books, '2026-12-09').some((t) => t.kind === 'merit')).toBe(false)
  })
})

describe('topBook', () => {
  it('picks the book with the most darts pages in the span, among her books', () => {
    const byDay = { '2026-01-01': { pages: 10, books: { b1: 5, gone: 99 } }, '2026-01-02': { pages: 10, books: { b2: 6 } } }
    expect(topBook(byDay, '2026-01-01', '2026-01-02', books)).toBe('Piranesi')
    expect(topBook(byDay, '2026-01-01', '2026-01-01', books)).toBe('Circe')
    expect(topBook(byDay, '2026-02-01', '2026-02-02', books)).toBeUndefined()
  })
})

const t = (id: string, day: string, hall: Treasure['hall'] = 'creature'): Treasure => ({ id, hall, kind: hall === 'creature' ? 'rare' : 'tournament', name: id, sub: 'x', day, how: 'y' })

describe('the museum', () => {
  it('sorts newest first, the Creature hall before the Darts hall on one day', () => {
    expect(sortTreasures([t('a', '2026-01-01'), t('d', '2026-03-01', 'darts'), t('c', '2026-03-01'), t('b', '2026-02-01')]).map((x) => x.id)).toEqual(['c', 'd', 'b', 'a'])
  })

  it('opens at ten treasures, on the day of the tenth', () => {
    expect(MUSEUM_AT).toBe(10)
    const nine = Array.from({ length: 9 }, (_, i) => t(`t${i}`, `2026-01-${String(i + 1).padStart(2, '0')}`))
    expect(museumOpen(nine)).toBe(false)
    expect(museumOpenedOn(nine)).toBeUndefined()
    const ten = [...nine, t('late', '2026-05-05', 'darts')]
    expect(museumOpen(ten)).toBe(true)
    expect(museumOpenedOn(ten)).toBe('2026-05-05')
    const eleven = [...ten, t('early', '2025-12-01')]
    expect(museumOpenedOn(eleven)).toBe('2026-01-09')
  })

  it('puts creatures and darts together', () => {
    const list = museumTreasures({
      pets: [pet('koala', { tier: 'rare', species: 'koala', hatchDay: '2026-02-02' }), pet('plain')],
      darts: darts({ tournaments: [win('w', 'Worlds', 'World Championship', '2025-12-11', '2026-01-03')] as unknown as MuseumDarts['tournaments'] }),
      books,
      today: '2026-12-09',
    })
    // no brackets in this made-up Worlds, so she tops the 2025 Order of Merit alone (T-0205)
    expect(list.map((x) => x.name)).toEqual(['koala', 'Worlds 2026', 'Order of Merit 2025'])
  })

  it('grows a hall as it fills, always with an empty place for the next', () => {
    expect(hallSlots(0)).toBe(4)
    expect(hallSlots(3)).toBe(4)
    expect(hallSlots(4)).toBe(5)
    expect(hallSlots(7)).toBe(8)
    expect(hallSlots(9, 3)).toBe(10)
    expect(hallSlots(10, 3)).toBe(12)
    expect(hallLine('creature', 1)).toBe('1 statue')
    expect(hallLine('darts', 3)).toBe('3 trophies')
  })

  it('writes a plaque: name, what it is, the day and how it was earned', () => {
    const [koala] = creatureTreasures([pet('Bramble', { tier: 'rare', species: 'koala', hatchDay: '2026-04-07', shiny: true })])
    expect(plaqueLines(koala)).toEqual({ title: 'Bramble', sub: 'Koala · Shiny · Rare', day: 'Hatched 7 April 2026', how: koala.how })
    expect(plaqueLines({ ...t('w', '2026-01-03', 'darts'), name: 'Worlds 2026', how: 'Won the Worlds 2026 with Circe' })).toMatchObject({ day: 'Won 3 January 2026', how: 'Won the Worlds 2026 with Circe' })
    expect(plaqueLines({ ...t('m', '2025-12-31', 'darts'), kind: 'merit' }).day).toBe('Crowned 31 December 2025')
    expect(treasureLabel(koala)).toBe('Bramble, Koala, Shiny · Rare. Read its plaque')
  })
})

describe('the curator', () => {
  const list = previewTreasures(books, '2026-12-09')
  it('talks about the museum, the same all day', () => {
    expect(curatorLines(list)[0]).toBe(`We have ${list.length} treasures now. I count them every morning!`)
    const a = curatorHello({ treasures: list, today: '2026-12-09', hour: 10 })
    expect(curatorHello({ treasures: list, today: '2026-12-09', hour: 10 })).toBe(a)
    expect(typeof a).toBe('string')
    expect(a.length).toBeGreaterThan(0)
  })

  it('has a preview with enough treasures to open the museum, in both halls', () => {
    expect(museumOpen(list)).toBe(true)
    expect(list.some((x) => x.hall === 'creature') && list.some((x) => x.hall === 'darts')).toBe(true)
    expect(list.every((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.day))).toBe(true)
  })
})

describe('the Night room (T-0225)', () => {
  const b = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `T ${id}`, authors: ['A'], color: '#888888', status: 'reading', addedAt: 0, ...extra })

  it('rests a night creature for every sleep read she has read in, as in her aquarium, the latest first', () => {
    const books = [
      b('s1', { readingLog: { '2026-12-01': 0.1 } }),
      b('s2', { finished: ['2026-12-10'] }),
      b('s3'), // never read in yet
      b('a1', { readingLog: { '2026-12-12': 0.5 } }), // not a sleep read
    ]
    const sleep = new Set(['s1', 's2', 's3'])
    const list = nightCase(books, sleep)
    expect(list.map((c) => c.bookId)).toEqual(['s2', 's1'])
    for (const c of list) {
      const look = fishLook(c.bookId, true)
      expect(c.kind).toBe(look.kind)
      expect((NIGHT_KINDS as readonly string[]).includes(c.kind)).toBe(true)
      expect(c.accent).toBe(look.colours.accent)
    }
    expect(nightCase(books, new Set())).toEqual([])
  })

  it('keeps the newest few, and says how many rest by the lamp', () => {
    const many = Array.from({ length: 14 }, (_, i) => b(`s${i}`, { readingLog: { [`2026-11-${String(i + 1).padStart(2, '0')}`]: 0.1 } }))
    const list = nightCase(many, new Set(many.map((x) => x.id)))
    expect(list).toHaveLength(NIGHT_CASE_MAX)
    expect(list[0].bookId).toBe('s13')
    expect(nightLine(0)).toMatch(/sleep read/)
    expect(nightLine(1)).toBe('1 night creature resting by the lamp')
    expect(nightLine(3)).toBe('3 night creatures resting by the lamp')
  })
})
