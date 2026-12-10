import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { deriveCreatures } from '../creatures/creature'
import { eggTier } from '../creatures/eggs'
import { eggReason } from '../creatures/words'
import { pathStones } from '../garden/path'
import { TREE_COOKIES, treeForBook, waitingTrees } from './choiceTree'
import { demoShelf } from '../devDemo'

/** The bonuses where they land: cookies and the egg in the creatures, steps on the garden path (T-0190). */

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A'],
  color: '#ff0000',
  status: 'read',
  addedAt: 0,
  ...extra,
})
/** `n` books finished one a day from 1 December 2026 */
const finishes = (n: number) =>
  Array.from({ length: n }, (_, i) => book(`f${i}`, { readCount: 1, finished: [`2026-12-${String(1 + i).padStart(2, '0')}`], addedAt: i }))

const NOW = new Date('2026-12-10T12:00:00')

describe('the Choice tree in the creatures (T-0190)', () => {
  it('adds its cookies to the balance, worked out from the picks, never from a stored total', () => {
    const books = finishes(5)
    const plain = deriveCreatures(books, [], NOW)
    const one = deriveCreatures(books, [], NOW, { tree: { '2026': 'c' } })
    expect(one.balance - plain.balance).toBe(TREE_COOKIES[0])
    const three = deriveCreatures(books, [], NOW, { tree: { '2026': 'pcc' } })
    expect(three.balance - plain.balance).toBe(TREE_COOKIES[0] + TREE_COOKIES[1])
    // nothing earned is changed: the bonus sits beside it
    expect(three.earned).toBe(plain.earned)
  })

  it('step 4 gives the year an egg, rare one time in two, with its own reason line', () => {
    const books = finishes(9)
    const c = deriveCreatures(books, [], NOW, { tree: { '2026': 'pcpcvcgc' } })
    const egg = c.eggs.find((e) => e.kind === 'tree')
    expect(egg).toMatchObject({ id: 'm:tree-2026', day: '2026-12-08' })
    expect(['rare', 'uncommon']).toContain(egg!.tier)
    expect(eggTier('m:tree-2026')).toBe(egg!.tier)
    expect(eggReason(egg!)).toBe('From your 2026 Choice tree')
    expect(deriveCreatures(books, [], NOW, { tree: { '2026': 'ccc' } }).eggs.some((e) => e.kind === 'tree')).toBe(false)
  })
})

describe('the Choice tree on the demo shelf (T-0190)', () => {
  it('has choices waiting, and today’s finish offers its bonus on the finish card', () => {
    const today = '2026-12-10'
    const books = demoShelf(today)
    const t = waitingTrees(undefined, books, today).find((x) => x.year === 2026)!
    expect(t.waiting).toBeGreaterThan(1)
    expect(t.offer).toEqual(['p', 'c'])
    const finishedToday = books.find((b) => b.finished?.includes(today) && !b.sleepRead)!
    expect(treeForBook(undefined, books, finishedToday.id, today)?.year).toBe(2026)
  })
})

describe('the Choice tree on the garden path (T-0190)', () => {
  it('puts each path step by the stone of the finish it was picked for', () => {
    const books = finishes(3)
    const marks = new Map([['2026-12-02', [1]]])
    const stones = pathStones(books, '2026-12-10', undefined, undefined, undefined, marks)
    const s = stones.find((x) => x.day === '2026-12-02')!
    expect(s.marks.find((m) => m.kind === 'tree')).toEqual({ kind: 'tree', steps: [1] })
    expect(stones.filter((x) => x.marks.some((m) => m.kind === 'tree'))).toHaveLength(1)
  })
})
