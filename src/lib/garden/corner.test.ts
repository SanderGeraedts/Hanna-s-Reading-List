import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { addDays } from '../creatures/days'
import { deriveGarden } from './garden'
import {
  LEAF_CAP,
  POND_FIRST,
  POND_MAX,
  SAPLING_HEIGHT,
  TREE_MAX_HEIGHT,
  benchThings,
  cornerSentence,
  pondGuests,
  readingTree,
  seriesPond,
  treeGrowth,
} from './corner'
import { SEASONS } from './seasons'

/** The reading corner (Garden part 1): the reading tree, the series pond and the reading bench. */

const TODAY = '2026-07-15'
let next = 0
const book = (over: Partial<Book> = {}): Book => ({
  id: `b${next++}`,
  title: `Book ${next}`,
  authors: [],
  color: '#333',
  status: 'read',
  addedAt: next,
  ...over,
})
const done = (day: string, over: Partial<Book> = {}) => book({ finished: [day], ...over })
function series(name: string, n: number, last: string, over: Partial<Book> = {}): Book[] {
  return Array.from({ length: n }, (_, i) =>
    book({ title: `${name} ${i + 1}`, series: name, seriesIndex: i + 1, finished: [i === n - 1 ? last : addDays(last, -(n - i))], ...over }),
  )
}

describe('the reading tree', () => {
  it('is a sapling with no book finished yet', () => {
    const t = readingTree([], 2026, 'winter', '2026-01-01')
    expect(t.books).toBe(0)
    expect(t.height).toBe(SAPLING_HEIGHT)
    expect(t.leaves).toEqual([])
  })

  it('grows taller with every book finished that year, and never past its full height', () => {
    let last = -1
    for (let n = 0; n <= 200; n += 1) expect(treeGrowth(n)).toBeGreaterThan(last), (last = treeGrowth(n))
    expect(SAPLING_HEIGHT + (TREE_MAX_HEIGHT - SAPLING_HEIGHT) * treeGrowth(500)).toBeLessThanOrEqual(TREE_MAX_HEIGHT)
    const one = readingTree([done('2026-02-01')], 2026, 'summer', TODAY)
    const two = readingTree([done('2026-02-01'), done('2026-03-01')], 2026, 'summer', TODAY)
    expect(two.height).toBeGreaterThan(one.height)
  })

  it('counts only that year’s books, never a sleep read, and a book once', () => {
    const books = [
      done('2026-02-01', { color: '#aa0000' }),
      done('2026-03-01', { color: '#00aa00', sleepRead: true }),
      done('2025-12-30'),
      book({ finished: ['2026-04-01', '2026-06-01'], readCount: 2, color: '#0000aa' }),
      // after today: not yet
      done('2026-09-01'),
    ]
    const t = readingTree(books, 2026, 'summer', TODAY)
    expect(t.books).toBe(2)
    // one leaf per book, in the book's colour, in finishing order
    expect(t.leaves).toEqual(['#aa0000', '#0000aa'])
    expect(readingTree(books, 2025, 'summer', TODAY).books).toBe(1)
  })

  it('follows the season: blossom, green, golden, bare with snow', () => {
    expect(SEASONS.map((s) => readingTree([], 2026, s, TODAY).look)).toEqual(['blossom', 'green', 'golden', 'bare'])
    expect(readingTree([], 2026, 'winter', TODAY).snow).toBe(true)
    expect(readingTree([], 2026, 'summer', TODAY).snow).toBe(false)
  })

  it('has its lights at Christmas, in this year’s tree only', () => {
    expect(readingTree([], 2026, 'winter', '2026-12-20').lights).toBe(true)
    expect(readingTree([], 2026, 'winter', '2026-11-10').lights).toBe(false)
    expect(readingTree([], 2025, 'winter', '2026-12-20').lights).toBe(false)
  })

  it('draws at most LEAF_CAP leaves', () => {
    const books = Array.from({ length: LEAF_CAP + 30 }, (_, i) => done(addDays('2026-01-01', i % 180)))
    expect(readingTree(books, 2026, 'summer', TODAY).leaves).toHaveLength(LEAF_CAP)
  })

  it('every year garden keeps its own tree, as big as that year grew it', () => {
    const books = [done('2025-03-01'), done('2025-04-01'), done('2025-05-01'), done('2026-03-01')]
    const g = deriveGarden(books, [], { today: TODAY })
    const by = new Map(g.years.map((y) => [y.year, y.corner!.tree.books]))
    expect(by.get(2025)).toBe(3)
    expect(by.get(2026)).toBe(1)
  })

  it('has no corner in the "Earlier" garden', () => {
    const g = deriveGarden([book({ readCount: 1 })], [], { today: TODAY })
    expect(g.years[0].label).toBe('Earlier')
    expect(g.years[0].corner).toBeUndefined()
  })
})

describe('the series pond', () => {
  it('is not there before the year’s first finished series', () => {
    expect(seriesPond([done('2026-02-01')], 2026, 'summer', TODAY)).toBeNull()
    // a series finished last year does not dig this year's pond
    expect(seriesPond(series('Old', 2, '2025-05-01'), 2026, 'summer', TODAY)).toBeNull()
  })

  it('appears with the first series and grows with each one, up to its largest', () => {
    const one = seriesPond(series('A', 2, '2026-03-01'), 2026, 'summer', TODAY)!
    expect(one.series).toBe(1)
    expect(one.radius).toBe(POND_FIRST)
    const two = seriesPond([...series('A', 2, '2026-03-01'), ...series('B', 2, '2026-04-01')], 2026, 'summer', TODAY)!
    expect(two.radius).toBeGreaterThan(one.radius)
    const many = seriesPond(
      Array.from({ length: 12 }, (_, i) => series(`S${i}`, 2, addDays('2026-02-01', i * 10))).flat(),
      2026,
      'summer',
      TODAY,
    )!
    expect(many.radius).toBe(POND_MAX)
  })

  it('freezes in winter, with no guests', () => {
    const p = seriesPond([...series('A', 2, '2026-03-01'), ...series('B', 2, '2026-04-01')], 2026, 'winter', '2026-12-20')!
    expect(p.frozen).toBe(true)
    expect(p.guests).toEqual({ lilies: 0, frogs: 0, ducks: 0 })
  })

  it('has water lilies outside winter, and frogs and ducks on some days (the same day, the same guests)', () => {
    expect(pondGuests(3, 'summer', '2026-07-01').lilies).toBe(3)
    expect(pondGuests(9, 'summer', '2026-07-01').lilies).toBe(5)
    expect(pondGuests(3, 'summer', '2026-07-01')).toEqual(pondGuests(3, 'summer', '2026-07-01'))
    const days = Array.from({ length: 60 }, (_, i) => addDays('2026-06-01', i))
    const frogs = days.filter((d) => pondGuests(3, 'summer', d).frogs > 0).length
    const ducks = days.filter((d) => pondGuests(3, 'summer', d).ducks > 0).length
    expect(frogs).toBeGreaterThan(20)
    expect(frogs).toBeLessThan(60)
    expect(ducks).toBeGreaterThan(10)
    expect(ducks).toBeLessThan(60)
    // no ducks with only one series, no frogs in autumn
    expect(days.every((d) => pondGuests(1, 'summer', d).ducks === 0)).toBe(true)
    expect(days.every((d) => pondGuests(3, 'autumn', d).frogs === 0)).toBe(true)
  })
})

describe('the reading bench', () => {
  const reading = (over: Partial<Book> = {}) => book({ status: 'reading', title: 'Now', color: '#7a3b2e', ...over })

  it('has her things on a reading day: the open book she is reading, her mug and a blanket', () => {
    const b = benchThings([reading({ readingLog: { [TODAY]: 0.1 } })], 2026, TODAY)
    expect(b).toEqual({ book: { title: 'Now', color: '#7a3b2e' }, mug: true, blanket: true })
  })

  it('is empty on a quiet day, and in an earlier year’s garden', () => {
    expect(benchThings([reading({ readingLog: { '2026-07-14': 0.1 } })], 2026, TODAY)).toBeNull()
    expect(benchThings([reading({ readingLog: { [TODAY]: 0.1 } })], 2025, TODAY)).toBeNull()
  })

  it('counts a book finished today, and never a wish', () => {
    expect(benchThings([done(TODAY, { title: 'Done' })], 2026, TODAY)?.book?.title).toBe('Done')
    expect(benchThings([reading({ wish: true, readingLog: { [TODAY]: 0.1 } })], 2026, TODAY)).toBeNull()
  })

  it('lies the book read today open, and a sleep read only when there is no other', () => {
    const a = reading({ title: 'Earlier read', readingLog: { '2026-07-10': 0.2 } })
    const b = reading({ title: 'Read today', readingLog: { [TODAY]: 0.1 } })
    const z = reading({ title: 'Sleep', sleepRead: true, readingLog: { [TODAY]: 0.1 } })
    expect(benchThings([a, z, b], 2026, TODAY)?.book?.title).toBe('Read today')
    expect(benchThings([z], 2026, TODAY)?.book?.title).toBe('Sleep')
  })
})

describe('the corner in words', () => {
  it('says what the corner shows, never her dog’s name', () => {
    const g = deriveGarden([...series('A', 2, '2026-03-01'), book({ status: 'reading', title: 'Now', readingLog: { [TODAY]: 0.2 } })], [], { today: TODAY })
    const line = cornerSentence(g.years[0].corner, true)
    expect(line).toContain('reading tree is grown from 2 books')
    expect(line).toContain('pond from 1 finished series')
    expect(line).toContain('Now, open')
    expect(line).toContain('Your dog lies by the bench.')
    expect(cornerSentence(null)).toBe('')
  })
})
