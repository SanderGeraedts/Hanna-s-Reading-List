import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  GLOW_DIM,
  NIGHT_FROM,
  NIGHT_UNTIL,
  ROOM_LIGHTS,
  daylight,
  keyLightPosition,
  finishesInYear,
  isNight,
  lampLightOn,
  roomLight,
  roomLightColours,
  seasonOf,
  spineLightFactor,
} from './roomExtras'
import { PALETTE } from './cover'
import { EVENING_LIGHT, contrastInLight, spineColours } from '#/components/textures'

/** The cosy room extras' own sums (T-0053, D-0045): the clock, the plant and the season. */

const at = (hour: number, minute = 0) => new Date(2026, 10, 23, hour, minute)
const book = (over: Partial<Book> = {}): Book => ({
  id: over.id ?? 'b',
  title: 'A Book',
  authors: ['A. Author'],
  color: '#334455',
  status: 'read',
  addedAt: 1,
  ...over,
})

describe('day and night (D-0045 §3)', () => {
  it('is night from 19:00 until 07:00', () => {
    expect(NIGHT_FROM).toBe(19)
    expect(NIGHT_UNTIL).toBe(7)
    for (const h of [19, 20, 23, 0, 3, 6]) expect(isNight(at(h))).toBe(true)
    for (const h of [7, 8, 12, 17, 18]) expect(isNight(at(h))).toBe(false)
  })

  it('stays night across midnight', () => {
    expect(isNight(at(23, 59))).toBe(true)
    expect(isNight(new Date(2026, 10, 24, 0, 0))).toBe(true)
    expect(isNight(at(6, 59))).toBe(true)
    expect(isNight(at(7, 0))).toBe(false)
    expect(isNight(at(18, 59))).toBe(false)
  })
})

describe('the books finished in a year (D-0045 §4; the plant itself is the lemon tree now, D-0131)', () => {

  it('counts only this calendar year, and counts a re-read twice', () => {
    const books = [book({ id: 'a', finished: ['2025-12-31'] }), book({ id: 'b', finished: ['2026-01-01', '2026-06-06'] })]
    expect(finishesInYear(books, 2026)).toBe(2)
    expect(finishesInYear(books, 2025)).toBe(1)
    expect(finishesInYear(books, 2024)).toBe(0)
  })

  it('does not count a finish with no day', () => {
    expect(finishesInYear([book({ id: 'x', readCount: 3 })], 2026)).toBe(0)
  })
})

describe('the season’s decorations (D-0045 §5)', () => {
  const month = (m: number) => seasonOf(new Date(2026, m - 1, 15))

  it('gives her pumpkins, tree and flowers the months she asked for', () => {
    expect(month(10)).toBe('pumpkins')
    expect(month(12)).toBe('tree')
    for (const m of [3, 4, 5]) expect(month(m)).toBe('flowers')
  })

  it('covers every month of the year, each in exactly one band', () => {
    const bands: Record<string, number[]> = { pumpkins: [9, 10, 11], tree: [12, 1, 2], flowers: [3, 4, 5], sunflowers: [6, 7, 8] }
    const seen = new Set<number>()
    for (const [season, months] of Object.entries(bands))
      for (const m of months) {
        expect(month(m)).toBe(season)
        expect(seen.has(m)).toBe(false)
        seen.add(m)
      }
    expect(seen.size).toBe(12)
  })
})

describe('the evening light (D-0045 §3, §6)', () => {
  it('keeps the room bright by day and dims it only a little in the evening (T-0140)', () => {
    expect(roomLight(false)).toEqual({ dim: 1, key: 1, fill: 1 })
    const night = roomLight(true)
    // dimmer than the day, but the fill stays well up: it is all a lower shelf gets on a phone
    expect(night.dim).toBeLessThan(1)
    expect(night.dim).toBeGreaterThan(0.6)
    expect(night.key).toBeLessThan(1)
    expect(night.key).toBeGreaterThan(0.6)
  })

  it('leaves every dark spine on a phone at least 70 % of its daytime brightness, colour by colour, in the key light and in the shadow of the shelf above (T-0140)', () => {
    expect(spineLightFactor(false, true)).toBe(1)
    // An orange light gives a green or blue spine back less than its brightness suggests,
    // so each spine is counted in its own colour. The tone mapping takes about another
    // tenth off dark colours on screen (measured on the drawn pixels, T-0140), so the sum
    // here must reach 80 % for the screen to show 70 %.
    for (const bg of [...PALETTE, '#7a2e2e', '#8a5a2b', '#2f5d46', '#1d2a44']) {
      expect(spineLightFactor(true, true, false, bg), `${bg} in the key light`).toBeGreaterThanOrEqual(0.8)
      expect(spineLightFactor(true, true, true, bg), `${bg} in shadow`).toBeGreaterThanOrEqual(0.8)
      // and off a phone, where the viewer light adds to it
      expect(spineLightFactor(true, false, false, bg), `${bg} off a phone`).toBeGreaterThanOrEqual(0.8)
    }
    // the spine texture's gold is chosen for this much light
    expect(Math.min(spineLightFactor(true, true), spineLightFactor(true, true, true))).toBeGreaterThanOrEqual(EVENING_LIGHT)
  })

  it('keeps the evening an evening: at most 85 % of the day in the key light on a phone, in warmer colours (T-0140)', () => {
    expect(spineLightFactor(true, true)).toBeLessThanOrEqual(0.85)
    const day = roomLightColours(false)
    const night = roomLightColours(true)
    // warmer: less blue for its red
    const warmth = (hex: string) => parseInt(hex.slice(5, 7), 16) / parseInt(hex.slice(1, 3), 16)
    for (const light of ['sky', 'ground', 'ambient', 'key', 'viewer'] as const) expect(warmth(night[light])).toBeLessThan(warmth(day[light]))
  })

  it('keeps every title and gold band 4.5:1 against the darkest spines in the evening light (T-0140)', () => {
    const f = Math.min(spineLightFactor(true, true), spineLightFactor(true, true, true))
    // the spine palette, and the deep red, brown, dark green and navy of her evening screenshot
    const spines = [...PALETTE, '#7a2e2e', '#8a5a2b', '#2f5d46', '#1d2a44']
    for (const bg of spines) {
      const { ink, bands } = spineColours(bg)
      expect(contrastInLight(ink, bg, f), `ink on ${bg}`).toBeGreaterThanOrEqual(4.5)
      expect(contrastInLight(bands, bg, f), `bands on ${bg}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('darkens only the fill (to 91 %, the lowest T-0140 allows; 85 % was designed) with Fairy lights & candles on, and every spine still reads (T-0240, T-0140)', () => {
    expect(roomLight(true, true).fill).toBeCloseTo(roomLight(true).dim * GLOW_DIM, 10)
    expect(roomLight(true).fill).toBe(roomLight(true).dim)
    expect(roomLight(true, true).dim).toBe(roomLight(true).dim)
    // the key light on the books is untouched, and by day nothing changes
    expect(roomLight(true, true).key).toBe(roomLight(true).key)
    expect(roomLight(false, true)).toEqual(roomLight(false))
    // darker than the evening without it
    expect(spineLightFactor(true, true, false, undefined, true)).toBeLessThan(spineLightFactor(true, true))
    const spines = [...PALETTE, '#7a2e2e', '#8a5a2b', '#2f5d46', '#1d2a44']
    for (const bg of spines) {
      for (const lite of [true, false])
        for (const shadowed of [false, true]) expect(spineLightFactor(true, lite, shadowed, bg, true), `${bg} lite ${lite} shadow ${shadowed}`).toBeGreaterThanOrEqual(0.8)
    }
    const f = Math.min(spineLightFactor(true, true, false, undefined, true), spineLightFactor(true, true, true, undefined, true))
    expect(f).toBeGreaterThanOrEqual(EVENING_LIGHT)
    for (const bg of spines) {
      const { ink, bands } = spineColours(bg)
      expect(contrastInLight(ink, bg, f), `ink on ${bg}`).toBeGreaterThanOrEqual(4.5)
      expect(contrastInLight(bands, bg, f), `bands on ${bg}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('lights the lamp only in the evening, only with the corner on, and never on a phone', () => {
    expect(lampLightOn({ night: true, readingCorner: true, lite: false })).toBe(true)
    expect(lampLightOn({ night: false, readingCorner: true, lite: false })).toBe(false)
    expect(lampLightOn({ night: true, readingCorner: false, lite: false })).toBe(false)
    expect(lampLightOn({ night: true, readingCorner: true, lite: true })).toBe(false)
    expect(lampLightOn({ night: false, readingCorner: true, lite: true })).toBe(false)
  })
})

describe('the light on the bookcase follows the time of day (T-0227)', () => {
  it('comes from the left in the morning, a little right of the middle at midday and from the right towards evening', () => {
    const morning = daylight(at(8))
    const noon = daylight(at(13))
    const late = daylight(at(18, 30))
    expect(morning.x).toBeLessThan(0)
    expect(noon).toEqual({ key: 1, colour: ROOM_LIGHTS.key.color.day, x: 0.9, y: 0.9 })
    expect(late.x).toBeGreaterThan(noon.x)
    // lower in the morning and the late afternoon than at midday
    expect(morning.y).toBeLessThan(noon.y)
    expect(late.y).toBeLessThan(noon.y)
    // the midday key light stands where it always stood
    expect(keyLightPosition(2, noon)).toEqual(keyLightPosition(2))
  })
  it('turns warmer towards evening, and moves with the minutes (no jumps on the hour)', () => {
    const warmth = (hex: string) => parseInt(hex.slice(5, 7), 16) / parseInt(hex.slice(1, 3), 16)
    expect(warmth(daylight(at(18, 30)).colour)).toBeLessThan(warmth(daylight(at(13)).colour))
    expect(warmth(daylight(at(9)).colour)).toBeGreaterThan(warmth(daylight(at(13)).colour))
    const a = daylight(at(14, 59))
    const b = daylight(at(15, 0))
    expect(Math.abs(a.x - b.x)).toBeLessThan(0.02)
  })
  it('never dims a spine below 88 % of midday by day, so it is always lighter than the evening', () => {
    for (let h = 0; h < 24; h++) for (const m of [0, 30]) {
      const d = daylight(at(h, m))
      expect(d.key).toBeGreaterThanOrEqual(0.88)
      expect(d.key).toBeLessThanOrEqual(1)
      expect(d.key).toBeGreaterThan(roomLight(true).key)
    }
  })
})
