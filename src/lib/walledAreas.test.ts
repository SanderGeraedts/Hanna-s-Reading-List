import { describe, expect, it } from 'vitest'
import { PREDICT_BUDGET } from './darts/predict'
import { ROOM_BUDGET } from './gamesRoom'
import {
  AREAS, GATE, GROWN, MAX_AREA, PLACE_BUDGET, WALLED_BUDGET, boardCells, cleanWalled, fromOld, grownId, growTogether, layTogether, mergeWalled, moveOnBoard, moveThing, newWalled,
  newId, nextGate, openNext, placeThing, thingsIn, thingsOf, walledBytes,
} from './walledAreas'
import type { AreaId, Played, Walled } from './walledAreas'
import { CELLS, CHAINS, EMPTY_GRID, cellsOf, cleanGarden, isCode, packetsEarned, readPlaced } from './walledGarden'
import type { Garden } from './walledGarden'

/** The walled garden with areas: what is saved and how copies come together (T-0301, D-0173). Made-up gardens only. */

const NOW = Date.UTC(2026, 11, 31, 12)
const TOPS = ['b1', 'e2', 's4', 't4', 'f5']
const oldGarden = (n: number, s = NOW - 5000): Garden => ({ s, o: 26, g: `f0f0b1${'--'.repeat(CELLS - 5)}e2t3`, p: Array.from({ length: n }, (_, i) => `${TOPS[i % 5]}@${(i * 37) % 101},${(i * 61) % 101}`) })
const ok = (p: Played): Walled => {
  if (typeof p === 'string') throw new Error(p)
  return p
}
/** A garden with this many things in an area, placed by the new version. */
const filled = (n: number, area: AreaId = 'w', code = 'b1', w = newWalled()): Walled => {
  for (let i = 0; i < n; i++) w = { ...w, t: { ...w.t, [`n0mx0000${String(i).padStart(3, '0')}${area}`]: `0mx00000.${code}${area}1e1e` } }
  return cleanWalled(w)!
}

describe('the move from the old garden', () => {
  it.each([0, 14, 16, 60])('keeps all %i things, each on its spot, with the board and the opened packets', (n) => {
    const old = oldGarden(n)
    const was = JSON.stringify(old)
    const w = layTogether(undefined, old)
    const spots = (list: { code: string; x: number; y: number }[]) => list.map((t) => `${t.code}@${t.x},${t.y}`).sort()
    expect(spots(thingsOf(w))).toEqual(spots(old.p.map((p) => readPlaced(p)!)))
    expect(thingsOf(w).every((t) => t.area === 'w')).toBe(true)
    expect(w.b).toEqual({ n: 0, o: 26, s: old.s, g: old.g })
    // a garden fuller than a gate asks for gets the orchard straight away, and only that
    expect(w.a).toBe(n >= GATE ? 2 : 1)
    expect(JSON.stringify(old)).toBe(was)
    // twice, or on two devices
    expect(layTogether(w, old)).toEqual(w)
    expect(mergeWalled(w, layTogether(undefined, old))).toEqual(w)
    expect(cleanWalled(JSON.parse(JSON.stringify(w)))).toEqual(w)
  })

  it('an empty or unreadable old garden is an empty new one', () => {
    for (const old of [undefined, { s: 0, o: 0, g: EMPTY_GRID, p: [] }, 'x' as unknown as Garden]) expect(layTogether(undefined, old)).toEqual(newWalled())
  })

  it('what an older version does later: placed there it is added once; its move doesn’t beat a newer one; emptied it takes nothing', () => {
    const old = oldGarden(3)
    let w = layTogether(undefined, old)
    const id = '00b1'
    w = ok(moveThing(w, id, 'w', 11, 12, NOW))
    const later = { ...old, s: NOW + 9e6, p: ['b1@90,90', ...old.p.slice(1), 'e2@5,6'] }
    const w2 = layTogether(w, later)
    expect(thingsOf(w2)).toHaveLength(4)
    expect(thingsOf(w2).find((t) => t.id === id)).toMatchObject({ x: 11, y: 12 })
    expect(layTogether(w2, later)).toEqual(w2)
    for (const less of [undefined, { ...old, s: NOW + 9e9, p: [] }, oldGarden(1, 5)]) expect(thingsOf(layTogether(w2, less))).toEqual(thingsOf(w2))
  })

  it('a thing that was grown on doesn’t come back from the old garden', () => {
    const old = { ...oldGarden(0), p: ['b1@10,10', 'b1@50,50'] }
    const w = ok(growTogether(layTogether(undefined, old), { id: '00b1' }, '01b1', NOW))
    expect(thingsOf(layTogether(w, { ...old, s: NOW + 9e6 }))).toEqual([{ id: 'g00b1+01b1', code: 'b2', area: 'w', x: 50, y: 50 }])
  })

  it('once played in the new version, no board of the old key comes back over it', () => {
    const w = ok(moveOnBoard(layTogether(undefined, oldGarden(0)), 0, 1, 'f0', NOW))
    expect(boardCells(w)[1]).toBe('f1')
    expect(layTogether(w, { ...oldGarden(0), s: NOW + 9e9, o: 99 }).b).toEqual(w.b)
  })
})

describe('merging', () => {
  it('gives the same in any order, and twice is the same as once', () => {
    let seed = 7
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const ids = ['a', 'b', 'c', 'ga+b', 'ga+c']
    const make = (): Walled =>
      cleanWalled({
        a: 1 + Math.floor(r() * 4),
        b: { n: r() < 0.5 ? 1 : 0, o: Math.floor(r() * 3), s: Math.floor(r() * 3), g: `${r() < 0.5 ? 'f0' : 's0'}${'--'.repeat(CELLS - 1)}` },
        t: Object.fromEntries(ids.filter(() => r() < 0.6).map((id) => [id, r() < 0.1 ? 'something new' : `${r() < 0.5 ? 'o' : ''}0000000${Math.floor(r() * 4)}.b1w0${Math.floor(r() * 9)}00`])),
      })!
    for (let i = 0; i < 5000; i++) {
      const [a, b, c] = [make(), make(), make()]
      expect(mergeWalled(a, b)).toEqual(mergeWalled(b, a))
      expect(mergeWalled(mergeWalled(a, b), c)).toEqual(mergeWalled(a, mergeWalled(b, c)))
      expect(mergeWalled(a, a)).toEqual(a)
    }
  })

  it('two devices that grow one hive with different twins keep both bee houses', () => {
    const w = layTogether(undefined, { ...oldGarden(0), p: ['b1@1,1', 'b1@50,50', 'b1@90,90'] })
    const [phone, computer] = [ok(growTogether(w, { id: '00b1' }, '01b1', NOW)), ok(growTogether(w, { id: '00b1' }, '02b1', NOW))]
    expect(thingsOf(mergeWalled(phone, computer)).map((t) => t.code)).toEqual(['b2', 'b2'])
  })

  it('a stamp that begins with an o (from July 2029) is not taken for one of the old key', () => {
    const late = Date.UTC(2031, 0, 1)
    expect(late.toString(36)[0]).toBe('o')
    const w = ok(moveThing(layTogether(undefined, oldGarden(1)), '00b1', 'w', 1, 2, late))
    const again = ok(moveThing(w, '00b1', 'w', 3, 4, late + 1000))
    expect(thingsOf(mergeWalled(again, w))[0]).toMatchObject({ x: 3, y: 4 })
    expect(thingsOf(layTogether(again, { ...oldGarden(1), s: late + 9e6 }))[0]).toMatchObject({ x: 3, y: 4 })
  })
})

describe('gates', () => {
  it('the next one opens at 15 things in the newest area, one after the other', () => {
    let w = filled(14)
    expect(nextGate(w)).toMatchObject({ more: 1, area: { name: 'Orchard' }, newest: { name: 'Walled garden' } })
    w = ok(placeThing({ ...w, b: { ...w.b, g: 'e2' + '--'.repeat(29) } }, 0, 'e2', 'w', 5, 5, NOW))
    expect(w.a).toBe(2)
    expect(nextGate(w)).toMatchObject({ more: 15, area: { name: 'Pond' } })
    // more in an older area opens nothing
    expect(layTogether(filled(30, 'w', 'b1', w), undefined).a).toBe(2)
    expect(layTogether(filled(15, 'o', 'b1', w), undefined).a).toBe(3)
    expect(nextGate({ ...w, a: 4 })).toBeNull()
  })

  it('an open gate stays open after growing and moving below 15, and on the other device', () => {
    let w = layTogether(filled(15), undefined)
    const other = layTogether(undefined, undefined)
    const ids = Object.keys(w.t)
    w = ok(growTogether(w, { id: ids[0] }, ids[1], NOW))
    w = ok(moveThing(w, ids[2], 'o', 5, 5, NOW))
    expect(thingsIn(w, 'w')).toHaveLength(13)
    expect(w.a).toBe(2)
    expect(layTogether(w, undefined)).toEqual(w)
    expect(layTogether(other, undefined, w).a).toBe(2)
    expect(layTogether(w, undefined, other).a).toBe(2)
  })
})

describe('playing', () => {
  const w = layTogether(undefined, oldGarden(4))
  it('places from the board, and what is on the board is what is gone from it', () => {
    const next = ok(placeThing(w, 2, 'b1', 'w', 33, 44, NOW))
    expect(boardCells(next)[2]).toBeNull()
    expect(next.b.n).toBe(1)
    expect(thingsOf(next).filter((t) => t.x === 33 && t.y === 44)).toHaveLength(1)
    expect(thingsOf(next)).toHaveLength(5)
    expect(placeThing(next, 2, 'b1', 'w', 33, 44, NOW)).toBe('gone')
    expect(placeThing(w, 0, 'f0', 'w', 1, 1, NOW)).toBe('gone')
  })

  it('every finished thing of a chain grows on, where the second stands, and no further', () => {
    expect(Object.keys(GROWN).sort()).toEqual(CHAINS.map((c) => `${c.id}${c.levels.length - 1}`).sort())
    for (const code of Object.keys(GROWN)) {
      const g = layTogether(undefined, { ...oldGarden(0), p: [`${code}@10,20`, `${code}@30,40`, 'x'] })
      const next = ok(growTogether(g, { id: `00${code}` }, `01${code}`, NOW))
      expect(thingsOf(next)).toEqual([{ id: `g00${code}+01${code}`, code: GROWN[code].code, area: 'w', x: 30, y: 40 }])
      expect(isCode(GROWN[code].code)).toBe(false)
      expect(growTogether(next, { id: `g00${code}+01${code}` }, `g00${code}+01${code}`, NOW)).toBe('gone')
    }
    expect(growTogether(w, { id: '00b1' }, '01e2', NOW)).toBe('gone')
  })

  it('what was used up is gone, whatever letters are in its id', () => {
    const r = '0mx00000.b1w1e1e'
    for (const id of ['ngmxg0g0ggg', 'n0mx000000g', 'g']) {
      const g = cleanWalled({ a: 1, b: {}, t: { [id]: r, zg: r } })!
      expect(Object.keys(ok(growTogether(g, { id }, 'zg', NOW)).t)).toEqual([grownId(id, 'zg')])
    }
  })

  it('one from the board grows with its twin in the garden in one go', () => {
    const next = ok(growTogether(w, { id: newId(NOW), cell: 2 }, '00b1', NOW))
    expect(boardCells(next)[2]).toBeNull()
    expect(thingsOf(next).map((t) => t.code).sort()).toEqual(['b2', 'e2', 's4', 't4'])
  })

  it('a packet opens once', () => {
    const earned = packetsEarned(Array.from({ length: 30 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`), [])
    const e = newWalled()
    const one = ok(openNext(e, earned, 0, NOW))
    expect(one.b.o).toBe(1)
    expect(openNext(one, earned, 0, NOW)).toBe('gone')
    expect(openNext(one, earned.slice(0, 1), 1, NOW)).toBe('gone')
  })

  it('a change is always later than what it changes, also with a clock that is behind', () => {
    const a = ok(moveThing(w, '00b1', 'w', 1, 1, NOW))
    const b = ok(moveThing(a, '00b1', 'w', 2, 2, NOW - 9e6))
    expect(thingsOf(mergeWalled(a, b))[0]).toMatchObject({ x: 2, y: 2 })
  })
})

describe('limits and what it doesn’t know', () => {
  it('the 61st thing in an area is refused, placed or moved; a fuller area out of a merge is kept', () => {
    const full = { ...filled(MAX_AREA), a: 2, b: { ...newWalled().b, g: 'b1' + '--'.repeat(29) } }
    expect(placeThing(full, 0, 'b1', 'w', 1, 1, NOW)).toBe('full')
    const orchard = ok(placeThing(full, 0, 'b1', 'o', 1, 1, NOW))
    expect(thingsIn(orchard, 'o')).toHaveLength(1)
    const there = thingsIn(orchard, 'o')[0].id
    expect(moveThing(orchard, there, 'w', 1, 1, NOW)).toBe('full')
    // within its own full area a thing moves as always
    expect(typeof moveThing(orchard, Object.keys(full.t)[0], 'w', 9, 9, NOW)).toBe('object')
    const over = mergeWalled(full, layTogether(undefined, oldGarden(60)))
    expect(thingsIn(over, 'w')).toHaveLength(120)
    expect(cleanWalled(JSON.parse(JSON.stringify(over)))).toEqual(over)
  })

  it('no placing above 16 kB, and nothing is cut', () => {
    const big: Walled = { ...newWalled(), b: { ...newWalled().b, g: 'b1' + '--'.repeat(29) }, t: Object.fromEntries(Array.from({ length: 230 }, (_, i) => [`z${i}`, 'x'.repeat(60)])) }
    expect(walledBytes(big)).toBeGreaterThan(PLACE_BUDGET)
    expect(placeThing(big, 0, 'b1', 'w', 1, 1, NOW)).toBe('big')
    expect(Object.keys(cleanWalled(big)!.t)).toHaveLength(230)
  })

  it('240 things, all grown, fit; and the whole games field stays under 64 kB with every game at its largest', () => {
    let w = { ...newWalled(), a: 4 }
    for (const { id } of AREAS)
      for (let i = 0; i < MAX_AREA; i++) {
        const [x, y] = [0, 1].map((k) => `n0mx000${id}${String(i).padStart(2, '0')}${k}0`)
        w = { ...w, t: { ...w.t, [x]: `0mx00000.b1${id}1e1e`, [y]: `0mx00000.b1${id}1e1e` } }
        w = ok(growTogether(w, { id: x }, y, NOW))
      }
    expect(thingsOf(w)).toHaveLength(240)
    expect(walledBytes(w)).toBeLessThan(PLACE_BUDGET)
    expect(PREDICT_BUDGET + ROOM_BUDGET + WALLED_BUDGET + 100).toBeLessThan(64 * 1024)
  })

  it('a record, a code or a board cell of a later version comes back unchanged, also after playing', () => {
    const t = { later: '~?new form', n1: '0mx00000.z9w0101', n2: '0mx00000.b1q0101' }
    const w = cleanWalled({ a: 6, b: { n: 1, o: 1, s: 1, g: 'b1z9' + '--'.repeat(28) + 'f0' }, t })!
    expect(w.a).toBe(6)
    expect(w.t).toEqual(t)
    expect(thingsOf(w)).toEqual([])
    const next = ok(placeThing(ok(moveOnBoard(w, 0, 5, 'b1', NOW)), 5, 'b1', 'w', 1, 1, NOW))
    expect(next.t).toMatchObject(t)
    expect(next.b.g).toBe('--z9' + '--'.repeat(28) + 'f0')
    expect(mergeWalled(next, newWalled())).toEqual(next)
  })

  it('nonsense is no garden', () => {
    for (const x of [null, undefined, 3, 'x', []]) expect(cleanWalled(x)).toBeUndefined()
    expect(cleanWalled({ a: -4, b: { n: 7, o: 'x', s: NaN, g: '<b>' }, t: { ok: 5, 'b d': 'x', long: 'x'.repeat(61) } })).toEqual(newWalled())
  })

  it('today’s cleaner of the old key still reads what an older version wrote, as before', () => {
    const old = oldGarden(60)
    expect(cleanGarden(old)).toEqual(old)
    expect(cellsOf(old)[0]).toBe('f0')
    expect(fromOld(old).b.g).toBe(old.g)
  })
})
