import type { Book } from './library'
import { allFinishes } from './stats'

/**
 * The cosy room extras that need to know something (D-0045): what time it is,
 * how much she has read this year and which season it is. The clock is read
 * here and nowhere else, so nothing in the 3D scene decides for itself whether
 * it is night.
 */

/** Night starts at 19:00 and ends at 07:00, by the device's own clock (D-0045 §3). */
export const NIGHT_FROM = 19
export const NIGHT_UNTIL = 7

/** Is it evening or night where she is? True from 19:00 through to 06:59. */
export function isNight(now: Date = new Date()): boolean {
  const h = now.getHours()
  return h >= NIGHT_FROM || h < NIGHT_UNTIL
}

/**
 * How much of the room's daytime light is left in the evening (D-0045 §3, T-0140).
 * The fill (hemisphere and ambient) is what reaches the lower shelves, and on a
 * phone it is the only light besides the key light, so it stays well up: the
 * spines and their titles must read in the evening too. The evening shows in the
 * warmer colours of every light, the glowing lamp shade and the fairy lights,
 * more than in the darkness. The colours are only a little warmer than by day:
 * a deep orange light leaves green and blue spines near black (T-0140).
 */
export const roomLight = (night: boolean) => ({ dim: night ? 0.95 : 1, key: night ? 0.78 : 1 })

/**
 * The room's lights, the numbers `Lights` in BookshelfScene uses, here so a test
 * can add up what a spine gets and the scene cannot drift from it (T-0140).
 * Intensities are by day; `roomLight` scales them in the evening.
 */
export const ROOM_LIGHTS = {
  hemisphere: { intensity: 1.3, sky: { day: '#ffe8cc', night: '#ffe2c2' }, ground: { day: '#4a2f1e', night: '#906a38' } },
  ambient: { intensity: 0.28, color: { day: '#ffdcb4', night: '#ffd5a8' } },
  key: { intensity: 2.4, color: { day: '#ffdcae', night: '#ffd8aa' } },
  /** the soft light near the viewer, never on a phone (D-0045 §3) */
  viewer: { intensity: 1.6, color: { day: '#fff4e6', night: '#ffe8cc' } },
} as const

/**
 * The warm LED strip under each shelf board (BOOKS A, Hanna 29 November): it lifts the books
 * below it, stronger in the evening, so the room can go dark while the books glow softly and
 * stay readable. A share of each book's own colours added on top of the room's light (an
 * emissive lift, not a light: no work per pixel on a phone); it never recolours a spine (D-0027).
 */
export const SHELF_LIGHT = { day: 0.12, night: 0.2, colour: '#ffd29a' } as const

/** How strongly the shelf light lifts the books, by day or in the evening. */
export const shelfLightLevel = (night: boolean): number => (night ? SHELF_LIGHT.night : SHELF_LIGHT.day)

/** Where the key light stands, for a bookcase of that height; it shines at the middle of the floor. */
export const keyLightPosition = (caseHeight: number): [number, number, number] => [0.9, caseHeight + 0.9, 4.2]

/** The colours of the room's lights by day or in the evening. */
export function roomLightColours(night: boolean) {
  const t = night ? 'night' : 'day'
  return {
    sky: ROOM_LIGHTS.hemisphere.sky[t],
    ground: ROOM_LIGHTS.hemisphere.ground[t],
    ambient: ROOM_LIGHTS.ambient.color[t],
    key: ROOM_LIGHTS.key.color[t],
    viewer: ROOM_LIGHTS.viewer.color[t],
  }
}

/** A colour as the renderer sees it: sRGB to linear red, green and blue. */
export function linearRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
}

const luminance = ([r, g, b]: [number, number, number]) => 0.2126 * r + 0.7152 * g + 0.0722 * b

/** How bright a light's colour is, the way the renderer sees it (sRGB to linear, then luminance). */
export function lightLuminance(hex: string): number {
  return luminance(linearRgb(hex))
}

/**
 * What a spine facing the camera (normal straight at the viewer) gives back: the
 * light it gets, colour by colour, times its own colour, as a luminance. The light
 * is half the hemisphere's sky and half its ground, the ambient, and the key light
 * at its angle unless the shelf board above shadows the spine. Off a phone the
 * viewer light adds to it (the lamp is left out: it lights its own corner). An
 * orange light gives a green or blue spine back less than its brightness suggests,
 * so the colour matters (T-0140). White (the default) measures the light itself.
 * The size of the result means nothing on its own; compare evening with day.
 */
export function spineLight(o: { night: boolean; lite: boolean; shadowed?: boolean; spine?: string; caseHeight?: number }): number {
  const { dim, key } = roomLight(o.night)
  const c = roomLightColours(o.night)
  const L = ROOM_LIGHTS
  const [x, y, z] = keyLightPosition(o.caseHeight ?? 2)
  const facing = z / Math.hypot(x, y, z)
  const [sky, ground, ambient, keyC, viewer] = [c.sky, c.ground, c.ambient, c.key, c.viewer].map(linearRgb)
  const albedo = linearRgb(o.spine ?? '#ffffff')
  const light = albedo.map((a, i) => {
    let e = L.hemisphere.intensity * dim * 0.5 * (sky[i] + ground[i]) + L.ambient.intensity * dim * ambient[i]
    if (!o.shadowed) e += L.key.intensity * key * facing * keyC[i]
    if (!o.lite) e += L.viewer.intensity * dim * viewer[i]
    return a * e
  }) as [number, number, number]
  return luminance(light)
}

/**
 * How much of its daytime brightness a spine keeps in the evening (T-0140): 1 by
 * day. Without a spine colour, how much of the light itself is left.
 */
export function spineLightFactor(night: boolean, lite: boolean, shadowed = false, spine?: string): number {
  return spineLight({ night, lite, shadowed, spine }) / spineLight({ night: false, lite, shadowed, spine })
}

/**
 * Whether the floor lamp lights its corner. Only in the evening, only with the
 * reading corner switched on, and **never on a phone**, where every light costs
 * work on every pixel (D-0045 §3, T-0003).
 */
export const lampLightOn = (o: { night: boolean; readingCorner: boolean; lite: boolean }) => o.night && o.readingCorner && !o.lite

export type PlantStage = 'sprout' | 'small' | 'medium' | 'full' | 'flowering'

/** The five steps and the number of finishes each needs (D-0045 §4). */
export const PLANT_STEPS: Array<{ stage: PlantStage; from: number }> = [
  { stage: 'flowering', from: 30 },
  { stage: 'full', from: 15 },
  { stage: 'medium', from: 5 },
  { stage: 'small', from: 1 },
  { stage: 'sprout', from: 0 },
]

/** How many books she finished in that calendar year, counting every finish, as the dashboard does. */
export function finishesInYear(books: Book[], year: number): number {
  let n = 0
  for (const f of allFinishes(books)) if (f.day && Number(f.day.slice(0, 4)) === year) n++
  return n
}

/** How big the plant is: it grows with the books she finished this year, and is never nothing. */
export function plantStage(books: Book[], now: Date = new Date()): PlantStage {
  const finished = finishesInYear(books, now.getFullYear())
  return PLANT_STEPS.find((s) => finished >= s.from)!.stage
}

export type Season = 'pumpkins' | 'tree' | 'flowers' | 'sunflowers'

/**
 * The season's decorations, in four bands so there is always something to see
 * (D-0045 §5): her pumpkins, tree and flowers keep the months she asked for
 * them in, and summer and deep winter get one each.
 */
export function seasonOf(now: Date = new Date()): Season {
  const month = now.getMonth() + 1
  if (month >= 9 && month <= 11) return 'pumpkins'
  if (month === 12 || month <= 2) return 'tree'
  if (month >= 3 && month <= 5) return 'flowers'
  return 'sunflowers'
}
