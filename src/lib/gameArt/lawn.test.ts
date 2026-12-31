import { describe, expect, it } from 'vitest'
import { movePlaced, readPlaced, spotFor } from '../walledGarden'
import type { Garden } from '../walledGarden'
import { WALLED_SIZES } from './gameArt'
import { GARDEN_VIEWS, UNIT, backToFront, downAt, freeSpot, fromLawn, grabBox, lawnPoint, onGrass } from './lawn'
import type { GardenView } from './lawn'

/** The walled garden's new picture leaves what is saved as it is (T-0280, D-0172). */

const views = Object.keys(GARDEN_VIEWS) as GardenView[]
const every = Array.from({ length: 101 }, (_, i) => i)

describe('a place in the garden', () => {
  it('drawn and dropped there again, every spot saves exactly as it was, on both pictures', () => {
    const wrong: string[] = []
    for (const view of views)
      for (const x of every)
        for (const y of every) {
          const saved = `f5@${x},${y}`
          const at = lawnPoint(view, x, y)
          const p = fromLawn(view, at.px, at.py)
          const g = movePlaced({ s: 1, o: 0, g: '', p: [saved] } as Garden, 0, p.x, p.y, 2)
          if (g!.p[0] !== saved) wrong.push(`${view} ${saved} -> ${g!.p[0]}`)
        }
    expect(wrong).toEqual([])
  })

  it('is always on the lawn: in front of the wall and its bushes, and inside the picture', () => {
    for (const view of views) {
      const { w, h, d, scale } = GARDEN_VIEWS[view]
      const bushes = downAt(view, -d / 2 + 0.6)
      for (const [x, y] of [[0, 0], [100, 0], [0, 100], [100, 100], [50, 0], [50, 100]]) {
        const { px, py } = lawnPoint(view, x, y)
        expect(py).toBeGreaterThan(bushes)
        for (const code of ['f5', 's4', 't4', 'e2', 'b1']) {
          const [tw, th, feet] = WALLED_SIZES[code]
          expect(px - (tw / 2) * UNIT * scale, `${view} ${code}`).toBeGreaterThanOrEqual(0)
          expect(px + (tw / 2) * UNIT * scale, `${view} ${code}`).toBeLessThanOrEqual(w * UNIT)
          // the clear lower edge of its picture may stick out a little
          expect(py + (1 - feet) * th * UNIT * scale, `${view} ${code}`).toBeLessThanOrEqual(h * UNIT + 8)
        }
      }
    }
  })

  it('what is dropped on the wall, in the sky or over an edge comes to the lawn’s edge', () => {
    for (const view of views) {
      const { w, h } = GARDEN_VIEWS[view]
      expect(fromLawn(view, (w / 2) * UNIT, -500).y).toBe(0)
      expect(fromLawn(view, -500, (h / 2) * UNIT).x).toBe(0)
      expect(fromLawn(view, 5000, 5000)).toEqual({ x: 100, y: 100 })
    }
  })

  it('the nearest is drawn last, at the same depth in the order she placed them, and the saved list stays', () => {
    const p = ['e2@10,90', 'f5@20,10', 'b1@30,50', 't4@40,10'].map(readPlaced)
    const was = structuredClone(p)
    expect(backToFront([...p, null]).map(({ i }) => i)).toEqual([1, 3, 2, 0])
    expect(p).toEqual(was)
  })
})

describe('a spot for a new thing', () => {
  type Thing = { code: string; x: number; y: number }
  /** How much of each thing a finger can reach, from 0 to 1, with the last one new. */
  const reach = (view: GardenView, things: Thing[]) => {
    const boxes = backToFront(things).map(({ p, i }) => {
      const [at, b] = [lawnPoint(view, p.x, p.y), grabBox(view, p.code)]
      return { i, l: at.px + b.x, t: at.py + b.y, w: b.w, h: b.h }
    })
    const out: number[] = []
    boxes.forEach((b, n) => {
      let free = 0
      for (let u = 0; u < 10; u++)
        for (let v = 0; v < 10; v++) {
          const [x, y] = [b.l + ((u + 0.5) / 10) * b.w, b.t + ((v + 0.5) / 10) * b.h]
          if (!boxes.slice(n + 1).some((o) => x > o.l && x < o.l + o.w && y > o.t && y < o.t + o.h)) free++
        }
      out[b.i] = free / 100
    })
    return out
  }
  const codes = ['f5', 's4', 't4', 'e2', 'b1']

  it('hides neither the new thing nor one that stands there, on both pictures, whatever order they come in', () => {
    for (let first = 0; first < codes.length; first++) {
      const things: Thing[] = []
      for (let n = 0; n < 10; n++) {
        const code = codes[(first + n * (first % 2 ? 1 : 2)) % 5]
        things.push({ code, ...freeSpot(things, code, spotFor(n)) })
        for (const view of views) expect(Math.min(...reach(view, things)), `${view} ${JSON.stringify(things)}`).toBeGreaterThan(0.75)
      }
    }
  })

  it('keeps the spot asked for when that is free, and goes no further away than needed', () => {
    expect(freeSpot([], 'b1', { x: 62, y: 58 })).toEqual({ x: 62, y: 58 })
    const s = freeSpot([{ code: 's4', x: 50, y: 58 }], 'b1', { x: 50, y: 50 })
    expect(Math.hypot(s.x - 50, s.y - 50)).toBeGreaterThan(5)
    expect(Math.hypot(s.x - 50, s.y - 50)).toBeLessThan(50)
  })

  it('at the pond: the water, its sand and the edge are not grass, the corners are, on both pictures', () => {
    for (const code of [...codes, 'b2', 'e3', 's5', 't5', 'f6']) {
      for (const [x, y] of [[50, 50], [62, 58], [30, 60], [70, 40], [50, 20], [50, 85]]) expect(onGrass(code, { x, y }), `${code} ${x},${y}`).toBe(false)
      for (const [x, y] of [[0, 0], [100, 0], [0, 100], [100, 100]]) expect(onGrass(code, { x, y }), `${code} ${x},${y}`).toBe(true)
    }
  })

  it('at the pond the first ones stand on the grass, none over another; with the grass taken the water will do', () => {
    for (let first = 0; first < codes.length; first++) {
      const things: Thing[] = []
      let wet = 0
      for (let n = 0; n < 24; n++) {
        const code = codes[(first + n * (first % 2 ? 1 : 2)) % 5]
        const s = freeSpot(things, code, spotFor(n), 1, (p) => onGrass(code, p))
        if (!onGrass(code, s)) wet++
        things.push({ code, ...s })
        if (n < 4) expect(wet, JSON.stringify(things)).toBe(0)
        if (n < 4) for (const view of views) expect(Math.min(...reach(view, things))).toBeGreaterThanOrEqual(0.95)
      }
      expect(wet).toBeGreaterThan(0)
    }
  })

  it('finds the best there is in a very full garden, as a whole number on the lawn', () => {
    const full = Array.from({ length: 59 }, (_, i) => ({ code: codes[i % 5], x: (i * 37) % 101, y: (i * 61) % 101 }))
    for (const code of codes) {
      const s = freeSpot(full, code, spotFor(59))
      for (const v of [s.x, s.y]) expect(Number.isInteger(v) && v >= 0 && v <= 100).toBe(true)
      for (const view of views) expect(reach(view, [...full, { code, ...s }]).at(-1)).toBeGreaterThan(0.3)
    }
  })
})
