import { describe, expect, it } from 'vitest'
import { FOLD, JUMP_SECONDS, SINK, flockLife, fold, jumpAt, lieAfter } from './flockMoves'
import type { SheepMove } from './flockMoves'
import { JUMP } from './flockSpots'

/** How the moving sheep move (T-0276 Design §5). */

const times = (to: number, step = 1 / 30) => Array.from({ length: Math.floor(to / step) + 1 }, (_, i) => i * step)

describe('the jump', () => {
  it('runs from left to right without going back or standing still, leaps once and lands where it stays', () => {
    const path = times(JUMP_SECONDS).map(jumpAt)
    expect(path[0].x).toBe(JUMP.from)
    expect(jumpAt(JUMP_SECONDS).x).toBe(JUMP.to)
    expect(jumpAt(JUMP_SECONDS).squash).toBeCloseTo(0)
    expect(Math.abs(jumpAt(JUMP_SECONDS).y)).toBeLessThan(0.01)
    // before it sets off and long after
    expect(jumpAt(-1).x).toBe(JUMP.from)
    expect(jumpAt(99).x).toBe(JUMP.to)
    for (let i = 1; i < path.length; i++) {
      const step = path[i].x - path[i - 1].x
      expect(step).toBeGreaterThanOrEqual(0)
      // no jerk: at 30 pictures a second it never skips more than 2.5 units along or 4.5 up
      expect(step).toBeLessThan(2.5)
      expect(Math.abs(path[i].y - path[i - 1].y)).toBeLessThan(4.5)
      expect(Math.abs(path[i].tip - path[i - 1].tip)).toBeLessThan(0.1)
    }
    expect(-Math.min(...path.map((p) => p.y))).toBeCloseTo(JUMP.up, 0)
    // its nose goes up on the way up and down on the way down
    expect(jumpAt(JUMP_SECONDS * 0.4).tip).toBeGreaterThan(0.05)
    expect(jumpAt(JUMP_SECONDS * 0.62).tip).toBeLessThan(-0.05)
  })
})

describe('the lullaby', () => {
  it('folds the front legs first, shuts the eyes when it lies and then lays its head down', () => {
    expect(fold(0)).toEqual({ front: 0, back: 0, sleep: 0, eyes: 0.5 })
    const half = fold(FOLD / 2)
    expect(half.front).toBeGreaterThan(half.back)
    expect(half.eyes).toBe(0.5)
    expect(fold(FOLD)).toEqual({ front: 1, back: 1, sleep: 0, eyes: 0 })
    expect(fold(FOLD + SINK)).toEqual({ front: 1, back: 1, sleep: 1, eyes: 0 })
  })

  it('lies them down one by one, and Stop gets them up in the time folding took', () => {
    expect([0, 1, 2].map((i) => lieAfter(i, 10, 60))).toEqual([0, 4.2, 8.4])
    const life = flockLife(2, () => 0.5)
    let out: SheepMove[] = []
    for (const t of times(6)) out = life.step(1 / 30, [{ grazes: true, asleep: t > 1 }, { grazes: false, asleep: false }])
    expect(out[0]).toMatchObject({ front: 1, back: 1, sleep: 1, eyes: 0, graze: 0 })
    expect(out[1]).toMatchObject({ front: 0, back: 0, sleep: 0 })
    for (const _ of times(FOLD)) out = life.step(1 / 30, [{ grazes: true, asleep: false }, { grazes: false, asleep: false }])
    expect(out[0]).toMatchObject({ front: 0, back: 0, sleep: 0, eyes: 0.5 })
  })
})

describe('standing about', () => {
  it('has one sheep at a time do something, 3 to 7 seconds apart, and never a jerk', () => {
    let seed = 7
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const life = flockLife(5, random)
    const flock = [true, false, false, true, false].map((grazes) => ({ grazes, asleep: false }))
    const seen = new Set<string>()
    const gaps: number[] = []
    let before: SheepMove[] | null = null
    let quiet = 0
    let was = false
    for (const _ of times(400)) {
      const moves = life.step(1 / 30, flock)
      const busy = moves.filter((m) => m.look !== 0 || m.ear !== 0 || m.eyes === 0)
      expect(busy.length).toBeLessThanOrEqual(1)
      if (life.busy) seen.add(life.busy.what)
      if (life.busy && !was && before) gaps.push(quiet)
      quiet = life.busy ? 0 : quiet + 1 / 30
      was = !!life.busy
      moves.forEach((m, i) => {
        if (!before) return
        expect(Math.abs(m.graze - before[i].graze)).toBeLessThan(0.08)
        expect(Math.abs(m.look - before[i].look)).toBeLessThan(0.06)
        expect(Math.abs(m.ear - before[i].ear)).toBeLessThan(0.2)
      })
      before = moves
    }
    expect([...seen].sort()).toEqual(['blink', 'ear', 'graze', 'look'])
    for (const gap of gaps.slice(1)) {
      expect(gap).toBeGreaterThan(2.9)
      expect(gap).toBeLessThan(7.2)
    }
  })

  it('leaves a sleeping flock alone: only breathing', () => {
    const life = flockLife(3)
    const flock = [0, 1, 2].map(() => ({ grazes: false, asleep: true }))
    for (const _ of times(4)) life.step(1 / 30, flock)
    const breaths = times(60).map(() => {
      expect(life.busy).toBeNull()
      const [m] = life.step(1 / 30, flock)
      expect(m).toMatchObject({ front: 1, back: 1, sleep: 1, eyes: 0, look: 0, ear: 0 })
      return m.breath
    })
    // sixty seconds, a breath in six
    expect(breaths.filter((b, i) => i && b > 0 && breaths[i - 1] <= 0).length).toBeGreaterThanOrEqual(9)
    expect(breaths.filter((b, i) => i && b > 0 && breaths[i - 1] <= 0).length).toBeLessThanOrEqual(11)
  })
})
