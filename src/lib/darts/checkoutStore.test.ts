import { describe, expect, it } from 'vitest'
import { allRoutes, routeKey, tableKey } from './checkoutPuzzle'
import type { PuzzleDart } from './checkoutPuzzle'
import {
  ROUTES_BUDGET,
  checkoutToSaveBack,
  cleanCheckout,
  hinted,
  logOf,
  mergeCheckout,
  played,
  routeCode,
  routeFromCode,
  routesOf,
  solved,
  viewOf,
  withView,
} from './checkoutStore'
import { byteSize, cleanExtras, extrasEntry, extrasOf } from '../extras'

const T20: PuzzleDart = { ring: 'T', n: 20 }
const D20: PuzzleDart = { ring: 'D', n: 20 }
const S20: PuzzleDart = { ring: 'S', n: 20 }

/** The checkout puzzle synced across her devices (Hanna, 3 December 2026). */
describe('the synced checkout record', () => {
  it('route keys survive the one-character-per-dart code, for every route of a few numbers', () => {
    for (const n of [2, 40, 50, 100, 121, 170]) for (const k of allRoutes(n)) expect(routeFromCode(routeCode(k))).toBe(k)
    expect(routeCode('nonsense')).toBe('')
    expect(routeFromCode('!!')).toBe('')
  })

  it('marks: played, solved with or without a hint, and a hint after solving changes nothing', () => {
    let r = played(undefined, '2026-12-01')
    r = solved(r, '2026-12-02', 100, [T20, D20])
    r = hinted(r, '2026-12-02') // after solving: stays a no-hint solve
    r = hinted(r, '2026-12-03')
    r = solved(r, '2026-12-03', 60, [S20, D20])
    expect(logOf(r)).toEqual({ '2026-12-01': 'x', '2026-12-02': 'n', '2026-12-03': 'h' })
  })

  it('two devices merge: days are only added, a hint on either device counts, routes join', () => {
    const phone = solved(hinted(undefined, '2026-12-03'), '2026-12-03', 100, [T20, D20])
    const laptop = solved(solved(undefined, '2026-12-03', 100, [T20, D20]), '2026-12-02', 60, [S20, D20])
    const both = mergeCheckout(laptop, phone)
    expect(logOf(both)).toEqual({ '2026-12-02': 'n', '2026-12-03': 'h' })
    expect(mergeCheckout(phone, laptop)).toEqual(both)
    expect(routesOf(both)['100']).toEqual([routeKey([T20, D20])])
    expect(routesOf(both)['60']).toEqual([routeKey([S20, D20])])
  })

  it('a second solve of a number remembers a new way, and the table route then counts as used', () => {
    const first = solved(undefined, '2026-12-01', 100, [T20, D20])
    expect(routesOf(first)['100']).toEqual([tableKey('T20 D20')])
    const again = solved(first, '2026-12-05', 100, [{ bull: 50 }, { bull: 50 }])
    expect(routesOf(again)['100']).toEqual([tableKey('T20 D20'), routeKey([{ bull: 50 }, { bull: 50 }])])
  })

  it('the view is a setting: the last choice wins; thrown so far is the default', () => {
    expect(viewOf(undefined)).toBe('thrown')
    const r = withView(played(undefined, '2026-12-01'), 'left')
    expect(viewOf(r)).toBe('left')
    expect(viewOf(withView(r, 'thrown'))).toBe('thrown')
    expect(viewOf(mergeCheckout(r, withView(r, 'off')))).toBe('off')
  })

  it('routes stay under their budget, the oldest numbers going first', () => {
    let r = undefined as ReturnType<typeof solved>
    for (let n = 2; n <= 170; n++) {
      const way = allRoutes(n)[0]
      if (!way) continue
      r = solved(r, '2026-12-01', n, way.replace('|', '').trim().split(/\s+/).map((l) => (l === 'Bull' ? { bull: 50 } : l === '25' ? { bull: 25 } : /^[TD]/.test(l) ? { ring: l[0] as 'T' | 'D', n: Number(l.slice(1)) } : { ring: 'S', n: Number(l) })) as PuzzleDart[])
    }
    expect(r!.r!.length).toBeLessThanOrEqual(ROUTES_BUDGET)
    expect(routesOf(r)['170']).toBeTruthy()
    expect(routesOf(r)['2']).toBeUndefined()
  })

  it('odd saved values are cleaned away; nothing left is nothing', () => {
    expect(cleanCheckout(null)).toBeUndefined()
    expect(cleanCheckout({ p: { '2026': 'bad' }, r: 'x:y', v: 'q' })).toBeUndefined()
    expect(cleanCheckout({ v: 'o', junk: 1 })).toEqual({ v: 'o' })
  })

  it('save back only when this device knows more than the server', () => {
    const server = solved(undefined, '2026-12-01', 100, [T20, D20])
    expect(checkoutToSaveBack(server, server)).toBeUndefined()
    const here = played(server, '2026-12-02')
    expect(logOf(checkoutToSaveBack(server, here))).toEqual({ '2026-12-01': 'n', '2026-12-02': 'x' })
  })

  it('rides in the extras entry, round trip, a whole year of puzzles well under 1.2 kB', () => {
    let r = undefined as ReturnType<typeof solved>
    for (let d = 0; d < 365; d++) {
      const day = new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10)
      r = d % 3 ? solved(hinted(r, day), day, 100, [T20, D20]) : solved(r, day, 60, [S20, D20])
    }
    r = withView(r, 'left')
    const entry = extrasEntry({ checkout: r }, 2026)
    expect(byteSize(entry.checkout)).toBeLessThan(1200)
    const back = cleanExtras(JSON.parse(JSON.stringify(entry)), 2026)
    expect(back.checkout).toEqual(r)
    expect(extrasOf([entry]).checkout).toEqual(r)
  })
})
