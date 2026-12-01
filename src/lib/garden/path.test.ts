import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { addDays } from '../creatures/days'
import { deriveGarden } from './garden'
import { BENCH_RUN, KEPT_STONE, REPAIRED_STONE, hasMark, markOf, pathStones, stonesByDay, yearPaths } from './path'
import type { Stone } from './path'

/**
 * The stepping-stone path (T-0135 Done when 1, D-0103): which days get a stone, its colour, gold,
 * lanterns, benches, one path per year, marks as a list, and nothing saved.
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
/** a book read on these days, a share each */
const readOn = (days: string[], over: Partial<Book> = {}, share = 0.1): Book =>
  book({ readingLog: Object.fromEntries(days.map((d) => [d, share])), ...over })
const run = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

const stones = (books: Book[]) => pathStones(books, TODAY)
const dayOf = (books: Book[], day: string) => stones(books).find((s) => s.day === day)
const days = (list: Stone[]) => list.map((s) => s.day)

describe('stone days', () => {
  it('puts a stone on every day she read, and grass on a day she did not', () => {
    const list = stones([readOn(['2026-03-01', '2026-03-02', '2026-03-04'])])
    expect(days(list)).toEqual(['2026-03-01', '2026-03-02', '2026-03-04'])
    expect(list.some((s) => s.day === '2026-03-03')).toBe(false)
  })

  it('puts a stone in the sleep read’s colour on a day with only a sleep read (ticked itself or its series)', () => {
    const ticked = readOn(['2026-03-05'], { sleepRead: true, color: '#123456' })
    expect(dayOf([ticked], '2026-03-05')?.color).toBe('#123456')
    const a = readOn(['2026-03-06'], { series: 'Moomins', seriesIndex: 1, sleepSeries: 'moomins', color: '#abcdef' })
    const b = book({ series: 'Moomins', seriesIndex: 2, sleepSeries: 'moomins' })
    const s = dayOf([a, b], '2026-03-06')
    expect(s?.color).toBe('#abcdef')
    expect(s && hasMark(s, 'gold')).toBe(false)
  })

  it('gives a day with a sleep read and a normal book the normal book’s colour', () => {
    const sleep = readOn(['2026-03-07'], { sleepRead: true, color: '#000001' }, 0.5)
    const normal = readOn(['2026-03-07'], { color: '#000002' }, 0.05)
    expect(dayOf([sleep, normal], '2026-03-07')?.color).toBe('#000002')
  })

  it('gives a day with only a wish read no stone', () => {
    expect(stones([readOn(['2026-03-08'], { wish: true })])).toEqual([])
  })

  it('puts a stone on a finish day with no log entry', () => {
    const s = dayOf([book({ status: 'read', finished: ['2026-03-09'], color: '#0f0' })], '2026-03-09')
    expect(s?.color).toBe('#0f0')
  })

  it('leaves out days after today', () => {
    expect(stones([readOn(['2026-12-01'])])).toEqual([])
  })
})

describe('the colour of a stone', () => {
  it('is the colour of the book with the larger log amount that day', () => {
    const a = readOn(['2026-04-01'], { color: '#aaa' }, 0.1)
    const b = readOn(['2026-04-01'], { color: '#bbb' }, 0.3)
    expect(dayOf([a, b], '2026-04-01')?.color).toBe('#bbb')
  })

  it('on a tie, is the book finished that day, then by title', () => {
    const a = readOn(['2026-04-02'], { color: '#aaa', title: 'Alpha' }, 0.2)
    const b = readOn(['2026-04-02'], { color: '#bbb', title: 'Beta', status: 'read', finished: ['2026-04-02'] }, 0.2)
    expect(dayOf([a, b], '2026-04-02')?.color).toBe('#bbb')
    const c = readOn(['2026-04-03'], { color: '#ccc', title: 'Zebra' }, 0.2)
    const d = readOn(['2026-04-03'], { color: '#ddd', title: 'Apple' }, 0.2)
    expect(dayOf([c, d], '2026-04-03')?.color).toBe('#ddd')
  })
})

describe('gold stones', () => {
  it('makes a finish day gold and lists the book, also for a re-read’s finish', () => {
    const hobbit = readOn(['2026-05-01'], { title: 'The Hobbit', status: 'read', finished: ['2025-02-01', '2026-05-01'], readCount: 2 })
    const s = dayOf([hobbit], '2026-05-01')!
    expect(markOf(s, 'gold')?.books?.map((b) => b.title)).toEqual(['The Hobbit'])
    expect(hasMark(dayOf([hobbit], '2025-02-01')!, 'gold')).toBe(true)
  })

  it('lists both books when two were finished on one day', () => {
    const a = book({ title: 'A', status: 'read', finished: ['2026-05-02'] })
    const b = book({ title: 'B', status: 'read', finished: ['2026-05-02'] })
    expect(markOf(dayOf([a, b], '2026-05-02')!, 'gold')?.books?.map((x) => x.title).sort()).toEqual(['A', 'B'])
  })

  it('makes no gold for a sleep read’s finish or a did-not-finish', () => {
    const sleep = readOn(['2026-05-03'], { sleepRead: true, status: 'read', finished: ['2026-05-03'] })
    expect(hasMark(dayOf([sleep], '2026-05-03')!, 'gold')).toBe(false)
    const dnf = readOn(['2026-05-04'], { status: 'dnf' })
    expect(hasMark(dayOf([dnf], '2026-05-04')!, 'gold')).toBe(false)
  })
})

describe('lanterns', () => {
  const trilogy = (sleepSeries?: string) => [
    book({ title: 'One', series: 'Ring', seriesIndex: 1, status: 'read', finished: ['2026-06-01'], sleepSeries }),
    book({ title: 'Two', series: 'Ring', seriesIndex: 2, status: 'read', finished: ['2026-06-10'], sleepSeries }),
    book({ title: 'Three', series: 'Ring', seriesIndex: 3, status: 'read', finished: ['2026-06-20'], sleepSeries }),
  ]

  it('stands by the day the last out book of a 3-book series was finished', () => {
    const books = trilogy()
    expect(markOf(dayOf(books, '2026-06-20')!, 'lantern')?.series).toEqual(['Ring'])
  })

  it('does not stand by a middle book', () => {
    const books = trilogy()
    books[2] = { ...books[2], status: 'reading', finished: [] }
    expect(hasMark(dayOf(books, '2026-06-10')!, 'lantern')).toBe(false)
    expect(stones(books).some((s) => hasMark(s, 'lantern'))).toBe(false)
  })

  it('never stands by a sleep series', () => {
    const books = trilogy('ring')
    expect(stones(books).some((s) => hasMark(s, 'lantern'))).toBe(false)
  })

  it('is not held back by a book of the series that is not out yet', () => {
    const books = [...trilogy(), book({ title: 'Four', series: 'Ring', seriesIndex: 4, status: 'want', releaseDate: '2027-03-01' })]
    expect(hasMark(dayOf(books, '2026-06-20')!, 'lantern')).toBe(true)
  })
})

describe('benches', () => {
  const benches = (list: Stone[]) => list.filter((s) => hasMark(s, 'bench')).map((s) => s.day)

  it('puts one bench after 7 stone days in a row, and two after 14', () => {
    expect(BENCH_RUN).toBe(7)
    expect(benches(stones([readOn(run('2026-07-01', 7))]))).toEqual(['2026-07-07'])
    expect(benches(stones([readOn(run('2026-07-01', 14))]))).toEqual(['2026-07-07', '2026-07-14'])
  })

  it('puts none for 6 days, a gap, and 6 more', () => {
    expect(benches(stones([readOn([...run('2026-07-01', 6), ...run('2026-07-08', 6)])]))).toEqual([])
  })

  it('keeps the run going through a sleep-read-only day', () => {
    const normal = readOn([...run('2026-08-01', 6), ...run('2026-08-08', 3)])
    const sleep = readOn(['2026-08-07'], { sleepRead: true })
    expect(benches(stones([normal, sleep]))).toEqual(['2026-08-07'])
  })

  it('a repaired day (skip days) is a pale stone with a shield that keeps the run going, with no bench of its own', () => {
    const read = readOn([...run('2026-09-01', 6), ...run('2026-09-08', 7)])
    const repaired = new Set(['2026-09-07'])
    const list = pathStones([read], TODAY, undefined, undefined, repaired)
    const shield = list.find((s) => s.day === '2026-09-07')!
    expect(shield.color).toBe(REPAIRED_STONE)
    expect(shield.book).toBeUndefined()
    expect(hasMark(shield, 'shield')).toBe(true)
    // the 7th day in a row is the repaired one: no bench there, but the run goes on to 14
    expect(benches(list)).toEqual(['2026-09-14'])
    // without the repair: a gap, and a bench only after the 7 days after it
    expect(benches(stones([read]))).toEqual(['2026-09-14'])
    const short = readOn([...run('2026-10-01', 6), ...run('2026-10-08', 3)])
    expect(benches(pathStones([short], TODAY, undefined, undefined, new Set(['2026-10-07'])))).toEqual([])
    // the repaired day counts in the run: 3 read, 1 repaired, 3 read makes 7 in a row
    expect(benches(pathStones([readOn([...run('2026-10-01', 3), ...run('2026-10-05', 3)])], TODAY, undefined, undefined, new Set(['2026-10-04'])))).toEqual(['2026-10-07'])
  })

  it('a repaired day she read after all is just her reading day', () => {
    const list = pathStones([readOn(['2026-09-07'])], TODAY, undefined, undefined, new Set(['2026-09-07']))
    expect(hasMark(list[0], 'shield')).toBe(false)
    expect(list[0].book).toBeDefined()
  })
})

describe('one path per reading year', () => {
  it('gives stones in 2025 and 2026 a path each, in its own year garden, and the Earlier garden none', () => {
    const books = [
      readOn(['2025-03-01', '2026-03-01']),
      book({ status: 'read', finished: ['2026-02-01'] }),
      book({ status: 'read', readCount: 1 }), // a finish with no day: the "Earlier" garden
    ]
    const garden = deriveGarden(books, [], { today: TODAY })
    expect(garden.years.map((y) => y.label)).toEqual(['2026', '2025', 'Earlier'])
    expect(garden.years[0].path?.stones.map((s) => s.day)).toEqual(['2026-02-01', '2026-03-01'])
    expect(garden.years[1].path?.stones.map((s) => s.day)).toEqual(['2025-03-01'])
    expect(garden.years[2].path).toBeUndefined()
  })

  it('gives a year with stones but no finished book a garden with its path', () => {
    const garden = deriveGarden([readOn(['2026-01-05', '2026-01-06'])], [], { today: TODAY })
    expect(garden.years).toHaveLength(1)
    expect(garden.years[0].plants).toEqual([])
    expect(garden.years[0].beds).toBe(1)
    expect(garden.years[0].path?.stones).toHaveLength(2)
  })

  it('takes the next place after yesterday’s stone, and one place of grass for a missed day or a missed month', () => {
    const path = yearPaths(stones([readOn(['2026-03-01', '2026-03-02', '2026-03-04', '2026-05-01'])])).get(2026)!
    expect(path.stones.map((s) => s.place)).toEqual([0, 1, 3, 5])
  })
})

describe('marks', () => {
  it('keeps a stone’s marks as a list, so a later kind of mark fits without a new shape', () => {
    const s = stones([book({ status: 'read', finished: ['2026-09-01'] })])[0]
    expect(Array.isArray(s.marks)).toBe(true)
    expect(s.marks.map((m) => m.kind)).toEqual(['gold'])
    const withNote: Stone = { ...s, marks: [...s.marks, { kind: 'music-note' }] }
    expect(hasMark(withNote, 'music-note')).toBe(true)
    expect(Object.keys(withNote).sort()).toEqual(Object.keys(s).sort())
  })

  it('can be looked up by day from outside the garden', () => {
    const map = stonesByDay([readOn(['2026-10-01'])], TODAY)
    expect(map.get('2026-10-01')?.day).toBe('2026-10-01')
  })
})

describe('nothing saved (D-0103 §7)', () => {
  it('writes no choice-log event and reads no new field', () => {
    const known = new Set([
      'id', 'title', 'authors', 'color', 'status', 'addedAt', 'finished', 'readingLog', 'readCount', 'sleepRead', 'sleepSeries',
      'series', 'seriesIndex', 'wish', 'genres', 'pages', 'minutes', 'published', 'year', 'releaseDate', 'tropes', 'seasons',
      'formats', 'format', 'coverUrl', 'storytelId', 'started', 'progress', 'language', 'originalTitle', 'editedAt', 'places', 'edges',
    ])
    const read = new Set<string>()
    const watch = (b: Book): Book =>
      new Proxy(b, {
        get(target, key, recv) {
          if (typeof key === 'string') read.add(key)
          return Reflect.get(target, key, recv)
        },
      })
    const books = [
      readOn(run('2026-07-01', 9), { title: 'One', series: 'Ring', seriesIndex: 1, status: 'read', finished: ['2026-07-09'] }),
      book({ title: 'Two', series: 'Ring', seriesIndex: 2, status: 'read', finished: ['2026-07-03'] }),
    ].map(watch)
    const log = Object.freeze([]) as unknown as never[]
    const garden = deriveGarden(books, log, { today: TODAY })
    expect(garden.years[0].path?.stones.length).toBe(9)
    expect(log).toHaveLength(0)
    const unknown = [...read].filter((k) => !known.has(k))
    expect(unknown).toEqual([])
  })
})

describe('places kept free for marks (T-0135 review, fix 4)', () => {
  it('keeps the place after a bench’s stone free for the bench, so the next stone moves one on', () => {
    const path = yearPaths(stones([readOn(run('2026-07-01', 9))])).get(2026)!
    expect(path.stones.map((s) => s.place)).toEqual([0, 1, 2, 3, 4, 5, 6, 8, 9])
    expect(markOf(path.stones[6], 'bench')?.place).toBe(7)
  })

  it('keeps the place after a series book’s gold stone free for a lantern, now or later', () => {
    const books = [
      book({ title: 'One', series: 'Ring', seriesIndex: 1, finished: ['2026-06-01'], status: 'read' }),
      book({ title: 'Two', series: 'Ring', seriesIndex: 2, finished: ['2026-06-02'], status: 'read' }),
      readOn(['2026-06-03']),
    ]
    const path = yearPaths(stones(books)).get(2026)!
    // 1 June keeps place 1 (no lantern yet: the series wasn't finished then), 2 June has its lantern in place 3
    expect(path.stones.map((s) => s.place)).toEqual([0, 2, 4])
    expect(markOf(path.stones[1], 'lantern')?.place).toBe(3)
    // a standalone book's gold stone keeps nothing free
    expect(yearPaths(stones([book({ status: 'read', finished: ['2026-06-01'] }), readOn(['2026-06-02'])])).get(2026)!.stones.map((s) => s.place)).toEqual([0, 1])
  })

  it('puts one lantern by a day that finished two series, naming both', () => {
    const books = [
      book({ title: 'A1', series: 'Alpha', seriesIndex: 1, finished: ['2026-05-01'], status: 'read' }),
      book({ title: 'A2', series: 'Alpha', seriesIndex: 2, finished: ['2026-05-09'], status: 'read' }),
      book({ title: 'B1', series: 'Beta', seriesIndex: 1, finished: ['2026-05-02'], status: 'read' }),
      book({ title: 'B2', series: 'Beta', seriesIndex: 2, finished: ['2026-05-09'], status: 'read' }),
    ]
    const s = dayOf(books, '2026-05-09')!
    expect(markOf(s, 'lantern')?.series?.slice().sort()).toEqual(['Alpha', 'Beta'])
  })
})

describe('kept days on the path (T-0153: T-0143 with T-0135, D-0110 §5)', () => {
  it('a kept day with nothing else on it is a plain grey stone with no book; a day with a book keeps its colour', () => {
    const b = readOn(['2026-11-20'], { color: '#a33' })
    const stones = pathStones([b], TODAY, new Set(['2026-11-19', '2026-11-20', '2026-11-30']))
    expect(stones.map((s) => s.day)).toEqual(['2026-11-19', '2026-11-20'])
    expect(stones[0]).toMatchObject({ color: KEPT_STONE, marks: [] })
    expect(stones[0].book).toBeUndefined()
    expect(stones[1].color).toBe('#a33')
  })

  it('the garden lays the kept stones on that year\'s path', () => {
    const g = deriveGarden([readOn(['2026-11-20'])], [], { today: TODAY, kept: new Set(['2026-11-18']) })
    const days = g.years.find((y) => y.year === 2026)?.path?.stones.map((s) => s.day)
    expect(days).toContain('2026-11-18')
  })
})
