import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import {
  TREE_COOKIES,
  TREE_SHOP_PIECES,
  TREE_VEG_HARVEST,
  TREE_VEG_PAGES,
  offerAt,
  pathGifts,
  pickBranch,
  treeCookies,
  treeEggGifts,
  treeFinishes,
  treeGifts,
  treeYears,
  vegBonus,
  villageGifts,
  villageKeepsakes,
  waitingTrees,
  yearTree,
} from './choiceTree'
import type { Tree } from './store'

const TODAY = '2026-12-10'

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A'],
  color: '#ff0000',
  status: 'want',
  addedAt: 0,
  ...extra,
})
const read = (id: string, days: string[], extra: Partial<Book> = {}) => book(id, { status: 'read', readCount: days.length, finished: days, ...extra })
/** `n` books finished one a day in `month`, from the 1st */
const finishes = (n: number, month = '2026-11', prefix = 'f') =>
  Array.from({ length: n }, (_, i) => read(`${prefix}${String(i).padStart(3, '0')}`, [`${month}-${String(1 + (i % 28)).padStart(2, '0')}`], { addedAt: i }))

/** Picks every waiting choice, always the first of the two offered. */
function pickAll(tree: Tree | undefined, books: Book[], year: number, today = TODAY): Tree | undefined {
  let t = tree
  for (let i = 0; i < 30; i++) {
    const y = yearTree(t, books, year, today)
    if (!y.waiting) break
    t = pickBranch(t, books, year, y.offer[0], today)
  }
  return t
}

describe('the finishes that earn a choice (T-0190)', () => {
  it('counts every finish of her shelf in its own year, never a sleep read or a wish, oldest first', () => {
    const books = [
      read('a', ['2026-03-02']),
      read('b', ['2026-01-05', '2026-06-01'], { addedAt: 5 }),
      read('sleep', ['2026-02-02'], { sleepRead: true }),
      read('wish', ['2026-02-03'], { wish: true }),
      read('old', ['2025-12-31']),
      read('future', ['2026-12-11']),
    ]
    const by = treeFinishes(books, TODAY)
    expect(by.get(2026)!.map((f) => `${f.book.id} ${f.day}`)).toEqual(['b 2026-01-05', 'a 2026-03-02', 'b 2026-06-01'])
    expect(by.get(2025)!.map((f) => f.book.id)).toEqual(['old'])
  })
})

describe('the offer (T-0190)', () => {
  it('offers two branches, rotating with every pick', () => {
    expect(offerAt('')).toEqual(['p', 'c'])
    expect(offerAt('p')).toEqual(['c', 'v'])
    expect(offerAt('pc')).toEqual(['v', 'g'])
    expect(offerAt('pcv')).toEqual(['g', 'p'])
    expect(offerAt('pcvg')).toEqual(['p', 'c'])
  })

  it('never offers a finished branch; one branch left is offered alone; a full tree offers nothing', () => {
    expect(offerAt('ppppp')).not.toContain('p')
    expect(offerAt('pppppccccc')).toEqual(['v', 'g'])
    expect(offerAt('pppppcccccv')).toEqual(['g', 'v'])
    for (const picks of ['ppppp', 'pppppc', 'pppppcc', 'pppppccccc', 'pppppcccccv'])
      for (const l of offerAt(picks)) expect([...picks].filter((c) => c === l).length).toBeLessThan(5)
    expect(offerAt('pppppcccccvvvvv')).toEqual(['g'])
    expect(offerAt('pppppcccccvvvvvggggg')).toEqual([])
  })

  it('a pick needs a waiting choice and one of the two offered branches', () => {
    const books = finishes(2)
    let t = pickBranch(undefined, books, 2026, 'v', TODAY)
    expect(t).toBeUndefined()
    t = pickBranch(t, books, 2026, 'c', TODAY)
    expect(t).toEqual({ '2026': 'c' })
    t = pickBranch(t, books, 2026, 'v', TODAY)
    expect(t).toEqual({ '2026': 'cv' })
    // no third finish: nothing waits, a tap does nothing
    expect(pickBranch(t, books, 2026, 'v', TODAY)).toBe(t)
  })
})

describe('a year tree: waiting choices, crowns, bloom, a new tree each year (T-0190)', () => {
  it('keeps unpicked choices waiting, one per finish, pointing at the next finish', () => {
    const books = finishes(3)
    const y = yearTree({ '2026': 'p' }, books, 2026, TODAY)
    expect(y.waiting).toBe(2)
    expect(y.offer).toEqual(['c', 'v'])
    expect(y.next?.book.id).toBe('f001')
    expect(y.picks[0]).toMatchObject({ index: 0, branch: 'p', step: 1 })
    expect(y.picks[0].finish?.book.id).toBe('f000')
    expect(waitingTrees({ '2026': 'p' }, books, TODAY).map((t) => t.year)).toEqual([2026])
  })

  it('gives a crown for a fifth step and blooms with all four, asking nothing more that year', () => {
    const books = finishes(26)
    const t = pickAll(undefined, books, 2026)
    const y = yearTree(t, books, 2026, TODAY)
    expect(y.picks).toHaveLength(20)
    expect(y.crowns).toEqual(['p', 'c', 'v', 'g'])
    expect(y.bloomed).toBe(true)
    expect(y.waiting).toBe(0)
    expect(y.offer).toEqual([])
    const half = yearTree({ '2026': 'ppppp' }, books, 2026, TODAY)
    expect(half.crowns).toEqual(['p'])
    expect(half.bloomed).toBe(false)
  })

  it('starts a new tree on 1 January; last year can still be picked, older years not', () => {
    const books = [...finishes(2, '2025-12'), ...finishes(1, '2027-01', 'n')]
    const jan = '2027-01-02'
    expect(yearTree(undefined, books, 2027, jan).waiting).toBe(1)
    expect(yearTree(undefined, books, 2026, jan).waiting).toBe(0)
    // last year's finishes from New Year's Eve still wait in last year's tree
    expect(yearTree(undefined, books, 2025, '2026-01-02').waiting).toBe(2)
    expect(yearTree(undefined, books, 2025, jan).waiting).toBe(0)
    // after January, last year's choices no longer wait
    expect(yearTree(undefined, books, 2025, '2026-02-01').waiting).toBe(0)
    const t = pickBranch(undefined, books, 2027, 'p', jan)
    expect(t).toEqual({ '2027': 'p' })
    expect(yearTree(t, books, 2027, jan).steps.p).toBe(1)
    // this year and the years with picks; last year only while its choices wait (in January)
    expect(treeYears(t, books, jan)).toEqual([2027])
    expect(treeYears({ ...t, '2025': 'p' }, books, jan)).toEqual([2027, 2025])
    expect(treeYears(undefined, books, '2026-01-02')).toEqual([2026, 2025])
  })
})

describe('the bonuses, worked out from the picks (T-0190)', () => {
  const books = finishes(26)

  it('the garden path: each step by the stone of the finish it was picked for', () => {
    const gifts = treeGifts({ '2026': 'pcvgp' }, books, TODAY)
    const marks = pathGifts(gifts)
    expect(marks.get('2026-11-01')).toEqual([1])
    expect(marks.get('2026-11-05')).toEqual([2])
    expect(marks.size).toBe(2)
  })

  it('cookies grow with each step; step 4 is an egg of that year', () => {
    const gifts = treeGifts({ '2026': 'c' }, books, TODAY)
    expect(treeCookies(gifts, TODAY)).toBe(TREE_COOKIES[0])
    const all = treeGifts({ '2026': 'ccccc' }, books, TODAY)
    expect(treeCookies(all, TODAY)).toBe(15 + 25 + 40 + 100)
    expect(TREE_COOKIES[0] < TREE_COOKIES[1] && TREE_COOKIES[1] < TREE_COOKIES[2] && TREE_COOKIES[2] < TREE_COOKIES[4]).toBe(true)
    expect(treeEggGifts(all)).toEqual([{ id: 'm:tree-2026', day: '2026-11-04' }])
    expect(treeEggGifts(gifts)).toEqual([])
  })

  it('the village: growing shop pieces on the pick days, and keepsakes from step 2', () => {
    const gifts = treeGifts({ '2026': 'vvv' }, books, TODAY)
    expect(villageGifts(gifts).map((g) => g.pieces)).toEqual([TREE_SHOP_PIECES[0], TREE_SHOP_PIECES[1], TREE_SHOP_PIECES[2]])
    expect(villageGifts(gifts)[0]).toMatchObject({ day: '2026-11-01', pieces: 1 })
    expect(villageKeepsakes(gifts, 2026).map((s) => s.name)).toEqual(['Festival bunting', 'A villager visit'])
  })

  it('the veg patch: growth, rare seeds, a seed kind, a harvest and a bed, from every year together', () => {
    expect(vegBonus(treeGifts({ '2026': 'g' }, books, TODAY))).toEqual({ pages: TREE_VEG_PAGES, rare: 0, kinds: 0, harvest: 0, beds: 0 })
    expect(vegBonus(treeGifts({ '2026': 'ggggg', '2025': 'gg' }, [...books, ...finishes(2, '2025-05', 'o')], TODAY))).toEqual({
      pages: 2 * TREE_VEG_PAGES,
      rare: 0.2,
      kinds: 1,
      harvest: TREE_VEG_HARVEST,
      beds: 1,
    })
  })

  it('a folded old year keeps every step it gave', () => {
    const old = [...finishes(20, '2023-04', 'o')]
    const gifts = treeGifts({ '2023': '5555' }, old, TODAY)
    expect(gifts).toHaveLength(20)
    expect(treeCookies(gifts, TODAY)).toBe(180)
    expect(vegBonus(gifts).beds).toBe(1)
  })

  it('a pick whose book has gone still counts, on the last day of its year', () => {
    const gifts = treeGifts({ '2025': 'c' }, [], TODAY)
    expect(gifts[0]).toMatchObject({ day: '2025-12-31', step: 1 })
    expect(treeCookies(gifts, TODAY)).toBe(15)
    expect(pathGifts(treeGifts({ '2025': 'p' }, [], TODAY)).size).toBe(0)
  })
})
