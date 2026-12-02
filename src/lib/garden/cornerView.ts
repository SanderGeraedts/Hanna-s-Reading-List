import type { GardenLayout } from './view'
import { CORNER_LAWN, MUSIC_LAWN } from './pathView'
import { POND_MAX } from './corner'

/**
 * Where the reading corner stands (Garden part 1), in garden units: on its own lawn below the
 * beds (`yearLayout(…, corner)`), above the music lawn when there is one, clear of the beds and
 * their spot buttons, the path, and the shed and beehive in the bottom corners. The tree at the
 * back on the left, the bench in front of its trunk, her dog lying beside the bench, the pond on
 * the right. Only arithmetic: both garden views draw from it.
 */

/** Clear of the potting shed and the beehive in the bottom corners, as the music lawn. */
const SIDE = 1.35
/** Without a music lawn the corner's lawn ends above the brook. */
const BROOK = 0.55

export interface CornerPlaces {
  lawn: { x0: number; z0: number; x1: number; z1: number }
  tree: { x: number; z: number }
  bench: { x: number; z: number }
  /** where her dog lies: beside the bench (part 2 may walk her elsewhere) */
  dog: { x: number; z: number; turn: number }
  pond: { x: number; z: number }
}

/** The corner's lawn: the strip of grass the corner added, above the music lawn or the brook. */
export function cornerBox(layout: GardenLayout, music = false) {
  const z1 = layout.stripZ - (music ? MUSIC_LAWN : BROOK)
  const z0 = layout.stripZ - (music ? MUSIC_LAWN : 0) - CORNER_LAWN
  return { x0: SIDE, z0, x1: layout.width - SIDE, z1 }
}

/** Where the tree, the bench, the dog and the pond stand. */
export function cornerPlaces(layout: GardenLayout, music = false): CornerPlaces {
  const lawn = cornerBox(layout, music)
  const mid = (lawn.z0 + lawn.z1) / 2
  const tree = { x: lawn.x0 + 0.75, z: lawn.z0 + 0.7 }
  const bench = { x: tree.x + 0.45, z: tree.z + 0.55 }
  const dog = { x: bench.x + 0.55, z: bench.z + 0.08, turn: -0.5 }
  // the pond on the right, as far from the dog as the lawn allows, never past the lawn's edge
  const pond = { x: Math.max(dog.x + 0.35 + POND_MAX, lawn.x1 - POND_MAX), z: mid }
  return { lawn, tree, bench, dog, pond }
}
