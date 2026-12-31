import { mixHex } from './mixHex'
import { dayShare, isDark, lampShare, sunHeight } from './daylight'

/**
 * The light in the book room follows the real day (T-0286, D-0168): morning, afternoon, evening from
 * when it really gets dark, and a quiet night from half past ten. The only place that decides which it is
 * and what the lights do then; worked out from the clock alone (daylight.ts), so no place is asked for.
 *
 * Everything glides: the lights are always a mix between two looks, so the minute's tick is never seen.
 */

export type DayPart = 'morning' | 'afternoon' | 'evening' | 'night'

export interface RoomMoment {
  part: DayPart
  /** the sun is down */
  dark: boolean
  /** how far lamp, shelf light, fairy lights, candles and fire are on: over the last ten minutes before sunset, so they lift the books while the daylight still goes (0 to 1) */
  lamps: number
  /** 0 at sunrise to 1 at sunset */
  day: number
  /** how much of the evening light is there: 0 by day, 1 once it is dark */
  evening: number
  /** how much of that evening is the quiet night */
  night: number
  /** how strongly the sun shines in: all of it once it is well up, gone at sunset */
  sun: number
  /** how strongly the moon shines in: the quiet night's, going out before the sun comes up */
  moon: number
}

const clamp = (v: number) => Math.min(1, Math.max(0, v))
/** 0 to 1 between `a` and `b`, easing in and out */
const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** The quiet night, by her clock in hours: it glides in round 22:30 and out round 07:00 (a dark winter morning after that is lamplight again). */
export const QUIET = { from: 22.5, until: 7, glide: 1 / 6 } as const
/** the sun's height where the evening light starts to come in; it is all there at sunset, about 25 minutes later */
const DUSK_FROM = 2.5
const SUNSET = -0.833
// the patches of sun and moon are the clearest light in the room, so they take longer than the rest: about three quarters of an hour
const SUN_FULL = SUNSET + 6.5
const MOON_GONE = SUNSET - 6

/** `h` is what her own clock says, in hours: the quiet night goes by that, everything else by the Dutch sun. */
export function roomMoment(now: Date, h = now.getHours() + now.getMinutes() / 60): RoomMoment {
  const dark = isDark(now)
  const day = dayShare(now)
  const evening = dark ? 1 : 1 - ease(SUNSET, DUSK_FROM, sunHeight(now))
  const night = h >= 12 ? ease(QUIET.from - QUIET.glide, QUIET.from + QUIET.glide, h) : 1 - ease(QUIET.until - QUIET.glide, QUIET.until + QUIET.glide, h)
  const moon = (h >= 12 ? ease(QUIET.from - QUIET.glide, QUIET.from + 3 * QUIET.glide, h) : 1 - ease(QUIET.until - 3 * QUIET.glide, QUIET.until + QUIET.glide, h)) * (1 - ease(MOON_GONE, SUNSET, sunHeight(now)))
  return { part: dark ? (night >= 0.5 ? 'night' : 'evening') : day < 0.5 ? 'morning' : 'afternoon', dark, lamps: Math.round(lampShare(now) * 20) / 20, day, evening, night, sun: ease(SUNSET, SUN_FULL, sunHeight(now)), moon }
}

// ---------------------------------------------------------------------------
// The lights
// ---------------------------------------------------------------------------

interface Light {
  colour: string
  power: number
}

/** What every light in the room does at one moment, the numbers `Lights` in BookshelfScene uses. */
export interface RoomLook {
  /** the light from above and from below */
  sky: Light & { ground: string }
  ambient: Light
  /** the light on the books, with its place: x from the case's middle, y over the case's top */
  key: Light & { x: number; y: number }
  /** the reading lamp at the top left, never on a phone (D-0045 §3) */
  lamp: Light
  /** the soft light near the viewer, never on a phone */
  viewer: Light
  /** the window's frame and curtains, drawn unlit */
  tint: string
  /** the two layers over the drawing (EveningGlow), each as [middle, edge] in red, green, blue and strength */
  glow: [Rgba, Rgba]
  dusk: [Rgba, Rgba]
}
export type Rgba = readonly [number, number, number, number]

const CLEAR: [Rgba, Rgba] = [[255, 236, 208, 0], [255, 226, 190, 0]]
const NO_DUSK: [Rgba, Rgba] = [[246, 228, 206, 0], [196, 166, 150, 0]]

/**
 * The looks the room glides between. `plain` is the light with Day & night off, as it always was, and what
 * the spines' brightness is measured against (T-0140): by day never below 88 % of it, in the evening and at
 * night never below 80 % for any spine colour (roomMoment.test).
 */
export const LOOKS = {
  plain: {
    sky: { colour: '#ffe8cc', ground: '#4a2f1e', power: 1.3 },
    ambient: { colour: '#ffdcb4', power: 0.28 },
    key: { colour: '#ffdcae', power: 2.4, x: 0.9, y: 0.9 },
    lamp: { colour: '#ffc27a', power: 2.2 },
    viewer: { colour: '#fff4e6', power: 1.6 },
    tint: '#ffffff',
    glow: CLEAR,
    dusk: NO_DUSK,
  },
  /** clear and nearly white, low from the left */
  morning: {
    sky: { colour: '#eef0f6', ground: '#6b5a4e', power: 1.4 },
    ambient: { colour: '#fff1e2', power: 0.32 },
    key: { colour: '#fff0da', power: 2.45, x: -2.4, y: 0.55 },
    lamp: { colour: '#fff0dc', power: 1.5 },
    viewer: { colour: '#ffffff', power: 1.6 },
    tint: '#ffffff',
    glow: CLEAR,
    dusk: NO_DUSK,
  },
  noon: {
    sky: { colour: '#f8efe2', ground: '#665040', power: 1.35 },
    ambient: { colour: '#ffeedb', power: 0.3 },
    key: { colour: '#ffe9c8', power: 2.45, x: 0.9, y: 0.9 },
    lamp: { colour: '#ffeeda', power: 1.5 },
    viewer: { colour: '#fffbf5', power: 1.6 },
    tint: '#ffffff',
    glow: CLEAR,
    dusk: NO_DUSK,
  },
  /** golden and lower, from the right */
  afternoon: {
    sky: { colour: '#ffe9cb', ground: '#75563a', power: 1.3 },
    ambient: { colour: '#ffe9cc', power: 0.3 },
    key: { colour: '#ffdaa8', power: 2.5, x: 2, y: 0.6 },
    lamp: { colour: '#ffedd2', power: 1.4 },
    viewer: { colour: '#fff6ea', power: 1.55 },
    tint: '#fff0da',
    glow: CLEAR,
    dusk: NO_DUSK,
  },
  /** lamplight in warm cream, not orange */
  evening: {
    sky: { colour: '#ffe9d0', ground: '#98806a', power: 1.06 },
    ambient: { colour: '#ffeacf', power: 0.22 },
    key: { colour: '#ffe9cf', power: 1.68, x: 0.9, y: 0.9 },
    lamp: { colour: '#ffe4c0', power: 1.35 },
    viewer: { colour: '#ffeedb', power: 1.45 },
    tint: '#b9aeb4',
    glow: [[255, 236, 208, 0.1], [255, 226, 190, 0.22]],
    dusk: [[246, 228, 206, 0.2], [196, 166, 150, 0.5]],
  },
  /** quiet and a little cooler, with some moonlight */
  night: {
    sky: { colour: '#ebe0ec', ground: '#97847f', power: 1.12 },
    ambient: { colour: '#ece2ea', power: 0.24 },
    key: { colour: '#ffe2d8', power: 1.77, x: -1.2, y: 0.9 },
    lamp: { colour: '#ffeeda', power: 1.15 },
    viewer: { colour: '#fbf1fa', power: 1.42 },
    tint: '#8588b4',
    glow: CLEAR,
    dusk: [[226, 222, 232, 0.25], [140, 134, 166, 0.6]],
  },
} satisfies Record<string, RoomLook>

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Between two looks: every number and colour of them. */
function mix<T>(a: T, b: T, t: number): T {
  if (typeof a === 'number') return lerp(a, b as number, t) as T
  if (typeof a === 'string') return mixHex(a, b as string, t) as T
  if (Array.isArray(a)) return a.map((v, i) => mix(v, (b as unknown[])[i], t)) as T
  return Object.fromEntries(Object.entries(a as object).map(([k, v]) => [k, mix(v, (b as Record<string, unknown>)[k], t)])) as T
}

/** The room's lights at a moment; null (Day & night off) is the plain light at every hour. */
export function roomLook(m: RoomMoment | null): RoomLook {
  if (!m) return LOOKS.plain
  const day = m.day < 0.5 ? mix<RoomLook>(LOOKS.morning, LOOKS.noon, ease(0.2, 0.5, m.day)) : mix<RoomLook>(LOOKS.noon, LOOKS.afternoon, ease(0.5, 0.8, m.day))
  if (!m.evening) return day
  return mix(day, mix<RoomLook>(LOOKS.evening, LOOKS.night, m.night), m.evening)
}

/** Where the key light stands, for a bookcase of that height; it shines at the middle of the floor. */
export const keyLightPosition = (caseHeight: number, look: RoomLook): [number, number, number] => [look.key.x, caseHeight + look.key.y, 4.2]

/** How strongly the sun through the window falls into the room: from the left in the morning, golden on the wall late in the day. */
export function sunBeams(m: RoomMoment | null): { morning: number; afternoon: number; moon: number } {
  if (!m) return { morning: 0, afternoon: 0, moon: 0 }
  return { morning: m.sun * (1 - ease(0.36, 0.5, m.day)), afternoon: m.sun * ease(0.55, 0.72, m.day), moon: m.moon }
}

// ---------------------------------------------------------------------------
// What a spine gets of it (T-0140)
// ---------------------------------------------------------------------------

/** A colour as the renderer sees it: sRGB to linear red, green and blue. */
export function linearRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
}

/**
 * What a spine facing the camera gives back: the light it gets, colour by colour, times its own colour,
 * as a luminance. The light is half the sky's and half the ground's, the ambient, and the key light at its
 * angle unless the shelf board above shadows the spine; off a phone the viewer light too (the lamp is left
 * out: it lights its own corner). An orange light gives a green or blue spine back less than its brightness
 * suggests, so the colour matters. White (the default) measures the light itself. Only good for comparing.
 */
export function spineLight(look: RoomLook, o: { lite: boolean; shadowed?: boolean; spine?: string; caseHeight?: number }): number {
  const [x, y, z] = keyLightPosition(o.caseHeight ?? 2, look)
  const facing = z / Math.hypot(x, y, z)
  const [sky, ground, ambient, key, viewer] = [look.sky.colour, look.sky.ground, look.ambient.colour, look.key.colour, look.viewer.colour].map(linearRgb)
  const light = linearRgb(o.spine ?? '#ffffff').map((a, i) => {
    let e = look.sky.power * 0.5 * (sky[i] + ground[i]) + look.ambient.power * ambient[i]
    if (!o.shadowed) e += look.key.power * facing * key[i]
    if (!o.lite) e += look.viewer.power * viewer[i]
    return a * e
  })
  return 0.2126 * light[0] + 0.7152 * light[1] + 0.0722 * light[2]
}

/** How much of its plain daytime brightness a spine keeps in a look (T-0140). */
export const spineLightFactor = (look: RoomLook, lite: boolean, shadowed = false, spine?: string): number =>
  spineLight(look, { lite, shadowed, spine }) / spineLight(LOOKS.plain, { lite, shadowed, spine })
