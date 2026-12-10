import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { PIECES_PER_COTTAGE, village } from './cottage'
import { PIECES_PER_TREEHOUSE, forestOf } from './podcasts/treehouse'
import type { Podcast } from './podcasts/store'
import {
  SCENE_COLOURS,
  dayPart,
  helloLine,
  isDecember,
  laneCols,
  laneRows,
  newestTreehousePodcasts,
  parseVillageDay,
  previewTreehouse,
  previewVillage,
  readingLines,
  seasonLines,
  stopName,
  stripLine,
  treehousesLine,
  villageSeason,
  villageTimeline,
  VILLAGE_DAY_KEY,
} from './villagePage'

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A'],
  color: '#cc4466',
  status: 'want',
  addedAt: 0,
  pileFrom: '2026-11-01',
  ...extra,
})
const done = (id: string, day: string, extra: Partial<Book> = {}) =>
  book(id, { status: 'read', started: [day], finished: [day], readingLog: { [day]: 1 }, pages: 200, ...extra })
/** `n` pile books finished one a day from `from` (YYYY-MM-DD, the 1st to the 28th) */
const finishes = (n: number, month = '2026-12', from = 2) =>
  Array.from({ length: n }, (_, i) => done(`f${String(i).padStart(3, '0')}`, `${month}-${String(from + (i % 28)).padStart(2, '0')}`, { addedAt: i }))

describe('the lane: cottages and treehouses by finish date, newest first (T-0173)', () => {
  it('mixes cottages and treehouses by the day they were finished, undated treehouses at the old end', () => {
    // two cottages: finished on the 20th and the 40th book
    const books = finishes(PIECES_PER_COTTAGE * 2)
    const v = village(books, '2026-12-31')
    expect(v.done).toHaveLength(2)
    const c0 = v.done[0].finishedOn!
    const c1 = v.done[1].finishedOn!
    // four treehouses, only the newest two with a kept day: one between the cottages, one after both
    const forest = forestOf({ n: PIECES_PER_TREEHOUSE * 4 + 3, f: ['2026-12-20', '2026-12-30'] })
    const keys = villageTimeline(v, forest).map((s) => s.key)
    const order = [
      ['t3', '2026-12-30'],
      ['c0', c0],
      ['c1', c1],
      ['t2', '2026-12-20'],
    ]
      .sort((a, b) => b[1].localeCompare(a[1]))
      .map((x) => x[0])
    expect(keys).toEqual([...order, 't1', 't0'])
  })

  it('puts a cottage before a treehouse finished the same day, and the later of two of a kind first', () => {
    const books = finishes(PIECES_PER_COTTAGE)
    const v = village(books, '2026-12-31')
    const day = v.done[0].finishedOn!
    const forest = forestOf({ n: PIECES_PER_TREEHOUSE * 2, f: [day, day] })
    expect(villageTimeline(v, forest).map((s) => s.key)).toEqual(['c0', 't1', 't0'])
  })

  it('is empty for an empty village', () => {
    expect(villageTimeline(village([], '2026-12-09'), forestOf(undefined))).toEqual([])
  })

  it('runs in rows of as many stops as fit: two on a phone, more on a wide screen', () => {
    expect(laneRows([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
    expect(laneRows([], 3)).toEqual([])
    expect(laneCols(390)).toBe(2)
    expect(laneCols(700)).toBe(3)
    expect(laneCols(900)).toBe(4)
    expect(laneCols(1400)).toBe(5)
  })

  it('names every stop', () => {
    const v = village(finishes(PIECES_PER_COTTAGE), '2026-12-31')
    const [s] = villageTimeline(v, forestOf({ n: PIECES_PER_TREEHOUSE }))
    expect(stopName(s)).toBe('Cottage 1')
    expect(stopName({ kind: 'treehouse', key: 't0', tree: forestOf({ n: PIECES_PER_TREEHOUSE }).done[0] })).toBe('Treehouse 1')
    expect(stopName({ kind: 'building', key: 'c3', cottage: { ...v.done[0], index: 3, surprise: { kind: 'bakery', round: 0 } } })).toBe('The bakery')
  })
})

describe('the dashboard strip and the treehouse line', () => {
  it('says how far the plot is', () => {
    expect(stripLine({ index: 6, pieces: 12, done: false })).toBe(`Cottage 7: 12 of ${PIECES_PER_COTTAGE} pieces`)
    expect(stripLine({ index: 0, pieces: 0, done: false })).toBe('Cottage 1: a fresh plot')
    // a surprise is a secret until its "Coming soon" sign goes up
    expect(stripLine({ index: 4, pieces: 5, done: false, surprise: { kind: 'windmill', round: 0 } })).toBe(`Cottage 5: 5 of ${PIECES_PER_COTTAGE} pieces`)
    expect(stripLine({ index: 4, pieces: 12, done: false, surprise: { kind: 'windmill', round: 0 } })).toMatch(/^The windmill: 12 of/)
  })

  it('counts the treehouses living in the village', () => {
    expect(treehousesLine(0)).toBe('')
    expect(treehousesLine(1)).toBe('1 finished treehouse lives in your village')
    expect(treehousesLine(4)).toBe('4 finished treehouses live in your village')
  })

  it('names the podcasts of the newest treehouse only, as far as they are remembered', () => {
    const pods = [
      { i: 'pabc1', n: 'Cosy Crime', t: ['e1', 'e2'] },
      { i: 'pabc2', n: 'Book Chat', c: 4 },
      { i: 'pabc3', n: 'Never heard' },
    ] as Podcast[]
    // 20 pieces finished the first treehouse, 2 more on the tree now (the last two marks)
    const t = { n: PIECES_PER_TREEHOUSE + 2, k: ['e1', 'pabc2', 'zzz', 'e2', 'pabc2'] }
    expect(newestTreehousePodcasts(t, pods)).toEqual(['Cosy Crime', 'Book Chat'])
    expect(newestTreehousePodcasts({ n: 5, k: ['e1'] }, pods)).toEqual([])
    expect(newestTreehousePodcasts(t, [])).toEqual([])
    expect(newestTreehousePodcasts(undefined, pods)).toEqual([])
  })
})

describe('the time of day and the season', () => {
  it('has morning, day, evening and night', () => {
    expect([5, 6, 10, 11, 16, 17, 19, 20, 23].map(dayPart)).toEqual(['night', 'morning', 'morning', 'day', 'day', 'evening', 'evening', 'night', 'night'])
  })

  it('has four seasons and a little Christmas in December', () => {
    expect(['2026-04-01', '2026-07-01', '2026-10-01', '2026-12-09', '2027-02-01'].map(villageSeason)).toEqual(['spring', 'summer', 'autumn', 'winter', 'winter'])
    expect(villageSeason('nope')).toBe('winter')
    expect(isDecember('2026-12-09')).toBe(true)
    expect(isDecember('2027-01-09')).toBe(false)
  })
})

describe('hello lines', () => {
  it('match the season and the clock', () => {
    expect(seasonLines('2027-01-15', 8)).toEqual(['Brr, frosty this morning!'])
    expect(seasonLines('2027-05-15', 8)).toEqual(['Good morning! Tea and a chapter?'])
    expect(seasonLines('2027-05-15', 13)).toEqual(['The blossom is out!'])
    expect(seasonLines('2027-07-15', 13)).toEqual(['What a sunny day for reading outside!'])
    expect(seasonLines('2027-10-15', 13)).toEqual(['Crunchy leaves all along the lane today!'])
    expect(seasonLines('2027-10-15', 18)).toEqual(['Good evening, the lamps are on.'])
    expect(seasonLines('2027-10-15', 22)).toEqual(['Shh… the village is asleep. Sweet dreams!'])
    expect(seasonLines('2026-12-09', 13)).toContain('Only 16 sleeps until Christmas!')
    expect(seasonLines('2026-12-24', 13)).toContain('Only 1 sleep until Christmas!')
    expect(seasonLines('2026-12-25', 13)[0]).toMatch(/^Merry Christmas!/)
    expect(seasonLines('2026-12-30', 13)[0]).toMatch(/^Happy almost New Year!/)
  })

  it('talk about her reading: pages today or yesterday, the pile, and the book that built the house', () => {
    const today = '2026-12-09'
    const books = [done('a', '2026-12-02'), book('b', { status: 'reading', pages: 300, readingLog: { [today]: 0.1 } }), book('c'), book('d')]
    const lines = readingLines({ today, books, builtBy: 'Paper Stars' })
    expect(lines).toContain("You've read 30 pages today. Lovely!")
    expect(lines).toContain('1 book from your pile finished this month!')
    expect(lines).toContain('2 books are waiting on your pile. I counted!')
    expect(lines).toContain('My house was built from Paper Stars. I think of it every day.')
    const yesterday = readingLines({ today, books: [book('b', { status: 'reading', pages: 100, readingLog: { '2026-12-08': 0.5 } })] })
    expect(yesterday[0]).toBe('50 pages yesterday! I saw your lamp on.')
    expect(readingLines({ today, books: [], treehouse: true })).toEqual([`My treehouse was built from ${PIECES_PER_TREEHOUSE} podcast episodes!`])
  })

  it('are the same all day for a building, and always say something', () => {
    const input = { today: '2026-12-09', hour: 10, books: [], key: 'c3' }
    expect(helloLine(input)).toBe(helloLine({ ...input }))
    for (const key of ['c0', 'c1', 't0', 't9']) expect(helloLine({ ...input, key }).length).toBeGreaterThan(5)
    // over a few buildings, both kinds of line come up
    const many = Array.from({ length: 30 }, (_, i) => helloLine({ ...input, key: `c${i}`, builtBy: 'Paper Stars' }))
    expect(many.some((l) => l.includes('Paper Stars'))).toBe(true)
    expect(many.some((l) => l.includes('Christmas') || l.includes('frosty'))).toBe(true)
  })
})

describe('the scene stays readable', () => {
  it('has a colour set for every time of day', () => {
    expect(Object.keys(SCENE_COLOURS).sort()).toEqual(['day', 'evening', 'morning', 'night'])
  })
})

describe('dev previews', () => {
  it('keeps ?villageDay= in this browser from the dev page script, and ?villageDay=off clears it', async () => {
    const { previewClockScript } = await import('./devPreview')
    localStorage.clear()
    history.replaceState(null, '', '/?villageDay=2026-01-15T20:00')
    new Function(previewClockScript())()
    expect(localStorage.getItem(VILLAGE_DAY_KEY)).toBe('2026-01-15T20:00')
    history.replaceState(null, '', '/?villageDay=off')
    new Function(previewClockScript())()
    expect(localStorage.getItem(VILLAGE_DAY_KEY)).toBeNull()
    history.replaceState(null, '', '/')
  })

  it('reads ?villageDay= as a day and an hour', () => {
    expect(parseVillageDay('2026-01-15T20:00')).toEqual({ day: '2026-01-15', hour: 20 })
    expect(parseVillageDay('2026-07-01')).toEqual({ day: '2026-07-01', hour: 12 })
    expect(parseVillageDay('2026-02-30T10:00')).toBeUndefined()
    expect(parseVillageDay('2026-01-15T25:00')).toBeUndefined()
    expect(parseVillageDay('soon')).toBeUndefined()
    expect(parseVillageDay(null)).toBeUndefined()
  })

  it('lends six finished buildings over the last hundred days, mixing with the lent treehouses', () => {
    expect(previewVillage([], '2026-12-09')).toBeUndefined()
    const v = previewVillage([book('a'), book('b')], '2026-12-09')!
    expect(v.done).toHaveLength(6)
    expect(v.current.pieces).toBe(7)
    expect(v.done[0].finishedOn! >= '2026-08-31').toBe(true)
    const kinds = villageTimeline(v, forestOf(previewTreehouse('2026-12-09')))
      .slice(0, 8)
      .map((s) => s.kind)
    expect(new Set(kinds)).toEqual(new Set(['building', 'treehouse']))
  })

  it('lends nine finished treehouses, three of them at the old end, and a tree half built', () => {
    const f = forestOf(previewTreehouse('2026-12-09'))
    expect(f.done).toHaveLength(9)
    expect(f.done.filter((t) => !t.day)).toHaveLength(3)
    expect(f.pieces).toBe(12)
    expect(f.done.at(-1)!.day).toBe('2026-12-08')
  })
})
