import { describe, expect, it } from 'vitest'
import { WORST_DOG } from './dog/worstDog'
import { KEPT_BYTES, toBase64 } from './keptDays'
import { cleanChallenges } from './ownChallenges'
import { EXTRAS_BUDGET, MAX_TREATS, byteSize, extrasOf, withExtras } from './extras'
import type { Treat } from './extras'
import { addRepaired, repairedDaySet } from './repair'
import { HOLIDAY_BUDGET } from './holidayStore'

/** Skip days and holiday mode ride in the extras entry (D-0107) like kept days: synced, cleaned, in budget. */

const full = toBase64(new Uint8Array(KEPT_BYTES).fill(255))
const years = (from: number, n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [String(from + i), full]))

describe('repaired days and holiday mode in the extras entry', () => {
  it('come back the same after a save and a load (what the server keeps)', () => {
    const repaired = addRepaired(addRepaired(undefined, '2026-11-24'), '2025-06-01')
    const holiday = { f: '2026-12-10', t: '2026-12-19', g: 3, p: ['a', 'b'], w: ['2026-07-01'] }
    const saved = cleanChallenges(JSON.parse(JSON.stringify(withExtras([], { repaired, holiday }, 2026))))
    const x = extrasOf(saved)
    expect([...repairedDaySet(x.repaired)].sort()).toEqual(['2025-06-01', '2026-11-24'])
    expect(x.holiday).toEqual(holiday)
  })

  it('an entry with only a repaired day or only a holiday is kept (not empty)', () => {
    expect(cleanChallenges(withExtras([], { repaired: addRepaired(undefined, '2026-11-24') }, 2026))).toHaveLength(1)
    expect(cleanChallenges(withExtras([], { holiday: { w: ['2026-07-01'] } }, 2026))).toHaveLength(1)
  })

  it('broken values are dropped, not the entry', () => {
    const saved = cleanChallenges([
      { id: 'extras', name: 'Extras', target: 1, year: 2026, rule: 'any', kind: 'extras', repaired: { '2026': 'x' }, holiday: { f: 'soon' }, treatEvery: 5, treatsFrom: Date.UTC(2026, 0, 2) },
    ])
    const x = extrasOf(saved)
    expect(x.repaired).toBeUndefined()
    expect(x.holiday).toBeUndefined()
    expect(x.treatEvery).toBe(5)
  })

  it('with every key full, the entry stays under 5 kB (treats make room)', () => {
    const treats: Treat[] = Array.from({ length: MAX_TREATS }, (_, i) => ({
      id: `t${(Date.UTC(2026, 10, 1) + i).toString(36)}ab${String(i).padStart(2, '0')}`,
      text: 'x'.repeat(60),
      on: 'book',
      value: '0f8fad5b-d9cb-469f-a165-70867728950e',
    }))
    const holiday = {
      f: '2026-12-10',
      t: '2027-01-30',
      g: 30,
      e: '2027-01-20',
      p: Array.from({ length: 12 }, (_, i) => `${String(i).padStart(8, '0')}-d9cb-469f-a165-70867728950e`),
      w: Array.from({ length: 20 }, (_, i) => `2025-01-${String(i + 1).padStart(2, '0')}`),
    }
    const saved = cleanChallenges(
      withExtras([], { treats, keptDays: years(2017, 10), practice: years(2022, 5), dog: WORST_DOG, repaired: years(2024, 3), holiday }, 2026),
    )
    const entry = saved[0]
    expect(byteSize(entry)).toBeLessThan(EXTRAS_BUDGET)
    expect(Object.keys(entry.repaired!)).toHaveLength(3)
    expect(byteSize(entry.holiday)).toBeLessThanOrEqual(HOLIDAY_BUDGET)
    expect(entry.dog).toEqual(WORST_DOG)
  })
})
