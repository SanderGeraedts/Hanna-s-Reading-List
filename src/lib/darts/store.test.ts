import { describe, expect, it, vi } from 'vitest'
import type { OwnChallenge } from '../ownChallenges'
import type { Treat } from '../extras'
import type { Darts } from './store'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { DARTS_BUDGET, cleanDarts, dartsDays, nickOf, opponentOf, setDartsDay } = await import('./store')
const { cleanChallenges } = await import('../ownChallenges')
const { EXTRAS_BUDGET, TREATS_KEPT, byteSize, extrasOf, withExtras, withoutExtras } = await import('../extras')
const { KEPT_BYTES } = await import('../keptDays')
const { WORST_DOG } = await import('../dog/worstDog')

/** Her darts settings (T-0150, D-0117). */

const full = btoa(String.fromCharCode(...new Uint8Array(KEPT_BYTES).fill(255))).replace(/=+$/, '')
const WORST: Darts = {
  n: 'x'.repeat(30),
  o: 'y'.repeat(30),
  f: 'gold-flights',
  k: '2026-11-29',
  // the longest calendar the cleaner keeps: 100 characters
  c: `${'a'.repeat(50)}%40group.calendar.google.com/${'b'.repeat(21)}`,
  l: 1,
  d: { '2025': full, '2026': full },
  t: { '2025': 'a0a3'.repeat(16), '2026': 'b1b4'.repeat(16) },
  b: { '2025': '0123456789abcdefghijk', '2026': 'kjihgfedcba9876543210' },
  w: { '2024': 'x'.repeat(36), '2025': 'y'.repeat(36), '2026': 'z'.repeat(36) },
  m: 999,
}

describe('cleanDarts', () => {
  it('round-trips every key', () => {
    expect(Object.keys(WORST).sort()).toEqual(['b', 'c', 'd', 'f', 'k', 'l', 'm', 'n', 'o', 't', 'w'])
    expect(cleanDarts(WORST)).toEqual(WORST)
    expect(cleanDarts(JSON.parse(JSON.stringify(cleanDarts(WORST))))).toEqual(WORST)
  })

  it('drops unknown keys and bad values', () => {
    expect(cleanDarts({ n: 'Queen', score: 501, k: '2026-13-45', f: 'BAD!', m: 0, l: true, c: 'https://calendar.google.com/x' })).toEqual({ n: 'Queen' })
    expect(cleanDarts({ x: 1 })).toBeUndefined()
    expect(cleanDarts(null)).toBeUndefined()
  })

  it('trims names to 30 characters, keeping an emoji whole, and drops the defaults', () => {
    const d = cleanDarts({ n: `  ${'🎯'.repeat(40)} `, o: 'The Bookworm', f: 'pastel-rainbow' })!
    expect(Array.from(d.n!)).toHaveLength(30)
    expect(d.o).toBeUndefined()
    expect(d.f).toBeUndefined()
    expect(nickOf(undefined)).toBe('Hanna')
    expect(opponentOf({})).toBe('The Bookworm')
  })

  it('keeps the key under 800 bytes, dropping the oldest years first', () => {
    expect(byteSize(cleanDarts(WORST))).toBeLessThan(DARTS_BUDGET)
    const over = cleanDarts({ ...WORST, n: '"'.repeat(30), o: '"'.repeat(30) })!
    expect(byteSize(over)).toBeLessThan(DARTS_BUDGET)
    expect(over.n).toBe('"'.repeat(30))
    // only the newest 2 years of darts days
    expect(Object.keys(cleanDarts({ d: { '2024': full, ...WORST.d } })!.d!)).toEqual(['2025', '2026'])
  })
})

describe('darts days', () => {
  it('turns a day on and off for today and later, never a day before today', () => {
    let d: Darts = {}
    d = setDartsDay(d, '2026-12-01', true, '2026-11-29')
    d = setDartsDay(d, '2026-11-29', true, '2026-11-29')
    expect([...dartsDays(d)].sort()).toEqual(['2026-11-29', '2026-12-01'])
    expect(setDartsDay(d, '2026-11-28', true, '2026-11-29')).toBe(d)
    expect(dartsDays(setDartsDay(d, '2026-11-29', false, '2026-11-30')).has('2026-11-29')).toBe(true)
    d = setDartsDay(d, '2026-12-01', false, '2026-11-29')
    expect([...dartsDays(d)]).toEqual(['2026-11-29'])
    expect(setDartsDay(setDartsDay({}, '2026-12-01', true, '2026-11-29'), '2026-12-01', false, '2026-11-29')).toEqual({})
  })
})

describe('darts in the extras entry', () => {
  it('rides in the extras entry and comes back', () => {
    const saved = cleanChallenges(withExtras([], { darts: { n: 'Queen', k: '2026-11-29' } }, 2026))
    expect(extrasOf(saved).darts).toEqual({ n: 'Queen', k: '2026-11-29' })
  })

  it("D-0107's worst case with a full darts key keeps the extras under 5 kB and the field under 20 kB", () => {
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
    const treats: Treat[] = Array.from({ length: TREATS_KEPT + 5 }, (_, i) => ({
      id: `t${(MADE + i).toString(36)}ab${String(i % 100).padStart(2, '0')}`,
      text: 'x'.repeat(60),
      on: 'book',
      value: '0f8fad5b-d9cb-469f-a165-70867728950e',
      had: 9999,
    }))
    const keptDays = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [String(2015 + i), full]))
    const saved = cleanChallenges(withExtras([...monthly, ...ordinary], { treatEvery: 100, treatsFrom: MADE, treats, keptDays, darts: WORST, dog: WORST_DOG }, 2026))
    expect(withoutExtras(saved)).toHaveLength(49)
    const extras = saved.find((c) => c.kind === 'extras')!
    expect(extras.darts).toEqual(WORST)
    // D-0120: with 10 full treats and a full dog key, all of them still fit
    expect(extras.dog).toEqual(WORST_DOG)
    expect(extras.treats).toHaveLength(TREATS_KEPT)
    expect(Object.keys(extras.keptDays!)).toHaveLength(10)
    expect(extras.treats!.length).toBeGreaterThan(0)
    expect(byteSize(extras)).toBeLessThan(EXTRAS_BUDGET)
    expect(byteSize(saved)).toBeLessThan(20 * 1024)
  })
})
