import { describe, expect, it } from 'vitest'
import { SWIM, swimStep, swimmersOf } from './aquariumSwim'
import type { Flake } from './aquariumSwim'
import type { FishKind } from './aquarium'

const fish = (key: string, extra: Partial<{ kind: FishKind; sleepy: boolean; x: number; y: number; left: boolean }> = {}) => ({
  key,
  kind: 'minnow' as FishKind,
  sleepy: false,
  x: 50,
  y: 40,
  left: false,
  speed: 7,
  delay: -3,
  ...extra,
})

/** Runs the tank for `seconds` at 30 frames a second; returns every flake eaten. */
function run(sw: ReturnType<typeof swimmersOf>, seconds: number, flakes: Flake[] = [], onFrame?: () => void): number[] {
  const eaten: number[] = []
  let left = [...flakes]
  for (let i = 0; i < seconds * 30; i++) {
    const e = swimStep(sw, left, 1 / 30, i / 30)
    eaten.push(...e)
    left = left.filter((f) => !e.includes(f.id))
    onFrame?.()
  }
  return eaten
}

describe('the fish swim calmly across the tank (T-0185)', () => {
  it('swims across the whole tank and turns at the glass, facing the way it swims', () => {
    const sw = swimmersOf([fish('a', { x: 80 })])
    const dirs = new Set<number>()
    let minX = 100
    let maxX = 0
    run(sw, 90, [], () => {
      dirs.add(sw[0].dir)
      minX = Math.min(minX, sw[0].x)
      maxX = Math.max(maxX, sw[0].x)
    })
    expect(dirs).toEqual(new Set([1, -1]))
    expect(maxX).toBe(SWIM.right)
    expect(minX).toBe(SWIM.left)
  })

  it('swims slowly: no more than a tenth of the tank in a second', () => {
    const sw = swimmersOf([fish('a', { x: 30 })])
    run(sw, 1)
    expect(Math.abs(sw[0].x - 30)).toBeLessThan(10)
  })

  it('keeps a sleepy fish near the sand, slower than the others', () => {
    const sw = swimmersOf([fish('z', { sleepy: true, y: 78 }), fish('a')])
    expect(sw[0].speed).toBeLessThan(sw[1].speed)
    run(sw, 60, [], () => {
      expect(sw[0].y).toBeGreaterThanOrEqual(SWIM.sleepyTop - 0.01)
      expect(sw[0].y).toBeLessThanOrEqual(SWIM.sleepyBottom + 0.01)
    })
  })

  it('pairs a fish with an earlier one of its kind, now and then swimming along', () => {
    const sw = swimmersOf([fish('a', { kind: 'goldfish' }), fish('b', { kind: 'minnow' }), fish('c', { kind: 'goldfish' })])
    expect(sw[2].buddy).toBe(0)
    expect(sw[1].buddy).toBeUndefined()
    // over a few minutes the pair comes close together at some point
    sw[2].x = 10
    sw[0].x = 90
    let closest = 100
    run(sw, 240, [], () => (closest = Math.min(closest, Math.hypot(sw[0].x - sw[2].x, sw[0].y - sw[2].y))))
    expect(closest).toBeLessThan(15)
  })

  it('swims to food flakes nearby and eats them; a sleepy fish keeps dozing', () => {
    const sw = swimmersOf([fish('a', { x: 30, y: 30 }), fish('z', { sleepy: true, x: 40, y: 80 })])
    const flakes = [
      { id: 1, x: 45, y: 35 },
      { id: 2, x: 48, y: 40 },
    ]
    const zBefore = sw[1].y
    const eaten = run(sw, 20, flakes)
    expect(eaten.sort()).toEqual([1, 2])
    expect(Math.abs(sw[1].y - zBefore)).toBeLessThan(6)
  })

  it('a tapped fish waits where it is', () => {
    const sw = swimmersOf([fish('a', { x: 30, y: 30 })])
    sw[0].hold = true
    run(sw, 5, [{ id: 1, x: 35, y: 30 }])
    expect([sw[0].x, sw[0].y]).toEqual([30, 30])
  })

  it('leaves food far away alone', () => {
    const sw = swimmersOf([fish('a', { x: 10, y: 15 })])
    sw[0].dir = -1
    // far right and low: out of reach for the first second
    expect(swimStep(sw, [{ id: 1, x: 94, y: 65 }], 1 / 30, 0)).toEqual([])
    expect(sw[0].dir).toBe(-1)
  })
})
