/**
 * Everything in the room answers a tap a little (T-0287, D-0174): what counts as a tap, who gets it, and how
 * far a thing has moved. Books always win; what opens something keeps doing only that. No three.js here.
 */

/** A press that moved further than this (px), or was held longer (ms), is a drag, a swipe or a hold: never a tap. */
export const TAP = { mouse: { px: 5, ms: 500 }, touch: { px: 8, ms: 350 } } as const

/** How far around the middle of a tap a book still counts as touched (px): half a finger, or a few pixels of a pointer. */
export const REACH = { mouse: 7, touch: 22 } as const

export interface Press {
  x: number
  y: number
  /** ms */
  t: number
  touch: boolean
}

export const isTap = (down: Press, up: { x: number; y: number; t: number }): boolean => {
  const most = down.touch ? TAP.touch : TAP.mouse
  return Math.hypot(up.x - down.x, up.y - down.y) <= most.px && up.t - down.t <= most.ms
}

/** The points a tap looks at, from its middle outwards: nearer ones come first. */
export function tapPoints(touch: boolean): Array<[number, number]> {
  const r = touch ? REACH.touch : REACH.mouse
  const ring = (share: number) => Array.from({ length: 8 }, (_, i): [number, number] => [Math.cos((i * Math.PI) / 4) * r * share, Math.sin((i * Math.PI) / 4) * r * share])
  return [[0, 0], ...ring(0.5), ...ring(1)]
}

/** What lies under one point of the tap. */
export interface Under {
  /** a book on the shelf */
  book?: string
  /** the place of a book still on its way back to it: nothing of it is there to touch yet */
  away?: string
  /** something that does its own thing on a tap (a picture frame, the dartboard, her dog) */
  own?: boolean
  /** a thing in the room that answers with a small move */
  thing?: string
  /** it is in front of the books and takes the tap itself (the ladder's wood, the lemon tree) */
  front?: boolean
}

/** What a tap does, from what lies under its points (the middle first): open a book, move a thing, or nothing new. */
export function tapAnswer(points: readonly Under[]): { open: string } | { move: string } | null {
  const middle = points[0]
  if (!middle) return null
  // the ladder and the lemon tree take their own taps already, and move with it
  if (middle.front && middle.thing) return { move: middle.thing }
  // a book, or something that opens, has its own tap
  if (middle.book || middle.own) return null
  if (middle.away) return { open: middle.away }
  // a book within a finger's width opens, also when nothing else is there: the view may still be easing back under a quick tap
  const book = points.find((p) => p.book)?.book
  const thing = points.find((p) => p.thing)?.thing
  return book ? { open: book } : thing ? { move: thing } : null
}

// ---- how far things move, `k` from 0 (the tap) to 1 (at rest again) ----

/** seconds each movement takes (T-0287 Design) */
export const TAP_SECONDS = { lamp: 0.6, fire: 1.2, curtain: 1.4, toy: 0.8, mug: 1, sway: 0.8 } as const

/** out, back past the middle, a last little sway: -1 to 1, and 0 at both ends */
export const swayAt = (k: number): number => (k <= 0 || k >= 1 ? 0 : (Math.sin(k * 3 * Math.PI) * (1 - k)) / 0.84)

/** a toy tips its head, hops, tips the other way: the tip in radians, the hop in metres */
export const toyAt = (k: number): { tip: number; hop: number } =>
  k <= 0 || k >= 1 ? { tip: 0, hop: 0 } : { tip: 0.2 * Math.sin(2 * Math.PI * k), hop: 0.022 * Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.28) / 0.44))) }

/** up quickly and down slowly, 0 to 1 */
export const flareAt = (k: number): number => (k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k ** 0.6))

/** one spark over the fire: how far up it is (0 to 1) and how big, `i` its number */
export function sparkAt(k: number, i: number): { up: number; size: number } {
  const t = (k - 0.12 - (i % 5) * 0.07) / 0.55
  return t <= 0 || t >= 1 ? { up: 0, size: 0 } : { up: t, size: 1 - t }
}

// ---- the lamp's switch ----

/** 'off': she put it out; 'on': she lit it by day; null: it follows the evening (D-0168) */
export type LampSwitch = 'on' | 'off' | null

/** How far the lamp is lit; `lamps`: how far the evening's lights are on. */
export const lampLit = (s: LampSwitch, lamps: number): number => (s === 'off' ? 0 : s === 'on' ? 1 : lamps)

/** A tap on the lamp: out when it is lit, else on. By day "out" is just the day again, so it still comes on at dusk. */
export const lampTap = (s: LampSwitch, lamps: number): LampSwitch => (lampLit(s, lamps) > 0 ? (lamps > 0 ? 'off' : null) : lamps > 0 ? null : 'on')
