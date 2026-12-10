import { describe, expect, it } from 'vitest'
import { festivalDay, festivalKeepsakes, festivalLine, festivalOn, festivalReadDays, festivalStripLine, festivalsOf, stagesUp, stallsOf, tierOf } from './festivals'

const set = (...d: string[]) => new Set(d)

describe('village festivals (T-0175)', () => {
  it('holds four festivals a year: the 2nd week of April, July and October, and 27 December – 2 January', () => {
    const f = festivalsOf(2027)
    expect(f.map((x) => [x.info.id, x.start, x.end])).toEqual([
      ['spring', '2027-04-12', '2027-04-18'],
      ['summer', '2027-07-12', '2027-07-18'],
      ['harvest', '2027-10-11', '2027-10-17'],
      ['winter', '2027-12-27', '2028-01-02'],
    ])
  })

  it('finds the winter market across New Year, from the first one on', () => {
    expect(festivalOn('2026-12-27')?.label).toBe('Winter market 2026')
    expect(festivalOn('2027-01-02')?.label).toBe('Winter market 2026')
    expect(festivalOn('2027-01-03')).toBeUndefined()
    expect(festivalOn('2026-12-20')).toBeUndefined()
    // before the first festival: nothing
    expect(festivalOn('2026-10-13')).toBeUndefined()
    expect(festivalOn('2027-04-14')?.info.id).toBe('spring')
  })

  it('counts her reading days in the week and adds a stage per day', () => {
    const w = festivalOn('2026-12-29')!
    const days = set('2026-12-26', '2026-12-27', '2026-12-29', '2027-01-01', '2027-01-03')
    expect(festivalReadDays(w, days, '2026-12-29')).toBe(2)
    expect(festivalReadDays(w, days, '2027-01-05')).toBe(3)
    expect(festivalDay(w, '2027-01-01')).toBe(6)
    expect(stagesUp(2)).toEqual(['bunting', 'stalls'])
    expect(stagesUp(7)).toHaveLength(5)
  })

  it('says how the festival is going, kindly', () => {
    const w = festivalOn('2026-12-28')!
    expect(festivalLine(w, 0, '2026-12-28')).toBe('The winter market starts this week! Read today and the bunting goes up. (day 2 of 7)')
    expect(festivalLine(w, 2, '2026-12-28')).toBe('2 of 7 days read. Next reading day brings lanterns.')
    expect(festivalLine(w, 5, '2027-01-01')).toBe('The full winter market, with a big Christmas tree! 5 of 7 days read.')
    expect(festivalStripLine(w, 3)).toBe('🎄 Winter market this week: 3 of 7 days')
  })

  it('lets villagers run fitting stalls and creatures fill the rest', () => {
    expect(stallsOf('winter', [{ first: 'Hazel', kind: 'bakery' }], ['Pip'])).toEqual([
      { keeper: 'Hazel', goods: 'mince pies and mulled cider' },
      { keeper: 'Pip', goods: 'roasted chestnuts' },
      { keeper: 'A visiting hedgehog', goods: 'knitted scarves' },
    ])
  })

  it('keeps a keepsake per festival that is over, fancier with more days', () => {
    expect([1, 3, 5, 7, 0].map(tierOf)).toEqual(['simple', 'ribbon', 'golden', 'starry', null])
    const days = set('2026-12-27', '2026-12-28', '2026-12-30', '2027-01-01', '2027-01-02', '2027-01-02')
    expect(festivalKeepsakes(days, '2027-01-02')).toEqual([])
    const k = festivalKeepsakes(days, '2027-02-01')
    expect(k).toHaveLength(1)
    expect(k[0]).toMatchObject({ days: 5, tier: 'golden' })
  })
})
