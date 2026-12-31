import { describe, expect, it } from 'vitest'
import { SHOP_ANIMALS, SHOP_DOGS } from '#/lib/toys/pictures'
import { BEGINS, ROUND, WAY, onWay } from './ShopStage'

/** What is painted in a picture, measured in its file: left, right, top and bottom as shares of it. */
const box = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }, [l, r, t, b]: readonly number[]) => ({ l: x + l * w, r: x + r * w, t: y + t * h, b: y + b * h })
const DOGS = { shop: box(SHOP_DOGS.nap, [0.064, 0.892, 0.206, 0.824]), visiting: box(SHOP_DOGS.visit, [0.149, 0.851, 0.288, 0.912]) }
const customer = (x: number, foot: number, tall: number) => {
  const w = (tall * 1.3) / 1.4
  return box({ x: x - w / 2, y: foot - tall * 0.915, w, h: tall }, [0.207, 0.75, 0.05, 0.92])
}
type Box = ReturnType<typeof box>
/** How much of `a` lies under `b`, 0 to 1. */
const covered = (a: Box, b: Box) => (Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t))) / ((a.r - a.l) * (a.b - a.t))

describe('nobody stands in front of a dog (T-0277, UX review)', () => {
  it('in the still shop: every customer is clear of both dogs, the reading chair and the counter', () => {
    for (const { animal, at, tall } of SHOP_ANIMALS) {
      const c = customer(at[0], at[1], tall)
      for (const [name, dog] of Object.entries(DOGS)) expect(covered(dog, c), `${animal}, ${name} dog`).toBe(0)
      expect(covered({ l: 57, r: 70, t: 45, b: 60.6 }, c), `${animal}, chair`).toBe(0)
      expect(c.l).toBeGreaterThan(34)
    }
  })

  it('on the way round: neither dog is ever covered for more than a corner', () => {
    for (let t = 0; t < ROUND; t += 0.1) {
      const p = onWay(t)
      const c = customer(p.x, p.y, 21 + (p.y - 65) * 0.3)
      for (const [name, dog] of Object.entries(DOGS)) expect(covered(dog, c), `${name} dog at ${t.toFixed(1)} s`).toBeLessThan(0.1)
    }
  })

  it('her visiting dog is as big as the shop dog and lies on the floor', () => {
    const wide = (b: Box) => b.r - b.l
    expect(wide(DOGS.visiting) / wide(DOGS.shop)).toBeCloseTo(1, 1)
    expect(DOGS.visiting.t).toBeGreaterThan(58)
    expect(DOGS.visiting.b).toBeLessThan(80)
    expect(DOGS.visiting.r).toBeLessThan(150)
  })
})

describe('the customers’ round through the shop (T-0277)', () => {
  it('begins where each one’s picture stands, so nobody jumps', () => {
    SHOP_ANIMALS.forEach(({ at }, i) => {
      const p = onWay(BEGINS[i])
      expect(Math.hypot(p.x - at[0], p.y - at[1])).toBeLessThan(0.5)
      expect(p.seen).toBe(1)
    })
  })

  it('never jumps on the way, and comes in and goes out at the door unseen', () => {
    expect(WAY.at(-1)![0]).toBe(ROUND)
    expect(onWay(0).seen).toBe(0)
    for (let t = 0.05; t < ROUND; t += 0.05) {
      const [a, b] = [onWay(t - 0.05), onWay(t)]
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(0.75)
    }
  })

  it('lets four customers stand on top of each other only in passing', () => {
    let close = 0
    let longest = 0
    let run = 0
    for (let t = 0; t < ROUND; t += 0.1) {
      const at = BEGINS.map((b) => onWay(b + t)).filter((p) => p.seen > 0.5)
      const near = at.some((p, i) => at.some((q, j) => j > i && Math.abs(p.x - q.x) < 8))
      run = near ? run + 0.1 : 0
      longest = Math.max(longest, run)
      if (near) close += 0.1
    }
    expect(longest).toBeLessThan(3)
    expect(close).toBeLessThan(ROUND * 0.4)
  })
})
