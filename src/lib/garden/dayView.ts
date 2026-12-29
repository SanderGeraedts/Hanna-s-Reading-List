import type { DogDoing, GardenDay, Visitor } from './gardenDay'

/**
 * Where today's garden things stand (Garden part 2), on the free strip of lawn before the reading tree:
 * only arithmetic. The dog has one place for each thing she does; after a walk she sits by today's stone.
 */

/** The middle of the garden, in the units of the drawings over the map (`mapLife.ts`). */
export interface CornerPlaces {
  lawn: { x0: number; z0: number; x1: number; z1: number }
  tree: { x: number; z: number }
  bench: { x: number; z: number }
  /** where her dog lies: beside the bench */
  dog: { x: number; z: number; turn: number }
  pond: { x: number; z: number }
}

export interface Spot {
  x: number
  z: number
  /** which way she faces, around the vertical (0 = towards the camera) */
  turn: number
}

/** A stone of the path. */
export interface WalkStop {
  x: number
  z: number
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
  /** where the treasure lies, beside her */
  treasure: { x: number; z: number } | null
}

const clampTo = (lawn: CornerPlaces['lawn'], x: number, z: number) => ({
  x: Math.max(lawn.x0 + 0.15, Math.min(lawn.x1 - 0.15, x)),
  z: Math.max(lawn.z0 + 0.15, Math.min(lawn.z1 - 0.1, z)),
})

/** how far beside a visitor her dog is, so neither covers the other */
const APART: Record<Visitor, number> = { deer: 1, fox: 0.8, hedgehog: 0.75 }

/** Where a visitor comes: the hedgehog under the tree, the deer at the lawn's far edge, the fox by the pond. */
export function visitorSpot(v: Visitor, p: CornerPlaces): Spot {
  if (v === 'hedgehog') return { ...clampTo(p.lawn, p.tree.x - 0.4, p.tree.z + 0.35), turn: 0.6 }
  if (v === 'deer') return { ...clampTo(p.lawn, p.lawn.x1 - 0.2, p.lawn.z0 + 0.2), turn: -0.9 }
  return { ...clampTo(p.lawn, p.pond.x - 0.2, p.lawn.z1 - 0.2), turn: -0.4 }
}

/** Everything of today's garden, placed; `today` is today's stone on the path. */
export function dayPlaces(day: GardenDay, p: CornerPlaces, today: WalkStop | null, benchFree: boolean): DayPlaces {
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
  const doing: DogDoing | null = day.dog === 'walk' && !today ? 'rest' : day.dog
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
      dog = { x: today!.x + 0.22, z: today!.z + 0.05, turn: -0.4 }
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
  // never on top of the visitor: beside it, on the side with room
  if (dog && visitor && !onBench && doing !== 'walk') {
    const apart = APART[day.visitor!]
    if (Math.abs(dog.x - visitor.x) < apart) {
      const x = visitor.x - apart < lawn.x0 ? visitor.x + apart : visitor.x - apart
      if (treasure) treasure.x += x - dog.x
      dog.x = x
      if (doing === 'greet') dog.turn = Math.atan2(visitor.x - x, visitor.z - dog.z)
    }
  }
  return { surprise, visitor, dog, sitting, onBench, treasure }
}
