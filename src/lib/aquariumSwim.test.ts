import { describe, expect, it } from 'vitest'
import { LOOKERS, SWIM, bookPlace, chasing, lookersOf, postOf, settle, stayClear, swimStep, swimmersOf, toyScale } from './aquariumSwim'
import type { Flake, SwimOptions } from './aquariumSwim'
import { FISH_NAMES } from './aquarium'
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

  it('turns in time to stay whole on a phone, a big one or a long tail sooner; on a computer where it always did (T-0315)', () => {
    // a phone's tank is 374 px wide and 640 high, a fish of size 1 about 50 px
    for (const [w, h, px] of [[374, 640, 50], [1098, 520, 66]]) {
      const wide = (px / h) * 100
      const big = { ...fish('big', { x: 90 }), size: 1.25 }
      const long = { ...fish('long', { x: 10, y: 60, left: true, kind: 'betta' }), size: 1.2 }
      const school = [1, 2, 3].map((i) => ({ ...fish(`s${i}`, { x: 88 + i * 3, y: 25, school: 'tide' }), size: 1 }))
      const sw = swimmersOf([big, long, ...school, fish('pal', { x: 95, y: 50 })])
      settle(sw, w / h, wide)
      const half = (s: (typeof sw)[number]) => s.size * px * (s.key === 'long' ? 0.68 : 0.5)
      let ends = [100, 0]
      const flakes = [{ id: 1, x: 1, y: 40 }]
      const eaten: number[] = []
      for (let i = 0; i < 150 * 30; i++) {
        eaten.push(...swimStep(sw, i < 60 * 30 || eaten.length ? [] : flakes, 1 / 30, i / 30, w / h, { wide }))
        for (const s of sw) {
          expect((s.x / 100) * w - half(s), s.key).toBeGreaterThanOrEqual(0)
          expect((s.x / 100) * w + half(s), s.key).toBeLessThanOrEqual(w)
        }
        ends = [Math.min(ends[0], sw[0].x), Math.max(ends[1], sw[0].x)]
      }
      // food close to the glass is still eaten
      expect(eaten).toEqual([1])
      if (w > 1000) expect(ends).toEqual([SWIM.left, SWIM.right])
    }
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

describe('round fish are bigger: they keep apart (T-0277)', () => {
  /** A tank of `n` as the page lays it out, run for a minute and a half; the share of fish lying on top of another. */
  const crowd = (n: number, aspect: number, wide: number) => {
    const all = Array.from({ length: n }, (_, i) => ({ ...fish(`f${i}`, { x: 10 + ((i * 37) % 80), y: 14 + ((i * 23) % 52), left: i % 2 === 0, speed: 5 + (i % 4) }), delay: -i * 1.3, size: 1 }))
    const sw = swimmersOf(all)
    settle(sw, aspect, wide)
    let over = 0
    let looks = 0
    let jump = 0
    for (let i = 0; i < 90 * 30; i++) {
      const before = sw.map((s) => [s.x, s.y])
      swimStep(sw, [], 1 / 30, i / 30, aspect, { wide })
      sw.forEach((s, k) => (jump = Math.max(jump, Math.hypot((s.x - before[k][0]) * aspect, s.y - before[k][1]))))
      if (i % 30) continue
      for (const s of sw) {
        looks++
        if (sw.some((o) => o !== s && Math.hypot((o.x - s.x) * aspect, o.y - s.y) < wide * 0.25)) over++
      }
    }
    return { over: over / looks, jump }
  }

  it('one, 44 and 120 fish hardly ever lie on top of each other, and nobody darts', () => {
    // the tank's height and a fish's width in it, as measured in the app
    for (const [n, aspect, wide] of [[1, 3, 24], [44, 2.2, 13], [120, 1.6, 8]] as const) {
      const { over, jump } = crowd(n, aspect, wide)
      expect(over, `${n} fish`).toBeLessThan(0.04)
      expect(jump, `${n} fish`).toBeLessThan(2)
    }
  })

  it('is smaller in a full tank, never less than seven tenths', () => {
    expect(toyScale(1, true)).toBe(1)
    expect(toyScale(44, true)).toBe(1)
    expect(toyScale(120, true)).toBeGreaterThanOrEqual(0.7)
    expect(toyScale(400, false)).toBe(0.7)
  })
})

describe('her book lies open on the sand (T-0295)', () => {
  /** `n` fish round the book for a minute, in a tank as measured in the app. */
  const round = (n: number, w: number, h: number, wide: number, night = false) => {
    const all = Array.from({ length: n }, (_, i) => ({ ...fish(`f${i}`, { x: 10 + ((i * 37) % 80), y: 14 + ((i * 23) % 52), left: i % 2 === 0, speed: 5 + (i % 4), sleepy: i % 7 === 3 }), delay: -i * 1.3, size: 1 }))
    const sw = swimmersOf(all)
    const book = bookPlace(w, h)
    sw.slice(0, LOOKERS).forEach((s, i) => Object.assign(s, (s.post = postOf(i, w, h))))
    settle(sw, w / h, wide)
    stayClear(sw, book)
    let inWay = 0
    let off = 0
    let jump = 0
    for (let i = 0; i < 60 * 30; i++) {
      const before = sw.map((s) => [s.x, s.y])
      swimStep(sw, [], 1 / 30, i / 30, w / h, { wide, book, night, plants: [10, 30, 50, 70, 90] })
      sw.forEach((s, k) => (jump = Math.max(jump, Math.hypot(((s.x - before[k][0]) * w) / h, s.y - before[k][1]))))
      for (const s of sw.slice(0, LOOKERS)) off = Math.max(off, Math.hypot(((s.x - s.post!.x) * w) / h, s.y - s.post!.y))
      // the pages themselves: nobody lies on them
      if (sw.some((s) => Math.abs(s.x - 50) < book.half * 0.4 && s.y > 100 - (100 - book.top) * 0.45)) inWay++
    }
    return { inWay: inWay / 1800, off, jump }
  }
  it.each([[5, 1098, 290, 24], [44, 1098, 520, 13], [120, 1098, 520, 9], [44, 330, 640, 12], [120, 330, 640, 8]])('%i fish in %i px: five stay with it, the pages stay free, and nobody darts', (n, w, h, wide) => {
    for (const night of [false, true]) {
      const { inWay, off, jump } = round(n, w, h, wide, night)
      expect(off).toBeLessThan(3)
      expect(inWay).toBeLessThan(0.02)
      expect(jump).toBeLessThan(2)
    }
  })
  it('its own fish comes first, then one of every kind; in the evening the ones that are awake', () => {
    const tank = Array.from({ length: 30 }, (_, i) => ({ key: `k${i}`, kind: (Object.keys(FISH_NAMES) as FishKind[])[i % 3], sleepy: i % 5 === 0, bookId: `b${i}` }))
    const day = lookersOf(tank, 'b7', false)
    expect(day).toHaveLength(LOOKERS)
    expect(day[0].bookId).toBe('b7')
    expect(new Set(day.map((f) => f.kind)).size).toBe(3)
    expect(lookersOf(tank, 'b7', false)).toEqual(day)
    expect(lookersOf(tank, 'b7', true).slice(1).every((f) => f.sleepy)).toBe(true)
    expect(lookersOf([], 'b7', true)).toEqual([])
  })
})
