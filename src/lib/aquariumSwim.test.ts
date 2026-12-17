import { describe, expect, it } from 'vitest'
import { SWIM, chasing, swimStep, swimmersOf } from './aquariumSwim'
import type { Flake, SwimOptions } from './aquariumSwim'
import type { FishKind } from './aquarium'

const fish = (key: string, extra: Partial<{ kind: FishKind; sleepy: boolean; x: number; y: number; left: boolean; school: string; speed: number }> = {}) => ({
  key,
  kind: 'goldfish' as FishKind,
  sleepy: false,
  x: 50,
  y: 40,
  left: false,
  speed: 7,
  delay: -3,
  ...extra,
})

/** Runs the tank for `seconds` at 30 frames a second; returns every flake eaten. */
function run(sw: ReturnType<typeof swimmersOf>, seconds: number, flakes: Flake[] = [], onFrame?: () => void, opts: SwimOptions = {}): number[] {
  const eaten: number[] = []
  let left = [...flakes]
  for (let i = 0; i < seconds * 30; i++) {
    const e = swimStep(sw, left, 1 / 30, i / 30, 2, opts)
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

  it('swims a series as a little school: each fish along behind the one ahead of it (T-0224)', () => {
    const sw = swimmersOf([fish('a', { school: 'dragons' }), fish('b'), fish('c', { school: 'dragons' }), fish('d', { school: 'dragons' })])
    expect(sw[2].buddy).toBe(0)
    expect(sw[3].buddy).toBe(2)
    expect(sw[1].buddy).toBeUndefined()
    sw[2].x = 10
    sw[3].x = 20
    sw[0].x = 90
    // after a little while the school keeps together (apart from a moment when it turns at the glass)
    run(sw, 30)
    let together = 0
    let frames = 0
    run(sw, 120, [], () => {
      frames++
      if (Math.hypot((sw[0].x - sw[2].x) * 2, sw[0].y - sw[2].y) < 30 && Math.hypot((sw[2].x - sw[3].x) * 2, sw[2].y - sw[3].y) < 30) together++
    })
    expect(together / frames).toBeGreaterThan(0.85)
  })

  it('pairs fish without a school as playmates that now and then play chase (T-0224)', () => {
    const sw = swimmersOf([fish('a'), fish('b', { speed: 11 }), fish('c', { school: 's' }), fish('z', { sleepy: true })])
    expect(sw[0].pal).toBe(1)
    expect(sw[1].pal).toBe(0)
    expect(sw[2].pal).toBeUndefined()
    expect(sw[3].pal).toBeUndefined()
    // a chase comes now and then: a few seconds in every few minutes
    const times = Array.from({ length: 6000 }, (_, i) => i / 10)
    const on = times.filter((t) => chasing(sw[0], t)).length / times.length
    expect(on).toBeGreaterThan(0.03)
    expect(on).toBeLessThan(0.3)
    // during a chase the chaser comes close to its playmate
    const start = times.find((t) => chasing(sw[0], t))!
    sw[0].x = 10
    sw[1].x = 80
    let closest = 100
    for (let i = 0; i < 300; i++) {
      swimStep(sw, [], 1 / 30, start + i / 30)
      closest = Math.min(closest, Math.hypot((sw[0].x - sw[1].x) * 2, sw[0].y - sw[1].y))
    }
    expect(closest).toBeLessThan(20)
  })

  it('in the evening the fish rest by the plants and the night creatures roam the tank (T-0224)', () => {
    const sw = swimmersOf([fish('a', { x: 20, y: 20 }), fish('b', { x: 80, y: 30 }), fish('z', { sleepy: true, x: 50, y: 80 })])
    let highest = 100
    run(sw, 120, [], () => (highest = Math.min(highest, sw[2].y)), { night: true, plants: [30, 70] })
    for (const s of sw.slice(0, 2)) {
      expect(s.y).toBeGreaterThan(SWIM.rest - 6)
      expect(Math.min(Math.abs(s.x - 30), Math.abs(s.x - 70))).toBeLessThan(9)
    }
    // the night creature left the sand and drifted up into the tank
    expect(highest).toBeLessThan(SWIM.sleepyTop - 10)
    // food still wakes a resting fish
    const eaten = run(sw, 20, [{ id: 7, x: 30, y: 50 }], undefined, { night: true, plants: [30, 70] })
    expect(eaten).toEqual([7])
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
