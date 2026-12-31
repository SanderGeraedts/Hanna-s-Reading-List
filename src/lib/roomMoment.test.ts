import { describe, expect, it } from 'vitest'
import { LOOKS, QUIET, keyLightPosition, linearRgb, roomLook, roomMoment as momentAt, spineLight, spineLightFactor, sunBeams } from './roomMoment'
import { mixHex } from './mixHex'
import type { RoomLook } from './roomMoment'
import { isDark } from './daylight'
import { dutch, dutchHour } from './dutchTime.fixture'
import { PALETTE } from './cover'
import { EVENING_LIGHT, contrastInLight, spineColours } from '#/components/textures'

/** The room's light through the real day (T-0286, D-0168), and what a spine keeps of it (T-0140). */

const at = (month: number, day: number, hour: number, minute = 0) => dutch(2026, month, day, hour, minute)
/** the room on a device in the Netherlands, whatever this machine's own time zone is */
const roomMoment = (d: Date) => momentAt(d, dutchHour(d))
// the spine palette, and the deep red, brown, dark green and navy of her evening screenshot
const SPINES = [...PALETTE, '#7a2e2e', '#8a5a2b', '#2f5d46', '#1d2a44']
const lookAt = (d: Date) => roomLook(roomMoment(d))
const warmth = (hex: string) => parseInt(hex.slice(5, 7), 16) / parseInt(hex.slice(1, 3), 16)
/** every half hour of a day in every month */
const everyHour = Array.from({ length: 12 }, (_, m) => Array.from({ length: 48 }, (_, h) => at(m + 1, 21, Math.floor(h / 2), (h % 2) * 30))).flat()

describe('which part of the day it is', () => {
  it('is evening when it really gets dark: half past four in December, after ten in June', () => {
    expect(roomMoment(at(12, 21, 15, 30)).part).toBe('afternoon')
    expect(roomMoment(at(12, 21, 17)).part).toBe('evening')
    expect(roomMoment(at(6, 21, 21, 30)).part).toBe('afternoon')
    expect(roomMoment(at(6, 21, 22, 15)).part).toBe('evening')
    for (const d of everyHour) expect(roomMoment(d).dark).toBe(isDark(d))
  })
  it('is morning from sunrise and lamplight on a dark winter morning after seven', () => {
    expect(roomMoment(at(6, 21, 7, 30)).part).toBe('morning')
    expect(roomMoment(at(10, 14, 10)).part).toBe('morning')
    expect(roomMoment(at(12, 21, 7, 30)).part).toBe('evening')
  })
  it('is the quiet night from half past ten until seven', () => {
    expect(QUIET.from).toBe(22.5)
    for (const month of [1, 4, 6, 9, 12]) {
      expect(roomMoment(at(month, 21, 22, 45)).part).toBe('night')
      expect(roomMoment(at(month, 21, 23, 0)).night).toBe(1)
      expect(roomMoment(at(month, 21, 2, 0)).part).toBe('night')
      expect(roomMoment(at(month, 21, 22, 0)).night).toBe(0)
    }
    // a June sun is up long before seven: then it is simply morning
    expect(roomMoment(at(6, 21, 6, 30)).part).toBe('morning')
  })
})

describe('the light glides', () => {
  it('never jumps from one minute to the next, on any day of the year', () => {
    const flat = (l: RoomLook) => [l.sky.power, l.ambient.power, l.key.power, l.key.x / 4, l.key.y / 4, l.lamp.power, l.viewer.power, ...l.glow.map((g) => g[3]), ...l.dusk.map((g) => g[3]), ...[l.sky.colour, l.key.colour, l.tint].flatMap(linearRgb)]
    for (const month of [1, 3, 6, 8, 12]) {
      let was = flat(lookAt(at(month, 21, 0)))
      for (let m = 1; m < 24 * 60; m++) {
        const now = flat(lookAt(at(month, 21, 0, m)))
        const jump = Math.max(...now.map((v, i) => Math.abs(v - was[i])))
        expect(jump, `month ${month}, minute ${m}`).toBeLessThan(0.09)
        was = now
      }
    }
  })
  it('nor do the sun and moon patches, in any minute of the whole year', () => {
    const beams = (i: number) => Object.values(sunBeams(roomMoment(new Date(Date.UTC(2026, 0, 1) + i * 60_000))))
    let worst = 0
    let was = beams(0)
    for (let i = 1; i < 365 * 24 * 60; i++) {
      const now = beams(i)
      for (let k = 0; k < now.length; k++) worst = Math.max(worst, Math.abs(now[k] - was[k]))
      was = now
    }
    expect(worst).toBeLessThan(0.13)
  }, 60_000)
  it('nor on a device in another time zone, where the sun stays the Dutch one and the quiet night goes by her clock (D-0168)', () => {
    const day = Date.UTC(2026, 2, 21)
    for (const zone of [-11, -5, 0, 5.5, 9, 13]) {
      const abroad = (i: number) => momentAt(new Date(day + i * 60_000), (i / 60 + zone + 24) % 24)
      const numbers = (i: number) => {
        const l = roomLook(abroad(i))
        return [l.sky.power, l.key.power, l.key.x / 4, l.viewer.power, ...l.dusk.map((g) => g[3]), ...Object.values(sunBeams(abroad(i)))]
      }
      let was = numbers(0)
      for (let i = 1; i < 24 * 60; i++) {
        const now = numbers(i)
        expect(Math.max(...now.map((v, k) => Math.abs(v - was[k]))), `zone ${zone}, minute ${i}`).toBeLessThan(0.13)
        expect(abroad(i).dark).toBe(isDark(new Date(day + i * 60_000)))
        was = now
      }
      expect(abroad((23 - zone) * 60).night).toBe(1)
      expect(abroad((12 - zone) * 60).night).toBe(0)
    }
  })
  it('comes from the left in the morning, from the right late in the day, lower than at noon', () => {
    const [morning, noon, late] = [lookAt(at(10, 14, 8, 30)), lookAt(at(10, 14, 13, 15)), lookAt(at(10, 14, 17, 30))]
    expect(morning.key.x).toBeLessThan(0)
    expect(late.key.x).toBeGreaterThan(noon.key.x)
    expect(morning.key.y).toBeLessThan(noon.key.y)
    expect(late.key.y).toBeLessThan(noon.key.y)
    expect(warmth(late.key.colour)).toBeLessThan(warmth(morning.key.colour))
    expect(keyLightPosition(2, LOOKS.plain)).toEqual([0.9, 2.9, 4.2])
  })
  it('mixes colours channel by channel', () => {
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(mixHex('#102030', '#405060', 0)).toBe('#102030')
    expect(mixHex('#102030', '#405060', 1)).toBe('#405060')
  })
  it('is always the plain light with Day & night off', () => {
    expect(roomLook(null)).toBe(LOOKS.plain)
    expect(sunBeams(null)).toEqual({ morning: 0, afternoon: 0, moon: 0 })
  })
})

describe('the lamps at dusk (T-0286 review)', () => {
  it('are on before the books are at their dimmest, and all there when the daylight is gone', () => {
    for (const month of [1, 3, 6, 9, 12])
      for (let i = 0; i < 24 * 60; i++) {
        const m = roomMoment(at(month, 20, 0, i))
        if (!m.lamps) expect(m.evening).toBeLessThan(0.75)
        if (m.dark) expect(m.lamps).toBe(1)
        if (m.evening === 0) expect(m.lamps).toBe(0)
      }
  })
})

describe('light through the window', () => {
  it('is on the floor in the morning, on the wall late in the day, moonlight in the quiet night, and nothing in the evening', () => {
    expect(sunBeams(roomMoment(at(10, 14, 9, 30)))).toEqual({ morning: 1, afternoon: 0, moon: 0 })
    expect(sunBeams(roomMoment(at(10, 14, 17, 0)))).toMatchObject({ morning: 0, moon: 0 })
    expect(sunBeams(roomMoment(at(10, 14, 17, 0))).afternoon).toBeGreaterThan(0.9)
    expect(sunBeams(roomMoment(at(10, 14, 21, 0)))).toEqual({ morning: 0, afternoon: 0, moon: 0 })
    expect(sunBeams(roomMoment(at(10, 14, 23, 0)))).toEqual({ morning: 0, afternoon: 0, moon: 1 })
  })
})

describe('every spine keeps its light (T-0140)', () => {
  it('at least 88 % of the plain light by day, and 80 % in the evening, at dusk and at night, in the key light and in shadow, on phone and computer', () => {
    for (const d of everyHour) {
      const m = roomMoment(d)
      const least = m.evening === 0 ? 0.88 : 0.8
      const look = roomLook(m)
      for (const bg of SPINES)
        for (const lite of [true, false])
          for (const shadowed of [true, false]) expect(spineLightFactor(look, lite, shadowed, bg), `${d.toISOString().slice(5, 16)} ${bg} lite ${lite} shadow ${shadowed}`).toBeGreaterThanOrEqual(least)
    }
  })
  it('keeps the evening an evening: at most 85 % of the day in the key light on a phone', () => {
    expect(spineLightFactor(LOOKS.evening, true)).toBeLessThanOrEqual(0.85)
    expect(spineLightFactor(LOOKS.night, true)).toBeLessThanOrEqual(0.85)
    expect(spineLight(LOOKS.evening, { lite: true })).toBeLessThan(spineLight(LOOKS.noon, { lite: true }))
  })
  it('is a warm evening and a cooler night', () => {
    expect(warmth(LOOKS.evening.sky.colour)).toBeLessThan(warmth(LOOKS.noon.sky.colour))
    expect(warmth(LOOKS.night.sky.colour)).toBeGreaterThan(warmth(LOOKS.evening.sky.colour))
  })
  it('keeps every title and gold band 4.5:1 against the darkest spines in the evening and at night', () => {
    for (const look of [LOOKS.evening, LOOKS.night]) {
      const f = Math.min(spineLightFactor(look, true), spineLightFactor(look, true, true))
      // the spine texture's gold is chosen for this much light
      expect(f).toBeGreaterThanOrEqual(EVENING_LIGHT)
      for (const bg of SPINES) {
        const { ink, bands } = spineColours(bg)
        expect(contrastInLight(ink, bg, f), `ink on ${bg}`).toBeGreaterThanOrEqual(4.5)
        expect(contrastInLight(bands, bg, f), `bands on ${bg}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
