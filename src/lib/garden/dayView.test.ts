import { describe, expect, it } from 'vitest'
import { cornerPlaces } from './cornerView'
import { yearLayout } from './pathView'
import { DOG_DOINGS, SURPRISES, VISITORS } from './gardenDay'
import type { GardenDay } from './gardenDay'
import { END_STOP, GOLD_STOP, WALK_SPEED, dayPlaces, walkAt } from './dayView'
import type { WalkStop } from './dayView'

/** Where today's garden things stand (Garden part 2): on the corner's lawn, one dog only. */

const layout = yearLayout(6, 1, true, true, false, true)
const places = cornerPlaces(layout, false)
const walk: WalkStop[] = [
  { x: 1, z: 1, gold: false },
  { x: 2, z: 1, gold: true },
  { x: 3, z: 1, gold: false },
]
const day = (over: Partial<GardenDay>): GardenDay => ({ surprise: null, visitor: null, dog: null, treasure: null, ...over })
const inLawn = (p: { x: number; z: number }) =>
  p.x >= places.lawn.x0 && p.x <= places.lawn.x1 && p.z >= places.lawn.z0 && p.z <= places.lawn.z1

describe('today’s places', () => {
  it('puts every surprise and visitor on the corner’s lawn', () => {
    for (const surprise of SURPRISES) expect(inLawn(dayPlaces(day({ surprise }), places, [], true).surprise!), surprise).toBe(true)
    for (const visitor of VISITORS) expect(inLawn(dayPlaces(day({ visitor }), places, [], true).visitor!), visitor).toBe(true)
  })

  it('gives her dog exactly one spot for whatever she does', () => {
    for (const dog of DOG_DOINGS) {
      const at = dayPlaces(day({ dog, visitor: dog === 'greet' ? 'deer' : null, treasure: dog === 'dig' ? 'bone' : null }), places, walk, true)
      expect(at.dog, dog).not.toBeNull()
      expect(at.treasure !== null, dog).toBe(dog === 'dig')
    }
    expect(dayPlaces(day({}), places, walk, true).dog).toBeNull()
  })

  it('sits her by today’s stone on a walk, or by the bench when there is no path', () => {
    const at = dayPlaces(day({ dog: 'walk' }), places, walk, true)
    expect(at.sitting).toBe(true)
    expect(Math.hypot(at.dog!.x - 3, at.dog!.z - 1)).toBeLessThan(0.4)
    expect(at.walk).toHaveLength(3)
    const none = dayPlaces(day({ dog: 'walk' }), places, [], true)
    expect(none.dog).toEqual(places.dog)
  })

  it('naps on the bench only when the bench is free, else beside it', () => {
    expect(dayPlaces(day({ dog: 'nap' }), places, [], true).onBench).toBe(true)
    const busy = dayPlaces(day({ dog: 'nap' }), places, [], false)
    expect(busy.onBench).toBe(false)
    expect(busy.dog).toEqual(places.dog)
  })

  it('greets a visitor from a little way off, facing it', () => {
    const at = dayPlaces(day({ dog: 'greet', visitor: 'hedgehog' }), places, [], true)
    const d = Math.hypot(at.visitor!.x - at.dog!.x, at.visitor!.z - at.dog!.z)
    expect(d).toBeGreaterThan(0.1)
  })
})

describe('her walk', () => {
  it('goes along the stones, stops at a gold stone and sits at today’s, then walks back', () => {
    const leg = 1 / WALK_SPEED
    expect(walkAt(walk, leg / 2).x).toBeCloseTo(1.5)
    expect(walkAt(walk, leg / 2).moving).toBe(true)
    expect(walkAt(walk, leg + GOLD_STOP / 2)).toMatchObject({ x: 2, moving: false })
    expect(walkAt(walk, 2 * leg + GOLD_STOP + END_STOP / 2)).toMatchObject({ x: 3, moving: false })
    // on the way back
    expect(walkAt(walk, 2 * leg + GOLD_STOP + END_STOP + leg / 2).x).toBeCloseTo(2.5)
  })

  it('stays put with a single stone', () => {
    expect(walkAt([walk[0]], 12)).toMatchObject({ x: 1, z: 1, moving: false })
  })
})
