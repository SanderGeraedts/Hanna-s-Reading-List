import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { SHELF, crownHeight } from '#/lib/shelfLayout'
import { BLANKET, COSY_MAX_H, RUG_H, RUG_LIFT, TRAY, blanketCandles, candleStand, cosyCandidates, cosyFloorGeometry } from './CosyFloor'
import { LAMP_GLOW, lampShadeGlow } from './RoomExtras'
import { isNight } from '#/lib/roomExtras'
import { CANDLES, CANDLE_BASE, FLAME, WALL_LIGHTS, candleCount, eveningLook, drawnPatches, flameSpots, flicker, firePatch, haloGeometry, halos, lampPatch, shareOf, sunPatches, wallLightsGeometry, wallLightsPath } from './EveningLights'
import { roomMoment, sunBeams } from '#/lib/roomMoment'
import { dutch, dutchHour } from '#/lib/dutchTime.fixture'

/**
 * Warm evenings (T-0240 Design): the fairy lights on the wall above the case, the candles on the
 * tea tray and the glow patches. Each is one mesh: wire and bulbs together, every patch together.
 */

const hasColour = (g: THREE.BufferGeometry, hex: string) => {
  const want = new THREE.Color(hex)
  const c = g.attributes.color
  return Array.from({ length: c.count }).some((_, i) => Math.abs(c.getX(i) - want.r) < 1e-3 && Math.abs(c.getY(i) - want.g) < 1e-3 && Math.abs(c.getZ(i) - want.b) < 1e-3)
}

describe('the fairy lights on the wall above the case', () => {
  for (const caseWidth of [0.9, 1.68, 2.8]) {
    it(`run from 8 cm left of the case to 8 cm right of it, above the crown, with 12 cm tails (case ${caseWidth} m)`, () => {
      const caseHeight = 2
      const g = wallLightsGeometry(caseWidth, caseHeight, 0)
      g.computeBoundingBox()
      const b = g.boundingBox!
      expect(b.min.x).toBeCloseTo(-caseWidth / 2 - 0.08, 2)
      expect(b.max.x).toBeCloseTo(caseWidth / 2 + 0.08, 2)
      const pinY = caseHeight + crownHeight(false) + 0.035
      expect(b.max.y).toBeCloseTo(pinY, 2)
      // the tails hang 12 cm (and a bulb's width) down the wall
      expect(b.min.y).toBeLessThan(pinY - 0.12 + 0.001)
      expect(b.min.y).toBeGreaterThan(pinY - 0.12 - 0.01)
      // on the wall, in front of it, behind the case's front
      expect(b.min.z).toBeGreaterThan(-SHELF.depth / 2 - 0.02)
      expect(b.max.z).toBeLessThan(-SHELF.depth / 2)
      // pins about every 40 cm
      const { pins } = wallLightsPath(caseWidth, caseHeight)
      for (let i = 1; i < pins.length; i++) expect(Math.abs(pins[i] - pins[i - 1] - 0.4)).toBeLessThan(0.15)
      // between the pins the wire sags 2 cm, never lower (above the crown)
      const { points } = wallLightsPath(caseWidth, caseHeight)
      const onWire = points.filter((p) => p.x > pins[0] + 1e-6 && p.x < pins[pins.length - 1] - 1e-6)
      expect(Math.min(...onWire.map((p) => p.y))).toBeGreaterThanOrEqual(pinY - WALL_LIGHTS.sag - 1e-9)
      expect(Math.min(...onWire.map((p) => p.y))).toBeGreaterThan(caseHeight + crownHeight(false))
    })
  }

  it('are pale cream glass by day and warm amber in the evening, the wire warm brown in both', () => {
    const day = wallLightsGeometry(1.68, 2, 0)
    const lit = wallLightsGeometry(1.68, 2, 1)
    expect(hasColour(day, WALL_LIGHTS.bulbDay)).toBe(true)
    expect(hasColour(day, WALL_LIGHTS.bulbLit)).toBe(false)
    expect(hasColour(lit, WALL_LIGHTS.bulbLit)).toBe(true)
    expect(hasColour(lit, WALL_LIGHTS.bulbDay)).toBe(false)
    expect(hasColour(day, WALL_LIGHTS.wire) && hasColour(lit, WALL_LIGHTS.wire)).toBe(true)
    // one bulb about every 6 cm along the wire and tails
    const path = new THREE.CatmullRomCurve3(wallLightsPath(1.68, 2).points).getLength()
    const bulbVerts = new THREE.SphereGeometry(WALL_LIGHTS.bulbR, 6, 4).attributes.position.count
    const c = lit.attributes.color
    const amber = new THREE.Color(WALL_LIGHTS.bulbLit)
    let n = 0
    for (let i = 0; i < c.count; i++) if (Math.abs(c.getX(i) - amber.r) < 1e-3 && Math.abs(c.getY(i) - amber.g) < 1e-3) n++
    expect(n / bulbVerts).toBeCloseTo(Math.round(path / 0.06) + 1, 0)
  })
})

describe('the candles on the tea tray', () => {
  it('are three, two on a phone (the shortest left out)', () => {
    expect(candleCount(false)).toBe(3)
    expect(candleCount(true)).toBe(2)
    expect(CANDLES.map((c) => c.h)).toEqual([0.1, 0.075, 0.05])
    for (const c of CANDLES) {
      expect(c.r).toBeGreaterThanOrEqual(0.022)
      expect(c.r).toBeLessThanOrEqual(0.028)
    }
  })

  it('stand on the tray right of the cup, clear of the saucer and of each other', () => {
    for (const c of CANDLES) {
      expect(c.x).toBeGreaterThan(0)
      expect(c.x + c.r).toBeLessThanOrEqual(TRAY.w / 2 + 1e-9)
      expect(Math.abs(c.z) + c.r).toBeLessThanOrEqual(TRAY.d / 2 - 0.008 + 1e-9)
      // the saucer's radius is 4.2 cm
      expect(Math.hypot(c.x, c.z)).toBeGreaterThanOrEqual(0.042 + c.r)
    }
    for (let i = 0; i < CANDLES.length; i++)
      for (let j = i + 1; j < CANDLES.length; j++) expect(Math.hypot(CANDLES[i].x - CANDLES[j].x, CANDLES[i].z - CANDLES[j].z)).toBeGreaterThan(CANDLES[i].r + CANDLES[j].r)
  })

  it('are part of the floor mesh, stay at bedtime, and nothing, flame included, stands taller than 13 cm', () => {
    const layout = cosyCandidates(0)[0]
    const without = cosyFloorGeometry({ portrait: false, wallpaper: 'lavender', cup: true, layout })
    const three = cosyFloorGeometry({ portrait: false, wallpaper: 'lavender', cup: true, layout, candles: 3 })
    const bedtime = cosyFloorGeometry({ portrait: false, wallpaper: 'lavender', cup: false, layout, candles: 3 })
    expect(three.attributes.position.count).toBeGreaterThan(without.attributes.position.count)
    three.computeBoundingBox()
    bedtime.computeBoundingBox()
    expect(three.boundingBox!.max.y).toBeGreaterThan(0.1)
    expect(three.boundingBox!.max.y).toBeLessThanOrEqual(COSY_MAX_H)
    // the tall candle is still there at bedtime
    expect(bedtime.boundingBox!.max.y).toBeCloseTo(three.boundingBox!.max.y, 5)
    const tray = candleStand(layout)!
    expect(tray.at).toEqual([layout.tea!.x, RUG_LIFT + RUG_H, SHELF.depth / 2 + layout.tea!.z])
    for (const s of flameSpots(tray, 3)) expect(s[1] + FLAME.h * 1.1).toBeLessThanOrEqual(COSY_MAX_H + 1e-9)
    expect(flameSpots(tray, 2)).toHaveLength(2)
    // a flame stands on its candle's wick
    const [first] = flameSpots(tray, 1)
    expect(first[0]).toBeCloseTo(layout.tea!.x + CANDLES[0].x, 6)
    expect(first[1]).toBeGreaterThan(tray.at[1] + CANDLE_BASE + CANDLES[0].h)
  })

  it('flicker a little: height 0.9 to 1.1, sway at most 0.05 rad, each candle in its own rhythm', () => {
    const seen = [0, 1, 2].map(() => new Set<string>())
    for (let t = 0; t < 30; t += 0.037)
      for (const i of [0, 1, 2]) {
        const f = flicker(t, i)
        expect(f.scale).toBeGreaterThanOrEqual(0.9)
        expect(f.scale).toBeLessThanOrEqual(1.1)
        expect(Math.abs(f.sway)).toBeLessThanOrEqual(0.05)
        seen[i].add(f.scale.toFixed(3))
      }
    expect(seen.every((s) => s.size > 20)).toBe(true)
    expect(flicker(1.3, 0).scale).not.toBeCloseTo(flicker(1.3, 1).scale, 3)
  })
})

describe('the glow patches', () => {
  it('a band behind each span of lights, a round one under each candle and a bigger one behind the lamp, as one mesh', () => {
    const candles = flameSpots({ at: [0, 0.006, 0.8], turn: 0, base: CANDLE_BASE, candles: CANDLES }, 3)
    const list = halos({ caseWidth: 1.68, caseHeight: 2, candles })
    list.push(lampPatch([-1.15, 1.04, -0.12], false, 0))
    const spans = wallLightsPath(1.68, 2).pins.length - 1
    expect(list).toHaveLength(spans + 3 + 1)
    expect(list.filter((h) => h.facing === 'wall' && h.h === 0.14)).toHaveLength(spans)
    expect(list.filter((h) => h.facing === 'floor').map((h) => h.w / 2)).toEqual([0.18, 0.18, 0.18])
    expect(list.at(-1)!.w / 2).toBe(0.4)
    const g = haloGeometry(list)
    expect(g.attributes.position.count).toBe(list.length * 4)
    expect(g.attributes.uv).toBeDefined()
    expect(g.attributes.color).toBeDefined()
    // without candles or a lamp (an upright phone): only the bands
    expect(halos({ caseWidth: 1.68, caseHeight: 2, candles: [] })).toHaveLength(spans)
  })
})

describe('sun, moon and fire on wall and floor (D-0168)', () => {
  const o = { caseWidth: 1.68, caseTop: 2.3, builtIn: true, portrait: false }
  const beams = { morning: 1, afternoon: 0, moon: 0 }

  it('the morning sun lies on the floor as window panes, the late sun on the wall left of the case, never on the bookcase', () => {
    const morning = sunPatches({ ...o, beams })
    expect(morning.length).toBeGreaterThan(0)
    expect(morning.every((h) => h.facing === 'floor' && h.panes)).toBe(true)
    const late = sunPatches({ ...o, beams: { morning: 0, afternoon: 1, moon: 0 } })
    const wall = late.filter((h) => h.facing === 'wall')
    expect(wall).toHaveLength(1)
    for (const h of [...wall, ...sunPatches({ ...o, beams: { morning: 0, afternoon: 0, moon: 1 } }).filter((x) => x.facing === 'wall')])
      // left of the alcove's edge, its lean counted
      expect(h.at[0] + h.w / 2 + Math.abs(h.panes!.lean) / 2).toBeLessThan(-o.caseWidth / 2 - 0.2)
  })

  it('nothing without a beam, and on an upright phone one patch over the case', () => {
    expect(sunPatches({ ...o, beams: { morning: 0, afternoon: 0, moon: 0 } })).toEqual([])
    const phone = sunPatches({ ...o, builtIn: false, portrait: true, beams })
    expect(phone).toHaveLength(1)
    expect(phone[0].at[1] - phone[0].h / 2).toBeGreaterThanOrEqual(o.caseTop)
    expect(sunPatches({ ...o, portrait: true, beams: { morning: 0, afternoon: 1, moon: 1 } })).toEqual([])
  })

  it('lamp, lights and fire are lower in the quiet night', () => {
    expect(firePatch(1.68, true, 1).strength).toBeLessThan(firePatch(1.68, true, 0).strength)
    expect(lampPatch([-1, 1, 0], true, 1).strength).toBeLessThan(lampPatch([-1, 1, 0], true, 0).strength)
  })

  it('round patches use the left half of the picture, panes the right', () => {
    const g = haloGeometry([firePatch(1.68, true, 0), ...sunPatches({ ...o, beams }).slice(0, 1)])
    const uv = g.getAttribute('uv')
    const us = Array.from({ length: 8 }, (_, i) => uv.getX(i))
    expect(Math.max(...us.slice(0, 4))).toBe(0.5)
    expect(Math.min(...us.slice(4))).toBe(0.5)
  })
})

describe('the switch (T-0240 review): off means gone, on by day means there and unlit', () => {
  const at = (h: number) => new Date(2026, 11, 19, h, 0)

  it('switched off at 21:00: no wire, bulbs, candles, flames or glow; the lamp shade as on an ordinary evening', () => {
    const night = isNight(at(21))
    expect(night).toBe(true)
    for (const lite of [false, true]) {
      const look = eveningLook({ on: false, night, lite, stand: true })
      expect(look).toEqual({ wall: false, lit: false, candles: 0, flames: false, glow: false })
    }
    // the floor mesh then has no candles: the same as without them
    const layout = cosyCandidates(0)[0]
    const plain = cosyFloorGeometry({ portrait: false, wallpaper: 'lavender', cup: true, layout })
    const off = cosyFloorGeometry({ portrait: false, wallpaper: 'lavender', cup: true, layout, candles: eveningLook({ on: false, night, lite: false, stand: true }).candles })
    expect(off.attributes.position.count).toBe(plain.attributes.position.count)
    expect(lampShadeGlow(Number(night), false)).toBe(LAMP_GLOW.evening)
    expect(lampShadeGlow(Number(night), true)).toBe(LAMP_GLOW.warm)
  })

  it('switched on at 13:00: the wire with cream bulbs and the candles, unlit: no flames, no glow, the room as by day', () => {
    const night = isNight(at(13))
    expect(night).toBe(false)
    const look = eveningLook({ on: true, night, lite: false, stand: true })
    expect(look).toEqual({ wall: true, lit: false, candles: 3, flames: false, glow: false })
    const wire = wallLightsGeometry(1.68, 2, Number(look.lit))
    expect(hasColour(wire, WALL_LIGHTS.bulbDay)).toBe(true)
    expect(hasColour(wire, WALL_LIGHTS.bulbLit)).toBe(false)
    const layout = cosyCandidates(0)[0]
    const plain = cosyFloorGeometry({ portrait: false, wallpaper: 'lavender', cup: true, layout })
    const withCandles = cosyFloorGeometry({ portrait: false, wallpaper: 'lavender', cup: true, layout, candles: look.candles })
    expect(withCandles.attributes.position.count).toBeGreaterThan(plain.attributes.position.count)
    expect(lampShadeGlow(Number(night), true)).toBe(0)
    // a phone: two candles; in the evening they burn
    expect(eveningLook({ on: true, night: false, lite: true, stand: true }).candles).toBe(2)
    expect(eveningLook({ on: true, night: true, lite: true, stand: true })).toEqual({ wall: true, lit: true, candles: 2, flames: true, glow: true })
    // no stand (an upright phone): no candles
    expect(eveningLook({ on: true, night: true, lite: true, stand: false }).candles).toBe(0)
  })

  it('without a tray the three candles stand on the blanket\'s right end, within 13 cm, flames included', () => {
    const layout = cosyCandidates(0)[2]
    expect(layout.fit).toBe('no tray')
    expect(layout.tea).toBeNull()
    const stand = candleStand(layout)!
    expect(stand.turn).toBe(layout.blanket!.turn)
    const list = blanketCandles(layout.blanket!.h)
    for (const c of list) {
      expect(c.x + c.r).toBeLessThanOrEqual(BLANKET.w / 2)
      expect(Math.abs(c.z) + c.r).toBeLessThanOrEqual(BLANKET.d / 2)
      expect(c.x - c.r).toBeGreaterThan(0)
    }
    // the same three in proportion, the tallest first
    expect(list[0].h / list[1].h).toBeCloseTo(CANDLES[0].h / CANDLES[1].h, 6)
    for (const s of flameSpots(stand, 3)) expect(s[1] + FLAME.h * 1.1).toBeLessThanOrEqual(COSY_MAX_H + 1e-9)
    const g = cosyFloorGeometry({ portrait: false, wallpaper: 'lavender', cup: true, layout, candles: 3 })
    g.computeBoundingBox()
    expect(g.boundingBox!.max.y).toBeLessThanOrEqual(COSY_MAX_H)
    // and they stand on the blanket's right: right of its middle
    for (const s of flameSpots(stand, 3)) expect(s[0]).toBeGreaterThan(layout.blanket!.x + 0.05)
  })
})

describe('the patches as they are drawn (T-0286 recheck)', () => {
  /** each patch's brightness on the screen, 0 to 255: the renderer writes sRGB and the patch is added to that */
  const onScreen = (now: Date, portrait: boolean) => {
    const list = drawnPatches(sunPatches({ beams: sunBeams(roomMoment(now, dutchHour(now))), caseWidth: 1.68, caseTop: 2, builtIn: !portrait, portrait }))
    return new Map(list.map((h) => [h.at.join(), new THREE.Color(h.colour).multiplyScalar(h.strength).convertLinearToSRGB().toArray().map((v) => v * 255)]))
  }
  it.each([false, true])('sun and moon come and go without a visible step, all year (phone: %s)', (portrait) => {
    let [glide, end] = [0, 0]
    for (let day = 0; day < 365; day += 5) {
      let was = onScreen(dutch(2026, 1, 1 + day), portrait)
      for (let m = 1; m < 24 * 60; m++) {
        const now = onScreen(dutch(2026, 1, 1 + day, 0, m), portrait)
        for (const k of new Set([...was.keys(), ...now.keys()])) {
          const [a, b] = [was.get(k), now.get(k)]
          const step = Math.max(...[0, 1, 2].map((i) => Math.abs((a?.[i] ?? 0) - (b?.[i] ?? 0))))
          if (a && b) glide = Math.max(glide, step)
          else end = Math.max(end, step)
        }
        was = now
      }
    }
    expect(end).toBeLessThan(2.5)
    expect(glide).toBeLessThan(7)
  }, 60_000)
  it('are not built again for a change nobody sees, and are as strong as before when all there', () => {
    const [h] = halos({ caseWidth: 1.68, caseHeight: 2, candles: [] })
    expect(drawnPatches([{ ...h, strength: 0.2 }])).toEqual(drawnPatches([{ ...h, strength: 0.2005 }]))
    expect(shareOf(0.26, 1)).toBeCloseTo(0.26, 6)
    expect(shareOf(0.26, 0)).toBe(0)
  })
})
