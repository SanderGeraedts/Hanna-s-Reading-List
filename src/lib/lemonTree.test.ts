import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { LEMON_STEPS, lemonTree, lemonsFor } = await import('./lemonTree')
const { KEPT_ON_PILE } = await import('./someday')

const at = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12).getTime()
let n = 0
/** a book on the shelf since long ago, finished on `day`: one read from the pile that month */
const readOn = (day: string): Book => ({
  id: `r${n++}`,
  title: 'Read',
  authors: ['Someone'],
  color: '#888888',
  status: 'read',
  addedAt: at('2025-01-01'),
  // on the pile (not resting on Someday, D-0133): only pile finishes shrink it
  pileFrom: KEPT_ON_PILE,
  finished: [day],
})
/** a book added on `day`, not read: one onto the pile that month */
const addedOn = (day: string): Book => ({ id: `a${n++}`, title: 'New', authors: ['Someone'], color: '#888888', status: 'want', addedAt: at(day) })

/** a shelf on which each listed month (yyyy-mm) shrank by one */
const shrinking = (months: string[]) => months.map((m) => readOn(`${m}-10`))
const monthsFrom = (year: number, month: number, count: number) =>
  Array.from({ length: count }, (_, i) => {
    const t = year * 12 + month - 1 + i
    return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`
  })

describe('the lemon tree (D-0131)', () => {
  it('starts as a sprout, with a next step to look forward to', () => {
    const t = lemonTree([], '2026-12-02')
    expect(t).toMatchObject({ months: 0, stage: 'sprout', lemons: 0, next: { name: 'a seedling', at: 1 } })
    expect(t.label).toBe('Your lemon tree: 0 months your pile shrank. Next: a seedling at 1.')
  })

  it('counts only finished months: the month she is in shows as "so far" and grows nothing yet', () => {
    const t = lemonTree(shrinking(['2026-12']), '2026-12-20')
    expect(t.months).toBe(0)
    expect(t.shrinkingNow).toBe(true)
    expect(t.label).toContain('This month your pile is shrinking so far.')
    // on the first of January the month is finished and counts
    const jan = lemonTree(shrinking(['2026-12']), '2027-01-01')
    expect(jan).toMatchObject({ months: 1, stage: 'seedling', shrinkingNow: false })
    expect(jan.label).toBe('Your lemon tree: 1 month your pile shrank. Next: a little bush at 3.')
  })

  it('counts a month only when she read more from the pile than she added (net below 0)', () => {
    const even = [readOn('2026-12-05'), addedOn('2026-12-06')]
    expect(lemonTree(even, '2027-01-05').months).toBe(0)
    const grew = [readOn('2026-12-05'), addedOn('2026-12-06'), addedOn('2026-12-07')]
    expect(lemonTree(grew, '2027-01-05').months).toBe(0)
    const shrank = [readOn('2026-12-05'), readOn('2026-12-06'), addedOn('2026-12-07')]
    expect(lemonTree(shrank, '2027-01-05').months).toBe(1)
  })

  it('never counts a month before December 2026', () => {
    expect(lemonTree(shrinking(['2026-10', '2026-11']), '2027-01-05').months).toBe(0)
  })

  it('a month that grew never takes anything away', () => {
    const shelf = [...shrinking(['2026-12', '2027-01', '2027-02']), addedOn('2027-03-01'), addedOn('2027-03-02')]
    expect(lemonTree(shelf, '2027-03-31').months).toBe(3)
    expect(lemonTree(shelf, '2027-04-01').months).toBe(3)
    expect(lemonTree(shelf, '2027-04-01').stage).toBe('little-bush')
  })

  it('grows through every step, to lemons after 24 shrinking months', () => {
    const steps: Array<[number, string]> = [
      [0, 'sprout'],
      [1, 'seedling'],
      [2, 'seedling'],
      [3, 'little-bush'],
      [6, 'bush'],
      [10, 'young-tree'],
      [16, 'blossom'],
      [23, 'blossom'],
      [24, 'lemons'],
    ]
    for (const [k, stage] of steps) {
      const months = monthsFrom(2026, 12, k)
      // the day after the last of those months
      const today = k ? monthsFrom(2026, 12, k + 1).at(-1)! + '-01' : '2026-12-01'
      expect(lemonTree(shrinking(months), today).stage, `${k} months`).toBe(stage)
    }
    expect(LEMON_STEPS.map((s) => s.from)).toEqual([0, 1, 3, 6, 10, 16, 24])
  })

  it('with the full tree, another lemon keeps coming, up to a full tree of them', () => {
    expect(lemonsFor(23)).toBe(0)
    expect(lemonsFor(24)).toBe(3)
    expect(lemonsFor(27)).toBe(4)
    expect(lemonsFor(500)).toBe(12)
    const t = lemonTree(shrinking(monthsFrom(2026, 12, 25)), '2029-01-01')
    expect(t).toMatchObject({ months: 25, stage: 'lemons', lemons: 3, next: { name: 'another lemon', at: 27 } })
  })
})
