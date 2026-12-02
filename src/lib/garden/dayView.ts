import type { CornerPlaces } from './cornerView'
import type { DogDoing, GardenDay, Visitor } from './gardenDay'
import type { GardenPath } from './path'
import { isGold } from './path'
import { pathPoint } from './pathView'
import type { PathFit } from './pathView'

/**
 * Where today's garden things stand (Garden part 2), in garden units, on the reading corner's lawn:
 * only arithmetic, so the 3D and the flat garden agree. The dog has one place for each thing she
 * does; on the path she walks the last stones up to today's (3D), or sits by today's stone (phone,
 * and with less motion).
 */

export interface Spot {
  x: number
  z: number
  /** which way she faces, around the vertical (0 = towards the camera) */
  turn: number
}

/** The stones she walks: at most this many, the last ones up to today's. */
export const WALK_STONES = 14

export interface WalkStop {
  x: number
  z: number
  gold: boolean
}

export interface DayPlaces {
  /** where the surprise is: the mushrooms' patch, the puddle, the rainbow's foot (over the pond) */
  surprise: { x: number; z: number; r: number } | null
  visitor: Spot | null
  /** where her dog is (sitting, lying, napping or digging) */
  dog: Spot | null
  /** the dog sits up (by a visitor, by today's stone, watching a butterfly) or lies down */
  sitting: boolean
  /** on the bench, napping in the sun */
  onBench: boolean
  /** the stones of her walk, oldest first (3D walks them; the phone sits by the last) */
  walk: WalkStop[]
  /** where the treasure lies, beside her */
  treasure: { x: number; z: number } | null
}

const clampTo = (lawn: CornerPlaces['lawn'], x: number, z: number) => ({
  x: Math.max(lawn.x0 + 0.15, Math.min(lawn.x1 - 0.15, x)),
  z: Math.max(lawn.z0 + 0.15, Math.min(lawn.z1 - 0.1, z)),
})

/** Where a visitor comes: the hedgehog under the tree, the deer at the lawn's far edge, the fox by the pond. */
export function visitorSpot(v: Visitor, p: CornerPlaces): Spot {
  if (v === 'hedgehog') return { ...clampTo(p.lawn, p.tree.x - 0.4, p.tree.z + 0.35), turn: 0.6 }
  if (v === 'deer') return { ...clampTo(p.lawn, p.lawn.x1 - 0.2, p.lawn.z0 + 0.2), turn: -0.9 }
  return { ...clampTo(p.lawn, p.pond.x - 0.2, p.lawn.z1 - 0.2), turn: -0.4 }
}

/** The stones of today's walk: the last few laid, up to today's. */
export function walkStops(path: GardenPath | null | undefined, fit: PathFit | null): WalkStop[] {
  if (!path?.stones.length || !fit) return []
  return path.stones.slice(-WALK_STONES).map((s) => {
    const at = pathPoint(fit, s.place)
    return { x: at.x, z: at.z, gold: isGold(s) }
  })
}

/** Everything of today's garden, placed. */
export function dayPlaces(day: GardenDay, p: CornerPlaces, walk: WalkStop[], benchFree: boolean): DayPlaces {
  const { lawn, tree, bench, pond } = p
  const front = lawn.z1 - 0.35
  const midX = (bench.x + pond.x) / 2
  const surprise =
    day.surprise === 'rainbow'
      ? { x: pond.x, z: pond.z - 0.2, r: 0.85 }
      : day.surprise === 'puddle'
        ? { ...clampTo(lawn, midX, front), r: 0.22 }
        : day.surprise === 'mushrooms'
          ? { ...clampTo(lawn, tree.x - 0.45, tree.z + 0.05), r: 0.2 }
          : day.surprise === 'frost'
            ? { x: (lawn.x0 + lawn.x1) / 2, z: (lawn.z0 + lawn.z1) / 2, r: (lawn.x1 - lawn.x0) / 2 }
            : null
  const visitor = day.visitor ? visitorSpot(day.visitor, p) : null
  const doing: DogDoing | null = day.dog === 'walk' && !walk.length ? 'rest' : day.dog
  let dog: Spot | null = null
  let sitting = false
  let onBench = false
  let treasure: { x: number; z: number } | null = null
  switch (doing) {
    case null:
      break
    case 'greet': {
      // sitting a little way off, facing the visitor: a hello, never a chase
      const v = visitor!
      const dx = v.x - p.dog.x
      const dz = v.z - p.dog.z
      const d = Math.hypot(dx, dz) || 1
      const keep = Math.min(0.6, d * 0.5)
      dog = { ...clampTo(lawn, v.x - (dx / d) * keep, v.z - (dz / d) * keep), turn: Math.atan2(dx, dz) }
      sitting = true
      break
    }
    case 'walk': {
      const last = walk[walk.length - 1]
      dog = { x: last.x + 0.22, z: last.z + 0.05, turn: -0.4 }
      sitting = true
      break
    }
    case 'dig':
      dog = { ...clampTo(lawn, midX - 0.1, front - 0.1), turn: 0.3 }
      treasure = { x: dog.x - 0.28, z: dog.z + 0.12 }
      break
    case 'butterflies':
      dog = { ...clampTo(lawn, midX, front - 0.2), turn: 0.8 }
      sitting = true
      break
    case 'roll':
      dog = { ...clampTo(lawn, midX + 0.1, front - 0.05), turn: 1.2 }
      break
    case 'nap':
      if (benchFree) {
        dog = { x: bench.x, z: bench.z, turn: 1.5708 }
        onBench = true
      } else dog = { ...p.dog }
      break
    case 'rest':
      dog = { ...p.dog }
      break
  }
  return { surprise, visitor, dog, sitting, onBench, walk: doing === 'walk' ? walk : [], treasure }
}

/** Her walking pace in garden units a second, and how long she stops at a gold stone and at today's. */
export const WALK_SPEED = 0.35
export const GOLD_STOP = 1.6
export const END_STOP = 3

/**
 * Where she is on her walk `t` seconds in: along the stones to today's and back again, stopping at
 * every gold stone and sitting a while at today's stone (and at the first, before she turns).
 */
export function walkAt(stops: readonly WalkStop[], t: number): { x: number; z: number; turn: number; moving: boolean } {
  if (!stops.length) return { x: 0, z: 0, turn: 0, moving: false }
  if (stops.length === 1) return { x: stops[0].x, z: stops[0].z, turn: 0, moving: false }
  // there and back: the stones, then the same stones the other way
  const route = [...stops, ...stops.slice(0, -1).reverse()]
  const legs: Array<{ from: WalkStop; to: WalkStop; walk: number; stop: number }> = []
  for (let i = 0; i < route.length - 1; i++) {
    const to = route[i + 1]
    const end = i + 1 === stops.length - 1 || i + 1 === route.length - 1
    legs.push({ from: route[i], to, walk: Math.hypot(to.x - route[i].x, to.z - route[i].z) / WALK_SPEED, stop: end ? END_STOP : to.gold ? GOLD_STOP : 0 })
  }
  const cycle = legs.reduce((n, l) => n + l.walk + l.stop, 0)
  let left = ((t % cycle) + cycle) % cycle
  for (const l of legs) {
    const turn = Math.atan2(l.to.x - l.from.x, l.to.z - l.from.z)
    if (left < l.walk) {
      const k = l.walk ? left / l.walk : 1
      return { x: l.from.x + (l.to.x - l.from.x) * k, z: l.from.z + (l.to.z - l.from.z) * k, turn, moving: true }
    }
    left -= l.walk
    if (left < l.stop) return { x: l.to.x, z: l.to.z, turn, moving: false }
    left -= l.stop
  }
  const last = stops[0]
  return { x: last.x, z: last.z, turn: 0, moving: false }
}
