import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { SHELF, crownHeight } from '#/lib/shelfLayout'
import { BLANKET, COSY_MAX_H, RUG_H, RUG_LIFT, TRAY, blanketCandles, candleStand, cosyCandidates, cosyFloorGeometry } from './CosyFloor'
import { LAMP_GLOW, lampShadeGlow } from './RoomExtras'
import { isNight, roomLight } from '#/lib/roomExtras'
import { CANDLES, CANDLE_BASE, FLAME, WALL_LIGHTS, candleCount, eveningLook, flameSpots, flicker, haloGeometry, halos, wallLightsGeometry, wallLightsPath } from './EveningLights'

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
      const g = wallLightsGeometry(caseWidth, caseHeight, false)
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
    const day = wallLightsGeometry(1.68, 2, false)
    const lit = wallLightsGeometry(1.68, 2, true)
    expect(hasColour(day, WALL_LIGHTS.bulbDay)).toBe(true)
    expect(hasColour(day, WALL_LIGHTS.bulbLit)).toBe(false)
    expect(hasColour(lit, WALL_LIGHTS.bulbLit)).toBe(true)
    expect(hasColour(lit, WALL_LIGHTS.bulbDay)).toBe(false)
    expect(hasColour(day, WALL_LIGHTS.wire) && hasColour(lit, WALL_LIGHTS.wire)).toBe(true)
    // one bulb about every 6 cm along the wire and tails
    const path = new THREE.CatmullRomCurve3(wallLightsPath(1.68, 2).points).getLength()
    const bulbVerts = new THREE.SphereGeometry(WALL_LIGHTS.bulbR, 6, 4).toNonIndexed().attributes.position.count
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
    const list = halos({ caseWidth: 1.68, caseHeight: 2, candles, lamp: [-1.15, 1.04, -0.12] })
    const spans = wallLightsPath(1.68, 2).pins.length - 1
    expect(list).toHaveLength(spans + 3 + 1)
    expect(list.filter((h) => h.facing === 'wall' && h.h === 0.12)).toHaveLength(spans)
    expect(list.filter((h) => h.facing === 'floor').map((h) => h.w / 2)).toEqual([0.18, 0.18, 0.18])
    expect(list.at(-1)!.w / 2).toBe(0.35)
    const g = haloGeometry(list)
    expect(g.attributes.position.count).toBe(list.length * 4)
    expect(g.attributes.uv).toBeDefined()
    expect(g.attributes.color).toBeDefined()
    // without candles or a lamp (an upright phone): only the bands
    expect(halos({ caseWidth: 1.68, caseHeight: 2, candles: [], lamp: null })).toHaveLength(spans)
  })
})

describe('the switch (T-0240 review): off means gone, on by day means there and unlit', () => {
  const at = (h: number) => new Date(2026, 11, 19, h, 0)

  it('switched off at 21:00: no wire, bulbs, candles, flames or glow; the fill and the lamp shade as on an ordinary evening', () => {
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
    expect(roomLight(night, false).fill).toBe(roomLight(night).dim)
    expect(lampShadeGlow(night, false)).toBe(LAMP_GLOW.evening)
    expect(lampShadeGlow(night, true)).toBe(LAMP_GLOW.warm)
  })

  it('switched on at 13:00: the wire with cream bulbs and the candles, unlit: no flames, no glow, the room as by day', () => {
    const night = isNight(at(13))
    expect(night).toBe(false)
    const look = eveningLook({ on: true, night, lite: false, stand: true })
    expect(look).toEqual({ wall: true, lit: false, candles: 3, flames: false, glow: false })
    const wire = wallLightsGeometry(1.68, 2, look.lit)
    expect(hasColour(wire, WALL_LIGHTS.bulbDay)).toBe(true)
    expect(hasColour(wire, WALL_LIGHTS.bulbLit)).toBe(false)
    const layout = cosyCandidates(0)[0]
    const plain = cosyFloorGeometry({ portrait: false, wallpaper: 'lavender', cup: true, layout })
    const withCandles = cosyFloorGeometry({ portrait: false, wallpaper: 'lavender', cup: true, layout, candles: look.candles })
    expect(withCandles.attributes.position.count).toBeGreaterThan(plain.attributes.position.count)
    expect(roomLight(night, true)).toEqual(roomLight(false))
    expect(lampShadeGlow(night, true)).toBe(0)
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
