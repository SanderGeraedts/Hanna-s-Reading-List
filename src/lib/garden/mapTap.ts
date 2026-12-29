import { boxOf } from './mapThings'
import type { MapStone } from './mapThings'
import type { GardenMap, MapPlant, PlacedPlant } from './mapLayout'
import { fromPath } from './mapShape'
import type { Season } from './seasons'

/**
 * What a tap on the garden means (T-0288 Design §8). On a phone sixty plants can share a corner, so no
 * plant has a square of its own. In order:
 *
 * 1. a tap on a plant's heart (the middle of its visible head) is that plant, so each one can be reached;
 * 2. a tap on a plant's leaves is the plant she sees there: the front one;
 * 3. a tap beside a plant is the one whose heart is nearest, within a finger's width.
 *
 * Distances are in px of the screen, whatever the size the garden is shown at.
 */

export const NEAR_PLANT = 44
export const NEAR_STONE = 22
const ON_HEART = 7

/** `zoom` is px of the screen per px of the stage. */
export function plantAt<P extends MapPlant>(map: GardenMap<P>, x: number, y: number, season: Season, zoom = 1): PlacedPlant<P> | null {
  let near: PlacedPlant<P> | null = null
  let least = Infinity
  let front: PlacedPlant<P> | null = null
  for (const c of map.corners)
    for (const p of c.plants) {
      const d = Math.hypot(p.heart.x - x, p.heart.y - y) * zoom
      if (d < least) {
        least = d
        near = p
      }
      const b = boxOf({ name: p.picture, season, x: p.x, y: p.y, unit: p.unit, flip: p.mirrored })
      if (!b || (front && front.y > p.y)) continue
      // its picture is about an oval: the corners of the box are air
      const ox = (x - (b.x0 + b.x1) / 2) / ((b.x1 - b.x0) * 0.46)
      const oy = (y - (b.y0 + b.y1) / 2) / ((b.y1 - b.y0) * 0.46)
      if (ox * ox + oy * oy < 1) front = p
    }
  if (least <= ON_HEART) return near
  return front ?? (least <= NEAR_PLANT ? near : null)
}

/** The gold stone a tap on the path means: the nearest within half a finger, and only on or beside the path. */
export function goldAt(map: GardenMap, stones: readonly MapStone[], x: number, y: number, zoom = 1): MapStone | null {
  const m = map.shape
  if (Math.abs(fromPath(m, x, y)) > m.band / 2 + 4) return null
  let near: MapStone | null = null
  let least = NEAR_STONE
  for (const s of stones) {
    const d = s.gold ? Math.hypot(s.x - x, s.y - y) * zoom : Infinity
    if (d <= least) {
      least = d
      near = s
    }
  }
  return near
}
