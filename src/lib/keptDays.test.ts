import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { Book } from './library'
import type { OwnChallenge } from './ownChallenges'
import { cleanChallenges } from './ownChallenges'
import { WORST_DOG } from './dog/worstDog'
import { EXTRAS_BUDGET, MAX_TREATS, byteSize, extrasOf, withExtras, withoutExtras } from './extras'
import type { Treat } from './extras'
import {
  KEPT_BYTES,
  KEPT_YEARS,
  addKeptDays,
  cleanKeptDays,
  dayOfYear,
  daysToKeep,
  keptDaySet,
  mergeKeptDays,
  readingDays,
} from './keptDays'
import { readingStreak } from './insights'
import { heatmap, yearReview } from './insightsMore'
import { monthEntries } from './readingLog'
import { monthSummary, yearLevels } from './calendarPage'
import { badges } from './badges'
import { rhythm } from './rhythm'
import { weekDots } from './todayDashboard'
import { readOn, streakBefore } from './reminder'
import { monthWrap } from './wrapup'
import { yearNumbers } from './yearCompare'
import { readingDayList } from './garden/garden'
import { treatEarning, treatState } from './treats'
import { mergeBooks } from './merge'
import { readingDays as cookieDays } from './creatures/cookies'

/** Kept days (T-0143, D-0110): a removed book's reading days keep counting, and give nothing else. */

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-28T12:00:00'))
})
afterAll(() => vi.useRealTimers())

const TODAY = '2026-11-28'
const book = (id: string, log: Record<string, number>, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A. Writer'],
  color: '#335577',
  status: 'reading',
  addedAt: Date.UTC(2026, 0, 1),
  pages: 300,
  readingLog: log,
  ...extra,
})

/** Five days in a row up to today; 26 November was read only in X. */
const A = book('a', { '2026-11-24': 0.1, '2026-11-25': 0.1, '2026-11-27': 0.1, '2026-11-28': 0.1 })
const X = book('x', { '2026-11-25': 0.2, '2026-11-26': 0.3 })
const before = [A, X]
const after = [A]
/** what removing X keeps, as the shelf page does it */
const kept = keptDaySet(addKeptDays(undefined, daysToKeep(X, after)))

describe('the bitmap', () => {
  it('puts 29 February and 31 December on the right bit, in a leap and a common year', () => {
    expect(dayOfYear('2024-01-01')).toBe(0)
    expect(dayOfYear('2024-02-29')).toBe(59)
    expect(dayOfYear('2024-12-31')).toBe(365)
    expect(dayOfYear('2025-03-01')).toBe(59)
    expect(dayOfYear('2025-12-31')).toBe(364)
    const k = addKeptDays(undefined, ['2024-02-29', '2024-12-31', '2025-12-31', '2025-01-01'])!
    // 46 bytes, base64 without padding
    expect(Object.values(k).every((v) => v.length === 62 && !v.includes('='))).toBe(true)
    const bytes = Uint8Array.from(atob(k['2024'] + '=='), (c) => c.charCodeAt(0))
    expect(bytes).toHaveLength(KEPT_BYTES)
    expect(bytes[59 >> 3]).toBe(1 << (59 & 7))
    expect(bytes[45]).toBe(1 << (365 & 7))
    expect([...keptDaySet(k)].sort()).toEqual(['2024-02-29', '2024-12-31', '2025-01-01', '2025-12-31'])
  })

  it('never reads the unused last bit of a common year as a day', () => {
    const bytes = new Uint8Array(KEPT_BYTES)
    bytes[45] = 1 << (365 & 7)
    const k = cleanKeptDays({ 2025: btoa(String.fromCharCode(...bytes)).replace(/=+$/, '') })
    expect(keptDaySet(k).size).toBe(0)
  })

  it('cleans: bad keys, wrong length and empty years go, the newest 10 stay', () => {
    const one = addKeptDays(undefined, ['2026-03-03'])!['2026']
    const zero = btoa(String.fromCharCode(...new Uint8Array(KEPT_BYTES))).replace(/=+$/, '')
    const raw: Record<string, unknown> = { '1999': one, '2101': one, abcd: one, '26': one, '2026': one, '2025': one.slice(0, 60), '2024': zero, '2023': 5 }
    for (let y = 2010; y <= 2022; y++) raw[String(y)] = one
    const clean = cleanKeptDays(raw)!
    expect(Object.keys(clean)).toHaveLength(KEPT_YEARS)
    expect(Object.keys(clean).sort()).toEqual(['2014', '2015', '2016', '2017', '2018', '2019', '2020', '2021', '2022', '2026'])
    expect(cleanKeptDays({})).toBeUndefined()
    expect(cleanKeptDays('x')).toBeUndefined()
  })

  it('only adds bits: merging keeps both, a later save never clears one', () => {
    const a = addKeptDays(undefined, ['2026-01-05'])
    const b = addKeptDays(undefined, ['2026-01-06', '2025-07-01'])
    expect([...keptDaySet(mergeKeptDays(a, b))].sort()).toEqual(['2025-07-01', '2026-01-05', '2026-01-06'])
    // a stale view that saves without the newest day: the merge still has it
    expect(keptDaySet(mergeKeptDays(b, a)).has('2026-01-05')).toBe(true)
    expect(keptDaySet(mergeKeptDays(a, undefined)).has('2026-01-05')).toBe(true)
  })
})

describe('removing a book keeps its days', () => {
  it('keeps only the days no remaining book covers', () => {
    expect(daysToKeep(X, after)).toEqual(['2026-11-26'])
    // 25 November is covered by A: no bit for it
    expect(kept.has('2026-11-25')).toBe(false)
    expect(daysToKeep(X, [A, book('y', { '2026-11-26': 0.1 })])).toEqual([])
  })

  it('the streak and every reader give the same answer before and after', () => {
    const now = new Date(`${TODAY}T12:00:00`)
    expect(readingStreak(before, now)).toEqual({ current: 5, best: 5, today: true })
    // without kept days the streak would break: what Hanna saw
    expect(readingStreak(after, now).current).toBe(2)
    expect(readingStreak(after, now, kept)).toEqual(readingStreak(before, now))
    expect(weekDots(after, TODAY, kept)).toEqual(weekDots(before, TODAY))
    expect(rhythm(after, 2026, TODAY, 'period', kept)).toEqual(rhythm(before, 2026, TODAY, 'period'))
    expect(monthWrap(after, 2026, 11, kept).readingDays).toBe(monthWrap(before, 2026, 11).readingDays)
    expect(yearNumbers(after, 2026, kept).readingDays).toBe(yearNumbers(before, 2026).readingDays)
    expect(yearReview(after, 2026, TODAY, kept)).toMatchObject({ streak: yearReview(before, 2026, TODAY).streak })
    expect(heatmap(after, now, 2026, kept).readingDays).toBe(heatmap(before, now, 2026).readingDays)
    expect(monthSummary(after, 2026, 11, kept).days).toBe(monthSummary(before, 2026, 11).days)
    expect(yearLevels(after, 2026, kept).has('2026-11-26')).toBe(true)
    expect(readingDayList(after, kept)).toEqual(readingDayList(before))
    expect(readOn(after, '2026-11-26', kept)).toBe(true)
    expect(streakBefore(after, '2026-11-27', kept)).toBe(streakBefore(before, '2026-11-27'))
    const streakBadges = (bs: Book[], k?: ReadonlySet<string>) =>
      badges(bs, TODAY, { kept: k }).filter((b) => b.id.startsWith('streak')).map((b) => [b.id, b.earned])
    expect(streakBadges(after, kept)).toEqual(streakBadges(before))
  })

  it('a kept day adds no pages, minutes, colour, book, coins or cookies', () => {
    const s = monthSummary(after, 2026, 11, kept)
    expect(s.pages).toBe(monthSummary(after, 2026, 11).pages)
    expect(s.minutes).toBe(0)
    const day = heatmap(after, new Date(`${TODAY}T12:00:00`), 2026, kept).weeks.flat().find((d) => d?.day === '2026-11-26')!
    expect(day).toMatchObject({ pages: 0, minutes: 0, books: 0, share: 0, level: 1 })
    // the calendar draws covers and colours from the books: none on a kept day
    expect(monthEntries(after, 2026, 11).get(26) ?? []).toEqual([])
    expect(yearLevels(after, 2026, kept).get('2026-11-26')).toBe(1)
    // cookies (and coins) count the books only: the kept day gives none
    expect(cookieDays(after).has('2026-11-26')).toBe(false)
    for (const f of ['creatures/cookies.ts', 'minutesChallenge.ts', 'bookshop/shop.ts', 'bookshop/numbers.ts'])
      expect(readFileSync(new URL(f, import.meta.url), 'utf8')).not.toMatch(/keptDays|readingDays\(.*kept/)
  })

  it("a removed sleep read's only day is kept and counts, in the streak and in a treat streak", () => {
    const sleep = book('s', { '2026-11-26': 0.05 }, { sleepRead: true })
    const shelf = [A, sleep]
    const k = keptDaySet(addKeptDays(undefined, daysToKeep(sleep, [A])))
    expect([...k]).toEqual(['2026-11-26'])
    const now = new Date(`${TODAY}T12:00:00`)
    expect(readingStreak([A], now, k).current).toBe(5)
    const treat: Treat = { id: `t${Date.UTC(2026, 10, 1).toString(36)}abcd`, text: '5 days', on: 'streak', value: 5 }
    const ctx = { challenges: [], goals: {}, today: TODAY }
    // on her shelf, a sleep read doesn't make a treat streak (D-0107 §4)
    expect(treatEarning(treat, shelf, ctx).n).toBe(0)
    // once kept, the day counts (D-0110 §6)
    expect(treatEarning(treat, [A], { ...ctx, kept: k }).n).toBe(1)
    expect(treatState(treat, [A], { ...ctx, kept: k }).progress).toEqual({ done: 0, of: 5 })
  })

  it('merging two duplicates loses no day and keeps none', () => {
    const one = book('m1', { '2026-11-01': 0.2, '2026-11-02': 0.1 })
    const two = book('m2', { '2026-11-02': 0.3, '2026-11-03': 0.1 })
    const merged = mergeBooks(one, two)
    expect(Object.keys(merged.readingLog!).sort()).toEqual(['2026-11-01', '2026-11-02', '2026-11-03'])
    // the merge removes the other copy, but every one of its days is still covered
    expect(daysToKeep(two, [merged])).toEqual([])
    expect(readingDays([merged])).toEqual(readingDays([one, two]))
  })
})

describe('kept days in the extras entry', () => {
  const MADE = Date.UTC(2026, 10, 1)
  it('round-trips through cleanChallenges, only with good years', () => {
    const keptDays = addKeptDays(undefined, ['2026-11-26', '2024-02-29'])!
    const saved = cleanChallenges(JSON.parse(JSON.stringify(withExtras([], { keptDays: { ...keptDays, 1999: keptDays['2026'], 2027: 'x' } }, 2026))))
    expect(extrasOf(saved).keptDays).toEqual(keptDays)
    // kept days alone keep the entry
    expect(saved).toHaveLength(1)
    // with only empty or bad years nothing is kept, and no entry
    expect(cleanChallenges([{ id: 'extras', kind: 'extras', year: 2026, keptDays: { 2026: 'x' } }])).toEqual([])
  })

  it('a list without kept days saves byte for byte as before (D-0107 §5)', () => {
    const list: unknown[] = [
      { id: 'extras', name: 'Extras', target: 1, year: 2026, rule: 'any', kind: 'extras', treatEvery: 4, treatsFrom: MADE },
      { id: 'c1', name: 'Fantasy year', target: 10, year: 2026, rule: 'genre', value: 'Fantasy' },
    ]
    expect(JSON.stringify(cleanChallenges(list))).toBe(JSON.stringify(list))
  })

  it("D-0107's worst case with full kept days stays under the 20 kB field", () => {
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
    const treats: Treat[] = Array.from({ length: MAX_TREATS + 5 }, (_, i) => ({
      id: `t${(MADE + i).toString(36)}ab${String(i % 100).padStart(2, '0')}`,
      text: 'x'.repeat(60),
      on: 'book',
      value: '0f8fad5b-d9cb-469f-a165-70867728950e',
      had: 9999,
    }))
    // every bit set, in 12 years: the newest 10 are kept
    const full = btoa(String.fromCharCode(...new Uint8Array(KEPT_BYTES).fill(255))).replace(/=+$/, '')
    const keptDays = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [String(2015 + i), full]))
    const saved = cleanChallenges(withExtras([...monthly, ...ordinary], { treatEvery: 100, treatsFrom: MADE, treats, keptDays, dog: WORST_DOG }, 2026))
    expect(withoutExtras(saved)).toHaveLength(49)
    const extras = saved.find((c) => c.kind === 'extras')!
    expect(Object.keys(extras.keptDays!)).toHaveLength(KEPT_YEARS)
    expect(Object.keys(extras.keptDays!)[0]).toBe('2017')
    // D-0120: 10 treats and a full dog key fit beside them
    expect(extras.treats!.length).toBe(10)
    expect(extras.dog).toEqual(WORST_DOG)
    expect(byteSize(extras)).toBeLessThan(EXTRAS_BUDGET)
    expect(byteSize(saved)).toBeLessThan(20 * 1024)
  })
})
