import { describe, expect, it } from 'vitest'
import type { Sheep } from '../garden/sheep'
import { INSTRUMENT_ART } from '../music/instrumentArt'
import { NIGHT_INSTRUMENTS } from '../music/nightStage'
import { JUMP, MOVERS, flockSpots, instrumentSpots, moversOf, nightHill, placeFlock } from './flockSpots'

/** The flock's places on the night hill (T-0276 Design §5). */

const PAGES = [
  ['the phone', { w: 360, h: 560 }],
  ['the computer', { w: 800, h: 430 }],
] as const
const SHARES = [
  ['the square picture', { w: 540, h: 540, skyPart: 0.54, foot: 52 }, 24],
  ['the tall picture', { w: 540, h: 960, skyPart: 0.74, foot: 52 }, 20],
] as const
/** a quilt in January, in the middle of the year and in December */
const SQUARES = [0, 5, 11]
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
const flockOf = (n: number): Sheep[] => upTo(n).map((d) => ({ day: `2026-12-${String(d).padStart(2, '0')}`, kind: 'white' }))

const cases = [
  ...PAGES.flatMap(([name, size]) => SQUARES.map((squares) => ({ name, most: 31, hill: nightHill({ ...size, squares }), squares }))),
  ...SHARES.flatMap(([name, size, most]) => SQUARES.map((squares) => ({ name, most, hill: nightHill({ ...size, squares }), squares }))),
]

describe('the night instruments on their stage (T-0315)', () => {
  const wide = Math.max(...NIGHT_INSTRUMENTS.map((i) => INSTRUMENT_ART.night[i.id].box[2]))
  it.each([PAGES[0], ['the tall picture', SHARES[1][1]] as const])('on %s none stands in front of the next in its row, all inside the shell', (_, size) => {
    const hill = nightHill({ ...size, squares: 11 })
    for (const n of upTo(12)) {
      const spots = instrumentSpots(hill, n)
      expect(spots).toHaveLength(n)
      spots.forEach((s, i) => {
        const next = spots[i + 1]
        if (next?.y === s.y) expect(next.x - s.x, `${n}: ${i}`).toBeGreaterThan(wide * s.scale * 0.92)
        expect(Math.abs(s.x - hill.stage.x)).toBeLessThanOrEqual(hill.stage.w / 2)
      })
    }
  })
  it('up to eight, and on a computer, they stand where they always did', () => {
    const [phone, computer] = PAGES.map(([, size]) => nightHill({ ...size, squares: 11 }))
    const of = (h: typeof phone, n: number) => instrumentSpots(h, n).map((s) => [Math.round(s.x - h.stage.x), Math.round(s.y - h.stage.y), s.scale])
    expect(of(phone, 6)).toEqual([[-31, -10, 0.68], [31, -10, 0.68], [-45, 2, 0.85], [-15, 2, 0.85], [15, 2, 0.85], [45, 2, 0.85]])
    expect(of(computer, 8).slice(0, 3)).toEqual([[-58, -10, 1], [58, -10, 1], [-84, 2, 1.25]])
  })
  it('the shell is whole in every picture', () => {
    for (const [, size] of [...PAGES, ...SHARES].filter(([name]) => name !== 'the phone')) {
      const { stage, W } = nightHill({ ...size, squares: 11 })
      // its rim reaches 7% past the stage
      expect(stage.x + (stage.w / 2) * 1.07).toBeLessThanOrEqual(W)
    }
  })
})

describe('the flock on the night hill', () => {
  it.each(cases)('finds everybody a place on $name with $squares squares, clear of the dog, the stage and the fence', ({ hill, most }) => {
    const { quilt, fence, stage } = hill
    for (const n of upTo(most)) {
      const { spots } = flockSpots(hill, n)
      expect(spots, `${n} sheep`).toHaveLength(n)
      for (const { x, y, w } of spots) {
        const [l, r, top] = [x - w / 2, x + w / 2, y - 0.8 * w]
        expect(l).toBeGreaterThanOrEqual(0)
        expect(r).toBeLessThanOrEqual(hill.W)
        expect(y).toBeLessThanOrEqual(hill.H - hill.foot + 5)
        // it stands on the hill, not in the sky
        expect(y).toBeGreaterThan(hill.ground(x) + 15)
        // the dog lies in the middle of the quilt
        if (l < quilt.x + quilt.box.w - 4) expect(top).toBeGreaterThan(quilt.y + quilt.squash * quilt.box.h * 0.62)
        if (l < fence.x + 16 * fence.scale) expect(y - 0.1 * w).toBeGreaterThan(fence.y - 4)
        // the platform with the instruments
        if (r > stage.x - stage.w / 2) expect(top).toBeGreaterThan(stage.y)
      }
    }
  })

  it.each(PAGES)('is as big as the design says on %s, and bigger the closer', (_, size) => {
    const hill = nightHill({ ...size, squares: 11 })
    const phone = size.w < size.h
    expect(flockSpots(hill, 8).w0).toBe(phone ? 50 : 62)
    expect(flockSpots(hill, 31).w0).toBeGreaterThanOrEqual(phone ? 32 : 42)
    const { spots } = flockSpots(hill, 31)
    spots.forEach((s, i) => i && expect(s.w).toBeGreaterThanOrEqual(spots[i - 1].w))
  })

  it.each(PAGES)('leaves every sheep a place of its own to tap on %s', (_, size) => {
    for (const n of upTo(31)) {
      const { spots } = flockSpots(nightHill({ ...size, squares: 11 }), n)
      spots.forEach((s, i) => {
        // the front one wins, and each takes the tap as wide as itself (`SheepTap`)
        const over = spots.slice(i + 1)
        const steps = upTo(39).map((k) => k / 40)
        const mine = steps.flatMap((a) => steps.map((b) => [s.x + (a - 0.5) * s.w, s.y - b * 0.85 * s.w])).filter(([x, y]) => !over.some((o) => Math.abs(x - o.x) <= o.w / 2 && y <= o.y && y >= o.y - 0.85 * o.w))
        expect(mine.length / steps.length ** 2, `sheep ${i + 1} of ${n}`).toBeGreaterThan(0.1)
      })
    }
  })

  it('spreads a full month over the lower hill on a computer', () => {
    const { spots } = flockSpots(nightHill({ ...PAGES[1][1], squares: 11 }), 28)
    const ys = [...new Set(spots.map((s) => Math.round(s.y / 12)))]
    expect(ys.length).toBeGreaterThan(2)
    expect(Math.max(...spots.map((s) => s.y))).toBeGreaterThan(400)
  })

  it('moves nobody when the newest jumps: its place stays empty and nobody stands where it lands', () => {
    for (const [, size] of PAGES)
      for (const n of upTo(31)) {
        const hill = nightHill({ ...size, squares: 11 })
        const still = placeFlock(hill, flockOf(n))
        const jump = placeFlock(hill, flockOf(n), true)
        expect(still.jumper).toBeNull()
        expect(jump.flock).toEqual(still.flock.slice(0, -1))
        expect(jump.jumper?.sheep).toEqual(still.flock.at(-1)!.sheep)
        const lands = hill.fence.x + JUMP.to + jump.jumper!.w / 2
        for (const s of jump.flock) if (s.y - 0.1 * s.w < hill.fence.y - 4) expect(s.x - s.w / 2).toBeGreaterThanOrEqual(lands)
      }
  })

  it('lets at most five move, the ones at the front, painted from back to front', () => {
    const hill = nightHill({ w: 360, h: 560, squares: 11 })
    for (const n of [0, 1, 4, 5, 6, 31])
      for (const jumping of [false, true]) {
        const placed = placeFlock(hill, flockOf(n), jumping)
        const movers = moversOf(placed)
        expect(movers).toHaveLength(Math.min(MOVERS, n))
        expect(movers.map((m) => m.y)).toEqual(movers.map((m) => m.y).sort((a, b) => a - b))
        expect(movers.includes(placed.jumper!)).toBe(jumping && n > 0)
        const others = placed.flock.filter((s) => !movers.includes(s))
        for (const o of others) expect(o.y).toBeLessThanOrEqual(Math.max(...placed.flock.map((s) => s.y)))
        expect(others).toEqual(placed.flock.slice(0, others.length))
      }
  })
})
