import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  PIECES,
  PIECES_PER_COTTAGE,
  builderMood,
  buildSteps,
  cottagePalette,
  cottagePop,
  daysSinceReading,
  longDay,
  materialCount,
  materialLine,
  nextPiece,
  plotLine,
  readCottageSeen,
  residentFor,
  village,
  villageFrom,
  writeCottageSeen,
} from './cottage'

const TODAY = '2026-12-20'

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A'],
  color: '#ff0000',
  status: 'want',
  addedAt: 0,
  pileFrom: '2026-12-01',
  ...extra,
})
/** a pile book finished on `day` */
const done = (id: string, day: string, extra: Partial<Book> = {}) =>
  book(id, { status: 'read', started: [day], finished: [day], readingLog: { [day]: 10 }, ...extra })

/** n pile books finished from 3 December on, one a day (wrapping inside December) */
const finishes = (n: number) => Array.from({ length: n }, (_, i) => done(`f${String(i).padStart(2, '0')}`, `2026-12-${String(3 + (i % 17)).padStart(2, '0')}`, { addedAt: i }))

describe('the pieces', () => {
  it('build a cottage of about 20 books, foundation first and a finishing touch last', () => {
    expect(PIECES_PER_COTTAGE).toBe(20)
    expect(PIECES[0].id).toBe('foundation')
    expect(PIECES.map((p) => p.id)).toEqual(expect.arrayContaining(['wall-low', 'door', 'window-left', 'roof-left', 'chimney', 'smoke', 'path', 'flowers-left', 'fence']))
    expect(PIECES.findIndex((p) => p.id === 'door')).toBeLessThan(PIECES.findIndex((p) => p.id === 'roof-left'))
    expect(PIECES.findIndex((p) => p.id === 'chimney')).toBeLessThan(PIECES.findIndex((p) => p.id === 'smoke'))
    expect(new Set(PIECES.map((p) => p.id)).size).toBe(PIECES.length)
  })
})

describe('buildSteps and village', () => {
  it('counts only books finished from the pile: never Someday or an older finish', () => {
    const books = [
      done('pile', '2026-12-05'),
      // on Someday when finished (never started there: starting it would move it to the pile)
      done('someday', '2026-12-05', { pileFrom: undefined, started: undefined, someday: { since: '2026-12-02' } }),
      // finished before the pile started counting
      done('old', '2026-11-20'),
      // still waiting on the pile
      book('waiting'),
    ]
    expect(buildSteps(books, TODAY).map((s) => s.book.id)).toEqual(['pile'])
  })

  it('since 10 December a finished Someday book builds a piece too, a sleep read never (T-0191)', () => {
    const someday = (id: string, day: string, extra: Partial<Book> = {}) =>
      done(id, day, { pileFrom: undefined, started: undefined, someday: { since: '2026-12-02' }, ...extra })
    const books = [
      done('pile', '2026-12-05'),
      someday('before', '2026-12-09'),
      someday('from', '2026-12-10'),
      someday('later', '2026-12-12'),
      someday('future', '2026-12-25'),
      someday('sleep', '2026-12-12', { sleepRead: true }),
    ]
    const ids = buildSteps(books, TODAY).map((s) => s.book.id)
    expect(ids).toEqual(expect.arrayContaining(['pile', 'from', 'later']))
    expect(ids).not.toContain('before')
    expect(ids).not.toContain('future')
    expect(ids).not.toContain('sleep')
    expect(ids.slice(0, 3)).toEqual(['pile', 'from', 'later'])
  })

  it('builds in finishing order, each finish one piece', () => {
    const books = [done('b', '2026-12-09'), done('a', '2026-12-04'), done('c', '2026-12-15')]
    const v = village(books, TODAY)
    expect(v.current.steps.map((s) => s.book.id)).toEqual(['a', 'b', 'c'])
    expect(v.current.pieces).toBe(3)
    expect(v.done).toEqual([])
    expect(nextPiece(v.current).id).toBe(PIECES[3].id)
  })

  it('finishes a cottage at 20 books, moves it to the village and starts a fresh plot', () => {
    const v = village(finishes(20), TODAY)
    expect(v.done).toHaveLength(1)
    expect(v.done[0].done).toBe(true)
    expect(v.done[0].pieces).toBe(20)
    expect(v.done[0].finishedOn).toBe(v.done[0].steps.at(-1)!.day)
    expect(v.current).toMatchObject({ index: 1, pieces: 0, done: false })
    expect(v.total).toBe(20)
  })

  it('keeps going: 47 books are two cottages and 7 pieces of the third', () => {
    const steps = Array.from({ length: 47 }, (_, i) => ({ book: book(`x${i}`), day: '2026-12-05' }))
    const v = villageFrom(steps)
    expect(v.done.map((c) => c.index)).toEqual([0, 1])
    expect(v.current.index).toBe(2)
    expect(v.current.pieces).toBe(7)
    expect(v.done[1].steps[0].book.id).toBe('x20')
  })

  it('ignores finishes after today', () => {
    expect(village([done('later', '2026-12-25')], TODAY).total).toBe(0)
  })
})

describe('the lines', () => {
  it('say what is built and how far to go, gently', () => {
    expect(plotLine({ pieces: 0, index: 0 })).toMatch(/fresh plot/)
    expect(plotLine({ pieces: 7, index: 0 })).toBe('7 of 20 pieces · 13 books to go')
    expect(plotLine({ pieces: 19, index: 0 })).toBe('19 of 20 pieces · 1 book to go')
  })

  it('count one material per book on the pile', () => {
    expect(materialCount([book('a'), book('b'), done('c', '2026-12-05'), book('s', { pileFrom: undefined, someday: { since: '2026-12-02' } })])).toBe(2)
    expect(materialLine(1)).toBe('1 book of materials on your pile')
    expect(materialLine(0)).toMatch(/empty/)
  })

  it('write a long date', () => {
    expect(longDay('2026-12-03')).toBe('3 December 2026')
  })
})

describe('cottagePalette', () => {
  it('is fixed per cottage', () => {
    expect(cottagePalette(3)).toEqual(cottagePalette(3))
  })

  it('gives neighbouring cottages different walls, roofs and doors', () => {
    for (let i = 0; i < 30; i++) {
      const a = cottagePalette(i)
      const b = cottagePalette(i + 1)
      expect(a.wall).not.toBe(b.wall)
      expect(a.roof).not.toBe(b.roof)
      expect(a.door).not.toBe(b.door)
    }
  })

  it('makes the first seven cottages all differ in their walls', () => {
    expect(new Set(Array.from({ length: 7 }, (_, i) => cottagePalette(i).wall)).size).toBe(7)
  })
})

describe('residentFor', () => {
  const pets = [
    { id: 'p1', hatchDay: '2026-11-01' },
    { id: 'p2', hatchDay: '2026-12-10' },
    { id: 'p3', hatchDay: '2026-12-30' },
  ]

  it('takes turns among the pets hatched by the day the cottage was finished', () => {
    expect(residentFor(0, '2026-12-12', pets)?.id).toBe('p1')
    expect(residentFor(1, '2026-12-12', pets)?.id).toBe('p2')
    expect(residentFor(2, '2026-12-12', pets)?.id).toBe('p1')
    expect(residentFor(2, '2027-01-05', pets)?.id).toBe('p3')
  })

  it('falls back to any pet, or nobody without pets', () => {
    expect(residentFor(0, '2026-10-01', pets)?.id).toBe('p1')
    expect(residentFor(0, '2026-12-12', [])).toBeUndefined()
  })
})

describe('the builder', () => {
  it('is busy, drowsy after 2 days without reading and naps after 4', () => {
    expect(builderMood(undefined)).toBe('busy')
    expect(builderMood(0)).toBe('busy')
    expect(builderMood(1)).toBe('busy')
    expect(builderMood(2)).toBe('drowsy')
    expect(builderMood(3)).toBe('drowsy')
    expect(builderMood(4)).toBe('napping')
    expect(builderMood(30)).toBe('napping')
  })

  it('counts days since the last reading day', () => {
    expect(daysSinceReading(['2026-12-01', '2026-12-16'], TODAY)).toBe(4)
    expect(daysSinceReading([], TODAY)).toBeUndefined()
    expect(daysSinceReading(['2026-12-25'], TODAY)).toBeUndefined()
  })
})

describe('cottagePop', () => {
  it('plays nothing the first time on a device, only remembers', () => {
    const v = village(finishes(3), TODAY)
    expect(cottagePop(undefined, v)).toEqual({ movedIn: false, seen: 3 })
  })

  it('pops in the newest piece once', () => {
    const v = village(finishes(3), TODAY)
    expect(cottagePop(2, v)).toEqual({ piece: 2, movedIn: false, seen: 3 })
    expect(cottagePop(3, v)).toEqual({ movedIn: false, seen: 3 })
  })

  it('lets the new resident wave when a cottage was finished since', () => {
    expect(cottagePop(19, village(finishes(20), TODAY))).toEqual({ movedIn: true, seen: 20 })
    expect(cottagePop(18, village(finishes(21), TODAY))).toEqual({ movedIn: true, seen: 21 })
  })

  it('plays nothing when a finish was undone', () => {
    expect(cottagePop(5, village(finishes(4), TODAY))).toEqual({ movedIn: false, seen: 4 })
  })

  it('keeps its seen mark on the device', () => {
    localStorage.clear()
    expect(readCottageSeen()).toBeUndefined()
    writeCottageSeen(7)
    expect(readCottageSeen()).toBe(7)
    localStorage.setItem('cottage.seen', 'nonsense')
    expect(readCottageSeen()).toBeUndefined()
  })
})
