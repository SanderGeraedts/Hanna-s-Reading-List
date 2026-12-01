import { describe, expect, it } from 'vitest'
import type { DartsPages } from './pages'
import { addDaysIso } from './ical'
import { HER } from './tournaments'
import { PC_WIN, playersChampionship, seasonName, seasonSpan } from './playersChampionship'

/** The Players Championship (Hanna, 29 November): a table over the darts season, fresh after the Worlds. */

const pagesEvery = (from: string, n: number, pages: number): DartsPages => {
  const out: DartsPages = {}
  for (let i = 0; i < n; i++) out[addDaysIso(from, i)] = { pages, books: { b: pages } }
  return out
}

const worlds26 = { code: 'w', start: '2026-12-11', end: '2027-01-03' }
const worlds27 = { code: 'w', start: '2027-12-10', end: '2028-01-02' }

describe('the season', () => {
  it('runs from her kick-off to the end of the next Worlds, then starts the day after', () => {
    expect(seasonSpan([worlds26, worlds27], '2026-11-30', '2026-11-01')).toEqual({ start: '2026-11-01', end: '2027-01-03' })
    expect(seasonSpan([worlds26, worlds27], '2027-01-03', '2026-11-01')).toEqual({ start: '2026-11-01', end: '2027-01-03' })
    expect(seasonSpan([worlds26, worlds27], '2027-01-04', '2026-11-01')).toEqual({ start: '2027-01-04', end: '2028-01-02' })
    expect(seasonSpan([worlds26], '2027-06-01', '2026-11-01')).toEqual({ start: '2027-01-04', end: null })
  })

  it('is named by its years', () => {
    expect(seasonName({ start: '2027-01-04', end: '2028-01-02' }, '2027-05-01')).toBe('2027/28')
    expect(seasonName({ start: '2027-01-04', end: null }, '2027-05-01')).toBe('2027')
  })
})

describe('the table', () => {
  // darts on Tuesdays and Thursdays through the autumn
  const days = new Set(Array.from({ length: 30 }, (_, i) => addDaysIso('2027-09-07', i * 7 + (i % 2) * 2)).concat(['2027-12-14', '2027-12-16']))
  const pace = pagesEvery('2027-06-01', 220, 20)
  const span = { start: '2027-01-04', end: '2028-01-02' }

  it('has every regular and her, 2 points a win; nights inside another tournament are not its nights', () => {
    const lots = { ...pace, ...pagesEvery('2027-09-01', 120, 400) }
    const pc = playersChampionship(days, [worlds27], lots, pace, span, '2027-12-20')
    expect(pc.table).toHaveLength(64)
    expect(pc.nights).not.toContain('2027-12-14')
    expect(pc.nights.every((n) => n < '2027-12-10')).toBe(true)
    expect(pc.me.played).toBe(pc.nights.length)
    expect(pc.me.won).toBe(pc.nights.length)
    expect(pc.me.points).toBe(PC_WIN * pc.nights.length)
    expect(pc.table[0].points).toBe(pc.me.points)
    // every decided night gives 32 wins
    expect(pc.table.reduce((n, r) => n + r.points, 0)).toBe(PC_WIN * 32 * pc.nights.length)
  })

  it('tonight is still open: her game shows, nothing is counted yet', () => {
    const night = [...days].sort()[0]
    const pc = playersChampionship(days, [], pace, pace, span, night)
    expect(pc.nights).toEqual([night])
    expect(pc.her[0].won).toBeUndefined()
    expect(pc.me.played).toBe(0)
  })

  it('a level rival stands above her, and the table is the same on every device', () => {
    const pc = playersChampionship(days, [], {}, pace, span, '2027-09-01')
    expect(pc.me.place).toBe(64)
    expect(playersChampionship(days, [], pace, pace, span, '2027-12-01')).toEqual(playersChampionship(days, [], pace, pace, span, '2027-12-01'))
    expect(pc.table.find((r) => r.player === HER)).toBe(pc.me)
  })

  it('starts fresh in a new season', () => {
    const lots = { ...pace, ...pagesEvery('2027-09-01', 150, 400) }
    const next = playersChampionship(days, [worlds27], lots, pace, { start: '2028-01-03', end: null }, '2028-01-10')
    expect(next.nights).toEqual(['2028-01-06'])
    expect(next.me.played).toBe(1)
    expect(next.me.points).toBe(PC_WIN)
  })
})
