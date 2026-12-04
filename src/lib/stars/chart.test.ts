import { describe, expect, it } from 'vitest'
import { SEASONS } from '../garden/seasons'
import { CONSTELLATIONS, constellationsOf } from './constellations'
import { chartLayout } from './chart'
import type { Rect } from './chart'

const inside = (a: Rect, b: Rect) => a.x >= b.x - 1e-6 && a.y >= b.y - 1e-6 && a.x + a.w <= b.x + b.w + 1e-6 && a.y + a.h <= b.y + b.h + 1e-6
const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

describe('the storybook star chart (Night page)', () => {
  const cases: Array<[string, readonly (typeof CONSTELLATIONS)[number][], Rect, Rect]> = [
    ...SEASONS.map((s) => [`${s} wide`, constellationsOf(s), { x: 0, y: 0, w: 800, h: 230 }, { x: 680, y: 0, w: 120, h: 120 }] as [string, typeof CONSTELLATIONS, Rect, Rect]),
    ...SEASONS.map((s) => [`${s} phone`, constellationsOf(s), { x: 0, y: 0, w: 360, h: 260 }, { x: 288, y: 0, w: 72, h: 72 }] as [string, typeof CONSTELLATIONS, Rect, Rect]),
    ['all four seasons', SEASONS.flatMap((s) => constellationsOf(s)), { x: 0, y: 0, w: 800, h: 640 }, { x: 680, y: 0, w: 120, h: 120 }],
  ]

  it('gives every constellation, figure included, its own place in the sky: none overlap, none on the moon', () => {
    for (const [name, list, area, moon] of cases) {
      const places = chartLayout(list, area, moon)
      expect(places, name).toHaveLength(list.length)
      places.forEach((p, i) => {
        expect(inside(p.box, area), `${name} ${list[i].id} inside`).toBe(true)
        expect(overlap(p.box, moon), `${name} ${list[i].id} clear of the moon`).toBe(false)
        for (let j = i + 1; j < places.length; j++) expect(overlap(p.box, places[j].box), `${name} ${list[i].id}~${list[j].id}`).toBe(false)
      })
    }
  })

  it('uses the whole sky, left to right and top to bottom, and draws them big', () => {
    const area = { x: 0, y: 0, w: 800, h: 230 }
    const places = chartLayout(constellationsOf('winter'), area, { x: 680, y: 0, w: 120, h: 120 })
    const xs = places.flatMap((p) => [p.box.x, p.box.x + p.box.w])
    const ys = places.flatMap((p) => [p.box.y, p.box.y + p.box.h])
    expect(Math.min(...xs)).toBeLessThan(area.w * 0.15)
    expect(Math.max(...xs)).toBeGreaterThan(area.w * 0.6)
    expect(Math.min(...ys)).toBeLessThan(area.h * 0.2)
    expect(Math.max(...ys)).toBeGreaterThan(area.h * 0.8)
    for (const p of places) expect(Math.max(p.box.w, p.box.h)).toBeGreaterThan(60)
  })
})
