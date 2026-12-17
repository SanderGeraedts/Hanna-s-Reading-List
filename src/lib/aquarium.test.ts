import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { DAY_KINDS, FISH_PALETTES, GOLDEN, NIGHT_KINDS, SLEEPY_SIZE, aquariumTanks, completedSeriesByYear, fishLook, fishOf, fishSize, longestRunByYear, tankEvening, tankHeight, tankLine } from './aquarium'

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A'],
  color: '#cc4466',
  status: 'want',
  addedAt: new Date(2024, 4, 10).getTime(),
  ...extra,
})
const read = (id: string, days: string[], extra: Partial<Book> = {}) => book(id, { status: 'read', finished: days, ...extra })

describe('the kind and colours of a fish (T-0224)', () => {
  it('is a real kind in one of its pretty colourings, random but fixed per book', () => {
    const a = fishLook('book-1', false)
    expect(fishLook('book-1', false)).toEqual(a)
    expect(DAY_KINDS).toContain(a.kind)
    expect(FISH_PALETTES[a.kind]).toContainEqual(a.colours)
    // over many books every day kind turns up, in more than one colouring
    const looks = Array.from({ length: 400 }, (_, i) => fishLook(`id-${i}`, false))
    expect(new Set(looks.map((l) => l.kind))).toEqual(new Set(DAY_KINDS))
    expect(new Set(looks.filter((l) => l.kind === 'clownfish').map((l) => l.colours.body)).size).toBeGreaterThan(1)
  })
  it('no longer follows the cover or the genre', () => {
    const one = fishOf(book('same', { color: '#000000', genres: ['Fantasy'] }), false)
    const two = fishOf(book('same', { color: '#ff0000', accent: '#00ff00', genres: ['Romance'] }), false)
    expect([two.kind, two.body, two.fin, two.accent]).toEqual([one.kind, one.body, one.fin, one.accent])
  })
  it('makes a sleep read a glowing night creature, never a day fish', () => {
    const kinds = new Set(Array.from({ length: 200 }, (_, i) => fishLook(`s-${i}`, true).kind))
    expect(kinds).toEqual(new Set(NIGHT_KINDS))
    const f = fishOf(book('n', { rating: 5 }), true)
    expect(NIGHT_KINDS as readonly string[]).toContain(f.kind)
    // a 5-star sleep read stays a night creature, not the golden fish
    expect(f.golden).toBeUndefined()
  })
})

describe('a fish’s size and colours (T-0177)', () => {
  it('grows with the pages, from small to big, and is usual without pages', () => {
    expect(fishSize(300)).toBe(1)
    expect(fishSize(80)).toBe(0.71)
    expect(fishSize(40)).toBe(0.7)
    expect(fishSize(600)).toBe(1.4)
    expect(fishSize(1200)).toBe(1.4)
    expect(fishSize(150)).toBeLessThan(fishSize(450))
    expect(fishSize(undefined)).toBe(1)
    expect(fishSize(0)).toBe(1)
  })
  it('is a little sleepy fish near the bottom for a sleep read', () => {
    const awake = fishOf(book('a', { pages: 300 }), false)
    const sleepy = fishOf(book('a', { pages: 300 }), true)
    expect(sleepy.size).toBe(SLEEPY_SIZE)
    expect(sleepy.sleepy).toBe(true)
    expect(sleepy.y).toBeGreaterThanOrEqual(74)
    expect(awake.y).toBeLessThanOrEqual(66)
  })
  it('swims in the same place every visit, inside the tank', () => {
    const a = fishOf(book('same'), false)
    expect(fishOf(book('same'), false)).toEqual(a)
    for (let i = 0; i < 200; i++) {
      const f = fishOf(book(`b${i}`), i % 3 === 0)
      expect(f.x).toBeGreaterThanOrEqual(8)
      expect(f.x).toBeLessThanOrEqual(92)
      expect(f.y).toBeGreaterThanOrEqual(12)
      expect(f.y).toBeLessThanOrEqual(82)
    }
  })
})

describe('her tanks, one per reading year (T-0177)', () => {
  it('has a tank per year she finished books, newest first, fish in the order she finished them', () => {
    const tanks = aquariumTanks([
      read('a', ['2025-03-01']),
      read('b', ['2026-02-10']),
      read('c', ['2026-01-05']),
      book('pile'),
      book('wish', { status: 'read', wish: true, finished: ['2026-01-01'] }),
    ])
    expect(tanks.map((t) => t.year)).toEqual([2026, 2025])
    expect(tanks[0].fish.map((f) => f.bookId)).toEqual(['c', 'b'])
    expect(tanks[1].fish.map((f) => f.bookId)).toEqual(['a'])
  })
  it('counts a finish without a day in the year the book was added', () => {
    const tanks = aquariumTanks([read('old', []), read('new', ['2026-05-01'])])
    expect(tanks.map((t) => t.year)).toEqual([2026, 2024])
    expect(tanks[1].fish[0].bookId).toBe('old')
    expect(tanks[1].months).toEqual([5])
  })
  it('puts a re-read in each year’s tank, but only once in a tank', () => {
    const tanks = aquariumTanks([read('again', ['2025-01-02', '2026-03-04', '2026-09-09'], { readCount: 3 })])
    expect(tanks.map((t) => [t.year, t.fish.length])).toEqual([
      [2026, 1],
      [2025, 1],
    ])
    expect(tanks[0].fish[0].day).toBe('2026-09-09')
  })
  it('grows a plant for every month she read that year', () => {
    const [t] = aquariumTanks([read('a', ['2026-01-05']), read('b', ['2026-01-20']), read('c', ['2026-07-01']), read('d', ['2026-12-31'])])
    expect(t.months).toEqual([1, 7, 12])
  })
  it('puts a treasure chest in a year whose book goal she reached, and none without a goal or short of it', () => {
    const books = [read('a', ['2026-01-05']), read('b', ['2026-02-05']), read('c', ['2025-02-05'])]
    const tanks = aquariumTanks(books, { 2026: 2, 2025: 3 })
    expect(tanks.find((t) => t.year === 2026)!.chest).toBe(true)
    expect(tanks.find((t) => t.year === 2025)!.chest).toBe(false)
    expect(aquariumTanks(books).every((t) => !t.chest)).toBe(true)
  })
  it('counts a sleep read as half a book for the chest, as the goal ring does', () => {
    const books = [read('a', ['2026-01-05']), read('s', ['2026-02-05'], { sleepRead: true })]
    expect(aquariumTanks(books, { 2026: 2 })[0].chest).toBe(false)
    expect(aquariumTanks(books, { 2026: 1 })[0].chest).toBe(true)
  })
  it('builds a castle for the series she finished most books of that year (at least two)', () => {
    const s = (id: string, n: number, day: string, series: string) => read(id, [day], { series, seriesIndex: n })
    const books = [
      s('m1', 1, '2026-01-01', 'Moonlight'),
      s('m2', 2, '2026-02-01', 'Moonlight'),
      s('m3', 3, '2026-03-01', 'Moonlight'),
      s('d1', 1, '2026-04-01', 'Dragons'),
      s('d2', 2, '2026-05-01', 'Dragons'),
      s('x1', 1, '2025-04-01', 'Lonely'),
      s('x2', 2, '2024-04-01', 'Lonely'),
    ]
    const tanks = aquariumTanks(books)
    expect(tanks.find((t) => t.year === 2026)!.castle).toBe('Moonlight')
    // one book of a series in a year is no favourite
    expect(tanks.find((t) => t.year === 2025)!.castle).toBeUndefined()
  })
  it('makes a sleep read a sleepy fish', () => {
    const [t] = aquariumTanks([read('s', ['2026-02-05'], { sleepRead: true }), read('a', ['2026-02-06'])])
    expect(t.fish.map((f) => [f.bookId, f.sleepy])).toEqual([
      ['s', true],
      ['a', false],
    ])
  })
  it('lets the fish of one series swim as a school, only with two or more in the tank (T-0224)', () => {
    const s = (id: string, n: number, day: string, series: string) => read(id, [day], { series, seriesIndex: n })
    const books = [s('m1', 1, '2026-01-01', 'Moonlight'), s('m2', 2, '2026-02-01', 'Moonlight'), s('x1', 1, '2026-04-01', 'Lonely'), s('x2', 2, '2025-04-01', 'Lonely'), read('a', ['2026-03-01'])]
    const t = aquariumTanks(books).find((t) => t.year === 2026)!
    const school = (id: string) => t.fish.find((f) => f.bookId === id)!.school
    expect(school('m1')).toBeDefined()
    expect(school('m2')).toBe(school('m1'))
    expect(school('x1')).toBeUndefined()
    expect(school('a')).toBeUndefined()
  })
  it('grows a glowing sea plant for each month she read a sleep read in (T-0224)', () => {
    const books = [
      read('s', ['2026-03-20'], { sleepRead: true, readingLog: { '2026-02-10': 0.1, '2026-03-02': 0.2, '2025-12-30': 0.1 } }),
      read('a', ['2026-05-01'], { readingLog: { '2026-07-01': 0.5 } }),
    ]
    const t = aquariumTanks(books).find((t) => t.year === 2026)!
    expect(t.nightMonths).toEqual([2, 3])
    expect(aquariumTanks([read('a', ['2026-05-01'])])[0].nightMonths).toBeUndefined()
    expect(tankLine(t)).toContain('1 night creature')
  })
  it('keeps the diver going on sleep-read nights: they count as reading days already (T-0224)', () => {
    const days = Array.from({ length: 14 }, (_, i) => `2026-01-${String(i + 1).padStart(2, '0')}`)
    const sleepOnly = read('s', ['2026-01-14'], { sleepRead: true, readingLog: Object.fromEntries(days.map((d) => [d, 0.05])) })
    expect(aquariumTanks([sleepOnly])[0].diver).toBe(true)
  })
  it('has no tanks when she has finished nothing', () => {
    expect(aquariumTanks([book('a'), book('b', { status: 'reading' })])).toEqual([])
  })
  it('says what each tank holds and earned', () => {
    expect(tankLine({ year: 2026, fish: [fishOf(book('a'), false)], months: [3], chest: false })).toBe('1 fish · 1 plant for the months you read')
    expect(tankLine({ year: 2026, fish: [], months: [1, 2], chest: true, goal: 30, castle: 'Moonlight' })).toBe(
      '0 fish · 2 plants for the months you read · a treasure chest for reaching your goal of 30 books · a castle for Moonlight',
    )
  })
  it('draws a busier tank taller, up to a limit', () => {
    expect(tankHeight(1, false)).toBeLessThan(tankHeight(20, false))
    expect(tankHeight(500, false)).toBe(640)
    expect(tankHeight(500, true)).toBe(520)
  })
})

describe('the new finds in a tank (T-0185)', () => {
  const tank = (books: Book[], year: number, kept?: ReadonlySet<string>) => aquariumTanks(books, {}, () => 0, kept).find((t) => t.year === year)!
  const logged = (days: string[]) => Object.fromEntries(days.map((d) => [d, 0.01]))
  const run = (from: string, n: number) =>
    Array.from({ length: n }, (_, i) => {
      const d = new Date(`${from}T12:00:00Z`)
      d.setUTCDate(d.getUTCDate() + i)
      return d.toISOString().slice(0, 10)
    })

  it('a book rated 5 stars is a golden fish of its own kind', () => {
    const t = tank([read('g', ['2026-02-01'], { rating: 5, genres: ['Fantasy'] }), read('h', ['2026-02-02'], { rating: 4.5 })], 2026)
    const g = t.fish.find((f) => f.bookId === 'g')!
    expect(g.golden).toBe(true)
    expect(g.kind).toBe(fishLook('g', false).kind)
    expect({ body: g.body, fin: g.fin, accent: g.accent }).toEqual(GOLDEN)
    expect(t.fish.find((f) => f.bookId === 'h')!.golden).toBeUndefined()
  })

  it('a shell per author with 3 or more books finished that year', () => {
    const books = [
      read('a1', ['2026-01-01'], { authors: ['Robin Hobb'] }),
      read('a2', ['2026-02-01'], { authors: ['Robin Hobb'] }),
      read('a3', ['2026-03-01'], { authors: ['Robin Hobb'] }),
      read('b1', ['2026-01-01'], { authors: ['Agatha Christie'] }),
      read('b2', ['2026-02-01'], { authors: ['Agatha Christie'] }),
      read('b3', ['2025-03-01'], { authors: ['Agatha Christie'] }),
    ]
    expect(tank(books, 2026).shells).toEqual(['Robin Hobb'])
    expect(tank(books, 2025).shells).toBeUndefined()
  })

  it('a re-read of the same book does not count twice for a shell', () => {
    const books = [read('a1', ['2026-01-01', '2026-05-01'], { authors: ['X'] }), read('a2', ['2026-02-01'], { authors: ['X'] })]
    expect(tank(books, 2026).shells).toBeUndefined()
  })

  it('a diver for 14 reading days in a row within that year, kept days counting too', () => {
    const fourteen = run('2026-03-01', 14)
    expect(tank([read('a', ['2026-03-20'], { readingLog: logged(fourteen) })], 2026).diver).toBe(true)
    const thirteen = run('2026-03-01', 13)
    expect(tank([read('a', ['2026-03-20'], { readingLog: logged(thirteen) })], 2026).diver).toBeUndefined()
    // 13 logged days and the next one kept: 14 in a row
    expect(tank([read('a', ['2026-03-20'], { readingLog: logged(thirteen) })], 2026, new Set(['2026-03-14'])).diver).toBe(true)
  })

  it('counts the run within the year: days over New Year are split', () => {
    const runs = longestRunByYear(run('2025-12-25', 14))
    expect(runs.get(2025)).toBe(7)
    expect(runs.get(2026)).toBe(7)
    expect(longestRunByYear(['2026-01-01', '2026-01-02', '2026-01-04']).get(2026)).toBe(2)
  })

  it('a starfish per series completed that year, in the year its last missing book was read', () => {
    const books = [
      read('m1', ['2025-05-01'], { series: 'Moonlight', seriesIndex: 1 }),
      read('m2', ['2026-02-01'], { series: 'Moonlight', seriesIndex: 2 }),
      read('s1', ['2026-01-01'], { series: 'Sunrise', seriesIndex: 1 }),
      book('s2', { series: 'Sunrise', seriesIndex: 2 }),
      read('d1', ['2026-01-01'], { series: 'Dawn', seriesIndex: 1 }),
      read('d2', ['2026-04-01', '2024-01-01'], { series: 'Dawn', seriesIndex: 2 }),
    ]
    // Dawn was complete in 2026 (its book 2 was first read in 2024, book 1 in 2026)
    expect(completedSeriesByYear(books).get(2026)?.sort()).toEqual(['Dawn', 'Moonlight'])
    expect(tank(books, 2026).starfish?.sort()).toEqual(['Dawn', 'Moonlight'])
    expect(tank(books, 2025).starfish).toBeUndefined()
  })

  it('the tank line lists the new finds', () => {
    const t = {
      year: 2026,
      fish: [fishOf(read('g', ['2026-01-01'], { rating: 5 }), false)],
      months: [],
      chest: false,
      shells: ['A', 'B'],
      starfish: ['S'],
      diver: true,
    }
    expect(tankLine(t)).toBe('1 fish · 1 golden fish · 2 shells · 1 starfish · diver')
    expect(tankLine({ ...t, fish: [], shells: ['A'], starfish: undefined, diver: false })).toBe('0 fish · 1 shell')
  })
})

describe('the tank’s evening (T-0224)', () => {
  it('starts at the app’s evening hour and ends when a new day starts; the dev server previews either', () => {
    expect(tankEvening(new Date(2026, 11, 17, 16, 59))).toBe(false)
    expect(tankEvening(new Date(2026, 11, 17, 17, 0))).toBe(true)
    expect(tankEvening(new Date(2026, 11, 17, 23, 30))).toBe(true)
    expect(tankEvening(new Date(2026, 11, 18, 7, 0))).toBe(false)
    expect(tankEvening(new Date(2026, 11, 17, 10, 0), '?demo=1&tank=evening', true)).toBe(true)
    expect(tankEvening(new Date(2026, 11, 17, 20, 0), '?tank=day', true)).toBe(false)
    // only as a preview
    expect(tankEvening(new Date(2026, 11, 17, 10, 0), '?tank=evening', false)).toBe(false)
  })
})
