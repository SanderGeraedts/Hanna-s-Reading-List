import { describe, expect, it } from 'vitest'
import {
  MAX_SKIP_DAYS,
  addRepaired,
  cleanRepaired,
  mergeRepaired,
  repairLine,
  repairOffer,
  repairedDaySet,
  repairedToSaveBack,
  skipDays,
  skipDaysLine,
  streakDaySet,
  weekdayOf,
} from './repair'

/** `n` days in a row ending on `last` (inclusive) */
function run(last: string, n: number): string[] {
  const out: string[] = []
  const end = Date.parse(`${last}T00:00:00Z`)
  for (let i = n - 1; i >= 0; i--) out.push(new Date(end - i * 86_400_000).toISOString().slice(0, 10))
  return out
}

describe('repaired days storage', () => {
  it('adds, reads back and merges days, and only ever adds bits', () => {
    const a = addRepaired(undefined, '2026-11-24')
    const b = addRepaired(a, '2026-03-01')
    expect([...repairedDaySet(b)].sort()).toEqual(['2026-03-01', '2026-11-24'])
    const other = addRepaired(undefined, '2025-12-31')
    const both = mergeRepaired(b, other)
    expect([...repairedDaySet(both)].sort()).toEqual(['2025-12-31', '2026-03-01', '2026-11-24'])
    // merging is the same either way round
    expect(mergeRepaired(other, b)).toEqual(both)
  })

  it('keeps only the newest 3 years and drops anything broken', () => {
    let r = undefined as ReturnType<typeof addRepaired>
    for (const y of [2021, 2022, 2023, 2024, 2025]) r = addRepaired(r, `${y}-05-05`)
    expect(Object.keys(r!)).toEqual(['2023', '2024', '2025'])
    expect(cleanRepaired({ '2026': 'nope', abc: r!['2025'], '1999': r!['2025'] })).toBeUndefined()
    expect(cleanRepaired([1, 2])).toBeUndefined()
    expect(addRepaired(undefined, 'not a day')).toBeUndefined()
  })

  it('a year bitmap is small (62 characters)', () => {
    const r = addRepaired(undefined, '2026-11-24')!
    expect(r['2026']).toHaveLength(62)
  })

  it('saves back only what the server is missing', () => {
    const server = addRepaired(undefined, '2026-11-20')
    expect(repairedToSaveBack(server, server)).toBeUndefined()
    const here = addRepaired(undefined, '2026-11-24')
    expect([...repairedDaySet(repairedToSaveBack(server, here))].sort()).toEqual(['2026-11-20', '2026-11-24'])
  })
})

describe('skip days earned', () => {
  it('earns one for every full 7 days in a row', () => {
    expect(skipDays(new Set(run('2026-11-06', 6)), new Set(), '2026-11-06').left).toBe(0)
    expect(skipDays(new Set(run('2026-11-07', 7)), new Set(), '2026-11-07').left).toBe(1)
    expect(skipDays(new Set(run('2026-11-14', 14)), new Set(), '2026-11-14').left).toBe(2)
  })

  it('saves at most 5', () => {
    expect(skipDays(new Set(run('2026-11-30', 70)), new Set(), '2026-11-30').left).toBe(MAX_SKIP_DAYS)
  })

  it('a missed day starts the count again', () => {
    const days = new Set([...run('2026-11-05', 5), ...run('2026-11-11', 5)])
    expect(skipDays(days, new Set(), '2026-11-11').left).toBe(0)
  })

  it('today not read yet breaks nothing', () => {
    expect(skipDays(new Set(run('2026-11-29', 7)), new Set(), '2026-11-30').left).toBe(1)
  })

  it('a repaired day uses one, keeps the run going, but does not count towards the next 7', () => {
    // 7 read (earns 1), 1 repaired (uses it), then 6 read: 13 reading days in an unbroken run
    const read = new Set([...run('2026-11-07', 7), ...run('2026-11-14', 6)])
    const repaired = new Set(['2026-11-08'])
    // earned 1 on the 7th, used it on the 8th; the 6 after it are not 7 more reading days yet
    expect(skipDays(read, repaired, '2026-11-14').left).toBe(0)
    // one more: the 14th reading day of the run earns the next one (the repaired day isn't counted)
    const more = new Set([...read, '2026-11-15'])
    expect(skipDays(more, repaired, '2026-11-15').left).toBe(1)
  })
})

describe('the repair offer', () => {
  // read 1–23 November (3 skip days), missed Tuesday 24 November
  const read = new Set(run('2026-11-23', 23))

  it('offers the missed day on the 3 days after it', () => {
    for (const today of ['2026-11-25', '2026-11-26', '2026-11-27'])
      expect(repairOffer(read, new Set(), today)).toEqual({ day: '2026-11-24', left: 3 })
  })

  it('quietly goes after 3 days', () => {
    expect(repairOffer(read, new Set(), '2026-11-28')).toBeNull()
  })

  it('not on the missed day itself (the day is not over yet)', () => {
    expect(repairOffer(read, new Set(), '2026-11-24')).toBeNull()
  })

  it('offers a second missed day once the first is repaired', () => {
    const offer = repairOffer(read, new Set(), '2026-11-26')
    expect(offer?.day).toBe('2026-11-24')
    const after = repairOffer(read, new Set(['2026-11-24']), '2026-11-26')
    expect(after).toEqual({ day: '2026-11-25', left: 2 })
  })

  it('nothing to offer without a skip day, or without a streak before the gap', () => {
    expect(repairOffer(new Set(run('2026-11-23', 5)), new Set(), '2026-11-25')).toBeNull()
    expect(repairOffer(new Set(), new Set(), '2026-11-25')).toBeNull()
  })

  it('nothing once the day is repaired', () => {
    expect(repairOffer(read, new Set(['2026-11-24']), '2026-11-25')).toBeNull()
  })

  it('reads kindly', () => {
    expect(weekdayOf('2026-11-24')).toBe('Tuesday')
    expect(repairLine({ day: '2026-11-24', left: 3 })).toBe('Repair Tuesday? 🛡️ · 3 left')
    expect(skipDaysLine(0)).toBeNull()
    expect(skipDaysLine(1)).toBe('🛡️ 1 skip day saved')
  })
})

describe('streak days', () => {
  it('are her reading days and her repaired days together', () => {
    const kept = new Set(['2026-11-01'])
    const repaired = new Set(['2026-11-02'])
    expect([...streakDaySet(kept, repaired)].sort()).toEqual(['2026-11-01', '2026-11-02'])
    expect(streakDaySet(kept, new Set())).toBe(kept)
    expect(streakDaySet(undefined, repaired)).toBe(repaired)
  })
})
