import { describe, expect, it, vi } from 'vitest'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { B64, MAX_LIST, cleanHome, decAgo, emptyDone, encAgo, homeToSaveBack, listOf, mergeHome, offSet, offString } = await import('./store')
type Home = import('./store').Home
const { EXTRAS_BUDGET, MAX_TREATS, TREATS_KEPT, byteSize, cleanExtras, extrasEntry, extrasOf } = await import('../extras')
type Extras = import('../extras').Extras
type Treat = import('../extras').Treat
const { cleanChallenges } = await import('../ownChallenges')
const { WORST_DOG } = await import('../dog/worstDog')
const { KEPT_BYTES, toBase64 } = await import('../keptDays')
const { dayNum, homeToday, tick, todayRows } = await import('./day')

/** 🐨 Home at its very most: a 20-emoji name (4 bytes each), every number at its top. */
const FULLEST_HOME: Home = {
  n: '🐨'.repeat(20),
  w: '9999999',
  l: 99_999,
  a: 36_524,
  d: '_'.repeat(66),
  o: '_'.repeat(11),
  t: Array.from({ length: MAX_LIST }, (_, i) => B64[50 + i] + '_').join(''),
  x: '56f',
  b: 'zzzzy',
}

const MADE = Date.UTC(2026, 10, 1)
const fullTreat = (i: number): Treat => ({
  id: `t${(MADE + i).toString(36)}ab${String(i % 100).padStart(2, '0')}`,
  text: 'x'.repeat(60),
  on: 'book',
  value: '0f8fad5b-d9cb-469f-a165-70867728950e',
  had: 9999,
})

describe('the home extras key (T-0247)', () => {
  it('cleans what is wrong and keeps what is right', () => {
    expect(cleanHome('x')).toBeUndefined()
    expect(cleanHome({})).toBeUndefined()
    expect(cleanHome({ n: '  Gumnut ', w: '2222131' })).toEqual({ n: 'Gumnut', w: '2222131' })
    expect(cleanHome({ n: 'x'.repeat(30) })!.n).toHaveLength(20)
    expect(cleanHome({ w: '22221310' })).toBeUndefined()
    expect(cleanHome({ l: -1 })).toBeUndefined()
    expect(cleanHome({ l: 100_000 })).toBeUndefined()
    // a list, done days and laundry only with their day
    expect(cleanHome({ t: 'AA', d: emptyDone(), x: '03A' })).toBeUndefined()
    expect(cleanHome({ a: 10, t: 'AAAA', x: '03A' })).toEqual({ a: 10, t: 'AA', x: '03A' })
    // wash days never Tuesday (1) or Friday (4), never the same day twice
    expect(cleanHome({ a: 10, x: '14A' })).toEqual({ a: 10 })
    expect(cleanHome({ a: 10, x: '33A' })).toEqual({ a: 10 })
    expect(cleanHome({ a: 10, d: 'short' })).toEqual({ a: 10 })
    expect(cleanHome({ b: '9vy' })).toEqual({ b: '9vy' })
    expect(cleanHome({ b: '9vx' })).toBeUndefined()
    // switched-off jobs keep even before she has started
    expect(cleanHome({ o: offString(new Set([3])) })).toEqual({ o: offString(new Set([3])) })
    expect(cleanHome({ o: 'A'.repeat(11) })).toBeUndefined()
  })

  it('encodes days ago exactly to 31, then in weeks', () => {
    for (const n of [0, 1, 17, 31]) expect(decAgo(encAgo(n))).toBe(n)
    expect(decAgo(encAgo(35))).toBe(35)
    expect(decAgo(encAgo(70))).toBe(70)
    expect(decAgo(encAgo(9999))).toBe(245)
    expect(decAgo('.')).toBeNull()
    expect([...offSet(offString(new Set([0, 5, 6, 61, 65])))]).toEqual([0, 5, 6, 61, 65])
  })

  it('rides in the extras entry and survives the challenges list being cleaned (as the server does)', () => {
    const [h] = tick(homeToday({ n: 'Gumnut', w: '2222131' }, dayNum('2026-12-19')), 0)
    const entry = extrasEntry({ home: h }, 2026)
    expect(extrasOf(cleanChallenges([entry])).home).toEqual(cleanHome(h))
    expect(cleanHome(h)).toEqual(h)
    expect(cleanExtras({ home: 'bad' }, 2026).home).toBeUndefined()
    expect(cleanHome(FULLEST_HOME)).toEqual(FULLEST_HOME)
    expect(listOf(FULLEST_HOME.t)).toHaveLength(MAX_LIST)
  })

  it('merges phone and computer: the later day wins, leaves never fewer, done on either device counts', () => {
    const sat = dayNum('2026-12-19')
    const base = homeToday({ n: 'Gumnut', w: '3333333' }, sat)
    const [p1] = tick(base, todayRows(base)[0].p)
    const [p2] = tick(base, todayRows(base)[1].p)
    const m = mergeHome(p1, p2)!
    expect(todayRows(m).filter((r) => r.ticked)).toHaveLength(2)
    expect(m.l).toBe(Math.max(p1.l!, p2.l!))
    expect(mergeHome(p1, p2)).toEqual(mergeHome(p2, p1))
    const sun = homeToday(p1, sat + 1)
    expect(mergeHome(p2, sun)!.a).toBe(sat + 1)
    expect(homeToSaveBack(p1, p1)).toBeUndefined()
    expect(homeToSaveBack(undefined, p1)).toEqual(p1)
  })
})

describe('🐨 Home fits in the extras entry (T-0247, D-0143: treats 10 → 7)', () => {
  it('at its very most is under 300 bytes', () => {
    const empty = byteSize(extrasEntry({ treatEvery: undefined }, 2026))
    const size = byteSize(extrasEntry({ home: FULLEST_HOME }, 2026)) - empty
    console.info(`Home at its most: ${size} bytes`)
    expect(size).toBeLessThan(300)
  })

  it('treats: no new one while 7 wait, but the ones she has (up to 10) are kept', () => {
    expect(MAX_TREATS).toBe(7)
    expect(TREATS_KEPT).toBe(10)
    const treats = Array.from({ length: 10 }, (_, i) => fullTreat(i))
    expect(extrasOf(cleanChallenges([{ id: 'extras', kind: 'extras', year: 2026, treats }])).treats).toHaveLength(10)
  })

  it('next to her other keys a year ahead (the T-0198 chain, 5048 B with 10 treats), with 7 treats it fits', () => {
    const empty = byteSize(extrasEntry({ treatEvery: undefined }, 2026))
    const home = byteSize(extrasEntry({ home: FULLEST_HOME }, 2026)) - empty
    // the chain's "others a year ahead" (bookPost/budget.test.ts, 4.2 kB) holds her treats at the
    // old cap of 10; three full treats fewer (a comma each) is the room Hanna made (D-0143)
    const freed = 3 * (byteSize(fullTreat(0)) + 1)
    const total = 5048 - freed + home
    console.info(`extras: others 5048 B - 3 treats ${freed} B + Home ${home} B = ${total} B of ${EXTRAS_BUDGET} B (${EXTRAS_BUDGET - total} B to spare)`)
    expect(total).toBeLessThan(EXTRAS_BUDGET)
  })

  it('D-0107’s worst case: 7 full treats, 10 kept years, practice, a full dog and Home at its most all stay, under 5 kB', () => {
    const full = toBase64(new Uint8Array(KEPT_BYTES).fill(255))
    const years = (from: number, n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [String(from + i), full]))
    const x: Extras = {
      treatEvery: 100,
      treatsFrom: MADE,
      treats: Array.from({ length: MAX_TREATS }, (_, i) => fullTreat(i)),
      keptDays: years(2017, 10),
      practice: years(2022, 5),
      dog: WORST_DOG,
      home: FULLEST_HOME,
    }
    const back = extrasOf(cleanChallenges([extrasEntry(x, 2026)]))
    expect(back.treats).toHaveLength(MAX_TREATS)
    expect(back.home).toEqual(FULLEST_HOME)
    const size = byteSize(extrasEntry(back, 2026))
    console.info(`extras worst case with 7 treats and Home: ${size} B of ${EXTRAS_BUDGET} B`)
    expect(size).toBeLessThan(EXTRAS_BUDGET)
  })
})
