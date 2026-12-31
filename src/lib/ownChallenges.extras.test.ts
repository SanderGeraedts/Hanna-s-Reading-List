import { describe, expect, it } from 'vitest'
import { WORST_DOG } from './dog/worstDog'
import { KEPT_BYTES } from './keptDays'
import { MAX_CHALLENGES, cleanChallenges } from './ownChallenges'
import type { OwnChallenge } from './ownChallenges'
import {
  EXTRAS_BUDGET,
  TREATS_KEPT,
  byteSize,
  challengesFullLine,
  extrasFrom,
  extrasOf,
  extrasOnDeviceOnly,
  listToSave,
  withExtras,
  withoutExtras,
} from './extras'
import type { Treat } from './extras'

/** The extras entry in her challenges (T-0139, D-0107): kept, cleaned, never in the way. */

const MADE = Date.UTC(2026, 10, 1)
const treatId = (i: number) => `t${(MADE + i).toString(36)}ab${String(i % 100).padStart(2, '0')}`

/** A list saved before treats: ordinary, a unit and an AND, a book a month, until the goal. */
const OLD: unknown[] = [
  { id: 'c1', name: 'Fantasy year', target: 10, year: 2026, rule: 'genre', value: 'Fantasy' },
  { id: 'c2', name: 'Pages', target: 2000, year: 2026, rule: 'pile', unit: 'pages', and: 'author', andValue: 'Sarah J. Maas' },
  { id: 'c3', name: 'A book a month', target: 12, year: 2026, rule: 'any', kind: 'monthly', months: { '01': 'b1', '02': 'b2' } },
  { id: 'c4', name: 'Pile challenge', target: 12, year: 2026, rule: 'pile', untilDone: true },
  { id: 'c5', name: 'Finish ToG', target: 1, year: 2026, rule: 'finishseries', value: 'throne of glass' },
]

const fullTreat = (i: number): Treat => ({
  id: treatId(i),
  text: 'x'.repeat(60),
  on: 'book',
  value: '0f8fad5b-d9cb-469f-a165-70867728950e',
  had: 9999,
})

describe('the extras entry in her challenges', () => {
  it('a list saved before treats comes back exactly the same', () => {
    const once = cleanChallenges(OLD)
    expect(JSON.stringify(once)).toBe(JSON.stringify(OLD))
    expect(JSON.stringify(cleanChallenges(JSON.parse(JSON.stringify(once))))).toBe(JSON.stringify(OLD))
  })

  it('keeps an extras entry with its setting and treats, even when it is not first', () => {
    const extras = {
      id: 'extras',
      name: 'Extras',
      target: 1,
      year: 2026,
      rule: 'any',
      kind: 'extras',
      treatEvery: 5,
      treatsFrom: MADE,
      treats: [
        { id: treatId(1), text: '  Spa day ', on: 'series' },
        { id: treatId(2), text: 'Cake', on: 'streak', value: 30, had: 2 },
        { id: treatId(3), text: 'Nail polish', on: 'book', value: 'babel' },
        { id: treatId(4), text: 'Dinner', on: 'challenge', value: 'c1' },
        { id: treatId(5), text: 'Concert', on: 'goal', value: 2026 },
      ],
    }
    const out = cleanChallenges([...OLD.slice(0, 2), extras, ...OLD.slice(2)])
    expect(out).toHaveLength(OLD.length + 1)
    expect(out[2].kind).toBe('extras')
    const x = extrasOf(out)
    expect(x.treatEvery).toBe(5)
    expect(x.treatsFrom).toBe(MADE)
    expect(x.treats?.map((t) => t.text)).toEqual(['Spa day', 'Cake', 'Nail polish', 'Dinner', 'Concert'])
    expect(x.treats?.[1]).toEqual({ id: treatId(2), text: 'Cake', on: 'streak', value: 30, had: 2 })
    // the challenges around it are untouched
    expect(JSON.stringify(withoutExtras(out))).toBe(JSON.stringify(OLD))
  })

  it('drops unknown keys, bad treats and a second extras entry', () => {
    const out = cleanChallenges([
      {
        id: 'extras',
        name: 'Something else',
        target: 99,
        year: 2026,
        rule: 'genre',
        kind: 'extras',
        treatEvery: 3,
        treatsFrom: MADE,
        secret: 'no',
        treats: [
          { id: treatId(1), text: 'Spa', on: 'series', colour: 'red' },
          { id: treatId(2), text: '   ', on: 'series' },
          { id: treatId(3), text: 'Bad', on: 'streak', value: 1 },
          { id: treatId(4), text: 'Bad', on: 'weather' },
          { id: treatId(1), text: 'Twice', on: 'series' },
        ],
      },
      { id: 'extras', name: 'Extras', target: 1, year: 2026, rule: 'any', kind: 'extras', treatEvery: 50, treatsFrom: MADE },
      { id: 'other', name: 'Extras', target: 1, year: 2026, rule: 'any', kind: 'extras', treatEvery: 50, treatsFrom: MADE },
    ])
    expect(out).toEqual([
      {
        id: 'extras',
        name: 'Extras',
        target: 1,
        year: 2026,
        rule: 'any',
        kind: 'extras',
        treatEvery: 3,
        treatsFrom: MADE,
        treats: [{ id: treatId(1), text: 'Spa', on: 'series' }],
      },
    ])
  })

  it('drops the setting without its moment, and an entry with nothing in it', () => {
    expect(cleanChallenges([{ id: 'extras', kind: 'extras', year: 2026, treatEvery: 5 }])).toEqual([])
    expect(cleanChallenges([{ id: 'extras', kind: 'extras', year: 2026, treatEvery: 1, treatsFrom: MADE }])).toEqual([])
  })

  it('saving puts the extras first, so 49 challenges and the extras all fit under the cap', () => {
    const many: OwnChallenge[] = Array.from({ length: 49 }, (_, i) => ({ id: `c${i}`, name: `C ${i}`, target: 3, year: 2026, rule: 'any' }))
    const saved = cleanChallenges(withExtras(many, { treatEvery: 4, treatsFrom: MADE }, 2026))
    expect(saved).toHaveLength(MAX_CHALLENGES)
    expect(saved[0].kind).toBe('extras')
    expect(withoutExtras(saved)).toHaveLength(49)
    // nothing set: no entry at all, the list is what it was
    expect(withExtras(many, {}, 2026)).toEqual(many)
  })

  it('the worst case stays under the 20 kB field, and the extras under 5 kB', () => {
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
      // her badge's picture and colour (2 Dec 2026): the longest on offer
      badge: '🕯️',
      colour: 'butter',
    }))
    // ordinary challenges of about 180 bytes each (D-0107 §6)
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
      badge: '🕯️',
      colour: 'butter',
    }))
    const treats = Array.from({ length: TREATS_KEPT + 5 }, (_, i) => fullTreat(i))
    const saved = cleanChallenges(withExtras([...monthly, ...ordinary], { treatEvery: 100, treatsFrom: MADE, treats, dog: WORST_DOG, slow: { h: 0, q: 0, u: MADE } }, 2026))
    expect(withoutExtras(saved)).toHaveLength(49)
    const extras = saved.find((c) => c.kind === 'extras')!
    // D-0120: 10 full treats and a full dog key all fit
    expect(TREATS_KEPT).toBe(10)
    expect(extras.treats!.length).toBe(TREATS_KEPT)
    expect(extras.dog).toEqual(WORST_DOG)
    expect(extras.slow).toEqual({ h: 0, q: 0, u: MADE })
    expect(byteSize(extras.slow)).toBeLessThan(35)
    expect(byteSize(extras)).toBeLessThan(EXTRAS_BUDGET)
    expect(byteSize(saved)).toBeLessThan(20 * 1024)
  })

  it('keeps at most 10 treats she has (D-0143): an 11th is never kept (the newest 10 stay)', () => {
    const treats = Array.from({ length: TREATS_KEPT + 1 }, (_, i) => fullTreat(i))
    const x = extrasOf(cleanChallenges([{ id: 'extras', kind: 'extras', year: 2026, treats }]))
    expect(x.treats).toHaveLength(10)
    expect(x.treats![0].id).toBe(treatId(1))
  })

  it('trims the oldest treats first to stay in budget, and keeps an emoji whole', () => {
    const treats = Array.from({ length: TREATS_KEPT }, (_, i) => ({ ...fullTreat(i), text: '🎁'.repeat(70) }))
    // with treats capped at 10 (D-0120, D-0125 §6) the other keys, full (her dog and practice too), make the entry too big: the treats go first
    const full = btoa(String.fromCharCode(...new Uint8Array(KEPT_BYTES).fill(255))).replace(/=+$/, '')
    const years = (from: number, n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [String(from + i), full]))
    const darts = { n: 'x'.repeat(30), o: 'y'.repeat(30), c: `${'a'.repeat(50)}%40group.calendar.google.com/${'b'.repeat(21)}`, b: { '2025': '0123456789abcdefghijk', '2026': 'kjihgfedcba9876543210' }, d: years(2025, 2), t: { '2025': 'a0a3'.repeat(16), '2026': 'b1b4'.repeat(16) }, w: { '2024': 'x'.repeat(36), '2025': 'y'.repeat(36), '2026': 'z'.repeat(36) } }
    const others = { keptDays: years(2017, 10), practice: years(2022, 5), darts, dog: WORST_DOG }
    const x = extrasOf(cleanChallenges([{ id: 'extras', kind: 'extras', year: 2026, treats, ...others }]))
    expect(Object.keys(x.practice!)).toHaveLength(5)
    expect(x.dog).toEqual(WORST_DOG)
    expect(x.treats!.length).toBeLessThan(TREATS_KEPT)
    expect(x.treats!.at(-1)!.id).toBe(treatId(TREATS_KEPT - 1))
    expect(Array.from(x.treats![0].text)).toHaveLength(60)
    expect(byteSize(cleanChallenges([{ id: 'extras', kind: 'extras', year: 2026, treats, ...others }]))).toBeLessThan(EXTRAS_BUDGET)
  })
})

describe('her challenges are never cut off by the extras entry', () => {
  const own = (n: number): OwnChallenge[] => Array.from({ length: n }, (_, i) => ({ id: 'c' + i, name: 'C ' + i, target: 3, year: 2026, rule: 'any' }))
  const x = { treatEvery: 4, treatsFrom: MADE }

  it('with 49 of her own the extras go first and all 50 are saved', () => {
    const saved = cleanChallenges(listToSave(own(49), x, 2026, MAX_CHALLENGES))
    expect(saved).toHaveLength(MAX_CHALLENGES)
    expect(saved[0].kind).toBe('extras')
  })

  it('with 50 of her own the extras are left out, and every challenge is saved', () => {
    const saved = cleanChallenges(listToSave(own(50), x, 2026, MAX_CHALLENGES))
    expect(saved).toHaveLength(MAX_CHALLENGES)
    expect(saved.some((c) => c.kind === 'extras')).toBe(false)
    expect(saved.map((c) => c.id)).toEqual(own(50).map((c) => c.id))
    // the treats then come from this device's copy, and the block says so
    expect(extrasFrom(saved, x, MAX_CHALLENGES)).toEqual(x)
    expect(extrasOnDeviceOnly(saved, x, MAX_CHALLENGES)).toBe(true)
    // with room, a device copy never brings back treats the saved list doesn't have
    expect(extrasFrom(own(10), x, MAX_CHALLENGES)).toEqual({})
  })

  it('says when no new challenge fits: 49 with treats, 50 without', () => {
    expect(challengesFullLine(48, x, MAX_CHALLENGES)).toBeUndefined()
    expect(challengesFullLine(49, x, MAX_CHALLENGES)).toBe('49 challenges is the most: your treats use one place.')
    expect(challengesFullLine(49, {}, MAX_CHALLENGES)).toBeUndefined()
    expect(challengesFullLine(50, {}, MAX_CHALLENGES)).toBe('50 challenges is the most.')
  })
})
