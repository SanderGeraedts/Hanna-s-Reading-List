import { describe, expect, it, vi } from 'vitest'
import type { OwnChallenge } from './ownChallenges'
import type { Treat } from './extras'
import type { Darts } from './darts/store'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { PRACTICE_BUDGET, cleanPractice, practiceDays, practiceWeekLine, practiceDaysLine, practised, setPractised } = await import('./practice')
const { cleanChallenges } = await import('./ownChallenges')
const { EXTRAS_BUDGET, MAX_TREATS, TREATS_KEPT, byteSize, cleanExtras, extrasOf, withExtras, withoutExtras } = await import('./extras')
const { KEPT_BYTES, toBase64 } = await import('./keptDays')

/** Music practice (T-0156, D-0125). */

const full = toBase64(new Uint8Array(KEPT_BYTES).fill(255))
const zero = toBase64(new Uint8Array(KEPT_BYTES))

describe('cleanPractice', () => {
  it('round-trips a bitmap', () => {
    const p = setPractised(setPractised(undefined, '2026-11-29', true), '2026-01-01', true)!
    expect(cleanPractice(p)).toEqual(p)
    expect(cleanPractice(JSON.parse(JSON.stringify(p)))).toEqual(p)
    expect([...practiceDays(p)].sort()).toEqual(['2026-01-01', '2026-11-29'])
  })

  it('drops bad keys, all-zero years and wrong lengths', () => {
    expect(
      cleanPractice({
        '2026': full,
        '1999': full,
        '2101': full,
        abcd: full,
        '2025': zero,
        '2024': full.slice(1),
        '2023': `${full}AA`,
        '2022': 42,
        '2021': '!'.repeat(62),
      }),
    ).toEqual({ '2026': full })
    expect(cleanPractice(null)).toBeUndefined()
    expect(cleanPractice([full])).toBeUndefined()
    expect(cleanPractice({ '2025': zero })).toBeUndefined()
  })

  it('keeps the newest 5 years and stays under 400 bytes when full', () => {
    const raw = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [String(2018 + i), full]))
    const clean = cleanPractice(raw)!
    expect(Object.keys(clean)).toEqual(['2022', '2023', '2024', '2025', '2026'])
    expect(byteSize({ practice: clean })).toBeLessThan(PRACTICE_BUDGET)
  })
})

describe('ticking', () => {
  it('ticks and unticks only today', () => {
    const before = setPractised(setPractised(undefined, '2026-11-27', true), '2025-03-04', true)
    const on = setPractised(before, '2026-11-29', true)
    expect([...practiceDays(on)].sort()).toEqual(['2025-03-04', '2026-11-27', '2026-11-29'])
    expect(practised(on, '2026-11-29')).toBe(true)
    const off = setPractised(on, '2026-11-29', false)
    expect(off).toEqual(before)
    expect(practised(off, '2026-11-29')).toBe(false)
  })

  it('unticking the only day leaves nothing to save', () => {
    expect(setPractised(setPractised(undefined, '2026-11-29', true), '2026-11-29', false)).toBeUndefined()
  })

  it('a tick merged onto newer extras from another device keeps that device’s bits', () => {
    // this device loaded the extras before another device ticked 27 and 28 November
    const newer = cleanExtras({ practice: setPractised(setPractised(undefined, '2026-11-27', true), '2026-11-28', true), treatEvery: 5, treatsFrom: Date.UTC(2026, 0, 1) }, 2026)
    // the write takes the extras as they are now (D-0125 §3) and sets only today's bit
    const written = { ...newer, practice: setPractised(newer.practice, '2026-11-29', true) }
    expect([...practiceDays(written.practice)].sort()).toEqual(['2026-11-27', '2026-11-28', '2026-11-29'])
    expect(written.treatEvery).toBe(5)
    // and unticking today keeps them too
    expect([...practiceDays(setPractised(written.practice, '2026-11-29', false))].sort()).toEqual(['2026-11-27', '2026-11-28'])
  })

  it('ignores a day that is not one', () => {
    expect(setPractised({ '2026': full }, 'nonsense', false)).toEqual({ '2026': full })
    expect(practised({ '2026': full }, 'nonsense')).toBe(false)
  })
})

describe('the lines', () => {
  it('Your week says "Practised N of 7 days" for 1 and more, nothing for 0', () => {
    expect(practiceWeekLine(0)).toBeNull()
    expect(practiceWeekLine(1)).toBe('🎵 Practised 1 of 7 days')
    expect(practiceWeekLine(5)).toBe('🎵 Practised 5 of 7 days')
  })
  it('the concert counts practice days, nothing for 0', () => {
    expect(practiceDaysLine(0)).toBeNull()
    expect(practiceDaysLine(1)).toBe('1 practice day')
    expect(practiceDaysLine(42)).toBe('42 practice days')
  })
})

describe('the extras entry with practice', () => {
  const WORST_DARTS: Darts = {
    n: 'x'.repeat(30),
    o: 'y'.repeat(30),
    f: 'gold-flights',
    k: '2026-11-29',
    c: `${'a'.repeat(50)}%40group.calendar.google.com/${'b'.repeat(21)}`,
    l: 1,
    d: { '2025': full, '2026': full },
    t: { '2025': 'a0a3'.repeat(16), '2026': 'b1b4'.repeat(16) },
    b: { '2025': '0123456789abcdefghijk', '2026': 'kjihgfedcba9876543210' },
    w: { '2024': 'x'.repeat(36), '2025': 'y'.repeat(36), '2026': 'z'.repeat(36) },
    m: 999,
  }
  const MADE = Date.UTC(2026, 10, 1)
  const uuid = (i: number) => `${String(i).padStart(8, '0')}-d9cb-469f-a165-70867728950e`
  const months = Object.fromEntries(Array.from({ length: 12 }, (_, m) => [String(m + 1).padStart(2, '0'), uuid(m)]))
  const monthly: OwnChallenge[] = Array.from({ length: 10 }, (_, i) => ({
    id: `c${(MADE + i).toString(36)}abcd`,
    name: `A book a month number ${i}`.padEnd(60, '.'),
    target: 12,
    year: 2026,
    rule: 'genre',
    value: 'Fantasy',
    kind: 'monthly',
    months,
  }))
  const ordinary: OwnChallenge[] = Array.from({ length: 39 }, (_, i) => ({
    id: `c${(MADE + 100 + i).toString(36)}abcd`,
    name: `Fantasy by Sarah J. Maas ${i}`,
    target: 2000,
    year: 2026,
    rule: 'genre',
    value: 'Fantasy',
    unit: 'pages',
    and: 'author',
    andValue: 'Sarah J. Maas',
  }))

  it('treats: at most 10 waiting again (D-0145: back from 7 when 🐨 Home went, 24 Dec 2026), the 10 she may have are kept', () => {
    expect(MAX_TREATS).toBe(10)
    expect(TREATS_KEPT).toBe(10)
  })

  it("D-0107's worst case (10 full treats, 10 kept years, full darts and practice) keeps the extras under 3.8 kB and the field under 20 kB", () => {
    const treats: Treat[] = Array.from({ length: TREATS_KEPT + 5 }, (_, i) => ({
      id: `t${(MADE + i).toString(36)}ab${String(i % 100).padStart(2, '0')}`,
      text: 'x'.repeat(60),
      on: 'book',
      value: '0f8fad5b-d9cb-469f-a165-70867728950e',
      had: 9999,
    }))
    const keptDays = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [String(2015 + i), full]))
    const practice = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [String(2020 + i), full]))
    const saved = cleanChallenges(withExtras([...monthly, ...ordinary], { treatEvery: 100, treatsFrom: MADE, treats, keptDays, darts: WORST_DARTS, practice }, 2026))
    expect(withoutExtras(saved)).toHaveLength(49)
    const extras = saved.find((c) => c.kind === 'extras')!
    expect(extras.treats).toHaveLength(TREATS_KEPT)
    expect(Object.keys(extras.keptDays!)).toHaveLength(10)
    expect(extras.darts).toEqual(WORST_DARTS)
    expect(Object.keys(extras.practice!)).toEqual(['2022', '2023', '2024', '2025', '2026'])
    const size = byteSize(extras)
    expect(size).toBeLessThan(3.8 * 1024)
    // about 1.3 kB left of the 5 kB budget for the dog (D-0125 §6)
    expect(EXTRAS_BUDGET - size).toBeGreaterThan(1.2 * 1024)
    expect(byteSize(saved)).toBeLessThan(20 * 1024)
  })

  it('a pre-practice list round-trips byte for byte', () => {
    const before = withExtras([...monthly.slice(0, 2), ...ordinary.slice(0, 3)], { treatEvery: 5, treatsFrom: MADE, darts: { n: 'Queen' } }, 2026)
    const json = JSON.stringify(before)
    expect(JSON.stringify(cleanChallenges(JSON.parse(json)))).toBe(json)
    expect(extrasOf(cleanChallenges(JSON.parse(json))).practice).toBeUndefined()
  })

  it('a list with only practice keeps its extras entry', () => {
    const p = setPractised(undefined, '2026-11-29', true)
    const saved = cleanChallenges(withExtras(ordinary.slice(0, 1), { practice: p }, 2026))
    expect(extrasOf(saved).practice).toEqual(p)
  })
})

describe('a pending change (tester send-back)', () => {
  it('finds the one changed day and lays it on the server’s practice only when it differs', async () => {
    const { practiceChange, practiceToSaveBack, cleanPending } = await import('./practice')
    const before = setPractised(undefined, '2026-11-27', true)
    expect(practiceChange(before, setPractised(before, '2026-11-29', true))).toEqual({ day: '2026-11-29', on: true })
    expect(practiceChange(before, setPractised(before, '2026-11-27', false))).toEqual({ day: '2026-11-27', on: false })
    expect(practiceChange(before, before)).toBeNull()
    const server = setPractised(undefined, '2026-11-28', true)
    const back = practiceToSaveBack(server, { day: '2026-11-29', on: true })!
    expect([...practiceDays(back.practice)].sort()).toEqual(['2026-11-28', '2026-11-29'])
    expect(practiceToSaveBack(server, { day: '2026-11-28', on: true })).toBeNull()
    expect(practiceToSaveBack(server, { day: '2026-11-28', on: false })!.practice).toBeUndefined()
    expect(cleanPending({ day: 'x', on: true })).toBeNull()
    expect(cleanPending({ day: '2026-11-29', on: false })).toEqual({ day: '2026-11-29', on: false })
  })
})
