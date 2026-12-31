import type { Book } from './library'
import { allFinishes } from './stats'
import { localDay } from './library'
import { lookSeason } from './seasonLook'

/**
 * The cosy room extras that need to know something (D-0045): what time it is,
 * how much she has read this year and which season it is. The clock is read
 * here and nowhere else, so nothing in the 3D scene decides for itself whether
 * it is night.
 */

/**
 * Bedtime starts at 19:00 and ends at 07:00, by the device's own clock (D-0045 §3): the tray and pillow,
 * her dog asleep, the sounds and the bookshop. The room's light follows the real dark instead (D-0168, roomMoment.ts).
 */
export const NIGHT_FROM = 19
export const NIGHT_UNTIL = 7

/** Is it evening or night where she is? True from 19:00 through to 06:59. */
export function isNight(now: Date = new Date()): boolean {
  const h = now.getHours()
  return h >= NIGHT_FROM || h < NIGHT_UNTIL
}

/**
 * The warm LED strip under each shelf board (BOOKS A, Hanna 29 November): it lifts the books
 * below it, stronger in the evening, so the room can go dark while the books glow softly and
 * stay readable. A share of each book's own colours added on top of the room's light (an
 * emissive lift, not a light: no work per pixel on a phone); it never recolours a spine (D-0027).
 */
export const SHELF_LIGHT = { day: 0.12, night: 0.2, colour: '#ffd29a' } as const

/** How strongly the shelf light lifts the books; `lamps`: how far the evening's lights are on, 0 to 1. */
export const shelfLightLevel = (lamps: number): number => SHELF_LIGHT.day + (SHELF_LIGHT.night - SHELF_LIGHT.day) * lamps

/**
 * Whether the floor lamp lights its corner. Only in the evening, only with the
 * reading corner switched on, and **never on a phone**, where every light costs
 * work on every pixel (D-0045 §3, T-0003).
 */
export const lampLightOn = (o: { night: boolean; readingCorner: boolean; lite: boolean }) => o.night && o.readingCorner && !o.lite

/** How many books she finished in that calendar year, counting every finish, as the dashboard does. */
export function finishesInYear(books: Book[], year: number): number {
  let n = 0
  for (const f of allFinishes(books)) if (f.day && Number(f.day.slice(0, 4)) === year) n++
  return n
}

export type Season = 'pumpkins' | 'tree' | 'flowers' | 'sunflowers'

/**
 * The season's decorations, in four bands so there is always something to see
 * (D-0045 §5): her pumpkins, tree and flowers keep the months she asked for
 * them in, and summer and deep winter get one each. They switch on the first day of the season
 * (Hanna, 5 December 2026) by the garden's seasons (`lookSeason`), the one source of truth.
 */
const ROOM_SEASON = { autumn: 'pumpkins', winter: 'tree', spring: 'flowers', summer: 'sunflowers' } as const

export function seasonOf(now: Date = new Date()): Season {
  return ROOM_SEASON[lookSeason(localDay(now))]
}
