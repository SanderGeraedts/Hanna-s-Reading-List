import { frontRow, hiddenPart } from './gardenJobs'
import type { GardenMap, MapPlant } from './mapLayout'
import { grazing } from './mapLife'
import { boxOf } from './mapThings'
import type { Box, GardenScene, MapThing } from './mapThings'

/**
 * What moves in the garden (T-0289 Design §5): eight swaying plants and a few grazing sheep, each on a
 * small canvas of its own above the painting. Only things nothing stands before can lie on top, so
 * they are the front ones; the big painting leaves them out and is never painted again for them.
 */

export interface Mover {
  key: string
  kind: 'sway' | 'graze'
  /** what the big painting leaves out */
  leave: MapThing[]
  /** what is painted on each of its canvases: one, or two that take turns */
  poses: MapThing[][]
  /** the part of the stage the canvases show */
  box: Box
  /** where it stands, shares of the box */
  foot: { x: number; y: number }
  /** which of its kind it is, so no two move together */
  nth: number
}

export const MOST_SWAY = 8
const MOST_GRAZE = 3

/** the signs lie over everything */
const signOver = (scene: GardenScene, b: Box) => {
  const [w, h] = scene.shape.id === 'wide' ? [40, 14] : [31, 10]
  return scene.signs.some((s) => s.x + w > b.x0 && s.x - w < b.x1 && s.y + h > b.y0 && s.y - h < b.y1)
}

export function gardenMovers<P extends MapPlant>(scene: GardenScene, map: GardenMap<P>): Mover[] {
  const standing = scene.things.filter((t) => !t.flat)
  const free = (t: MapThing, mine: readonly MapThing[]) => {
    const b = boxOf(t)
    return !!b && !signOver(scene, b) && hiddenPart(t, standing.slice(standing.indexOf(t) + 1).filter((o) => !mine.includes(o))) < 0.12
  }
  const mover = (kind: Mover['kind'], key: string, leave: MapThing[], poses: MapThing[][], nth: number, room: number): Mover | null => {
    const all = poses.flat().flatMap((t) => boxOf(t) ?? [])
    if (!all.length) return null
    const box = {
      x0: Math.min(...all.map((b) => b.x0)) - room,
      y0: Math.min(...all.map((b) => b.y0)) - room,
      x1: Math.max(...all.map((b) => b.x1)) + room,
      y1: Math.max(...all.map((b) => b.y1)) + room,
    }
    const t = leave[0]
    return { key, kind, leave, poses, box, foot: { x: (t.x - box.x0) / (box.x1 - box.x0), y: (t.y - box.y0) / (box.y1 - box.y0) }, nth }
  }
  const out: (Mover | null)[] = []
  let n = 0
  for (const c of map.corners) {
    const front = new Set(frontRow(c.plants, scene.season).map((p) => p.plant.id))
    const all = standing
      .filter((t) => t.plant && front.has(t.plant) && t.name !== 'sprout')
      .map((t) => ({ t, parts: standing.filter((o) => o.of === t.plant) }))
      .filter(({ t, parts }) => free(t, parts))
      // the tall ones: a low plant hardly shows that it sways
      .sort((a, b) => height(b.t) - height(a.t) || a.t.x - b.t.x)
    for (const { t, parts } of all.slice(0, MOST_SWAY / 4)) out.push(mover('sway', `sway-${t.plant}`, [t, ...parts], [[t, ...parts]], n++, 3))
  }
  const sheep = standing.filter((t) => t.name.startsWith('sheep-') && free(t, []))
  sheep.slice(0, MOST_GRAZE).forEach((t, i) => {
    const other = grazing(t)
    out.push(mover('graze', `graze-${i}`, [t], [[t], [other]], i, 1))
  })
  return out.filter((m): m is Mover => !!m)
}

const height = (t: MapThing) => {
  const b = boxOf(t)!
  return b.y1 - b.y0
}
