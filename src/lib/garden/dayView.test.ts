import { describe, expect, it } from 'vitest'
import { lifePlaces, lifeThings, lifeUnit, visitSpots } from './mapLife'
import { boxOf, overlap } from './mapThings'
import { VISIT_DOINGS } from './creatureVisits'
import { MAP } from './mapShape'
import { DOG_DOINGS, SURPRISES, VISITORS } from './gardenDay'
import type { GardenDay } from './gardenDay'
import { dayPlaces } from './dayView'

/** Where today's garden things stand (Garden part 2): on the corner's lawn, one dog only. */

const places = lifePlaces(MAP.tall)
const stone = { x: 3, z: 1 }
const day = (over: Partial<GardenDay>): GardenDay => ({ surprise: null, visitor: null, dog: null, treasure: null, ...over })
const inLawn = (p: { x: number; z: number }) =>
  p.x >= places.lawn.x0 && p.x <= places.lawn.x1 && p.z >= places.lawn.z0 && p.z <= places.lawn.z1

describe('today’s places', () => {
  it('puts every surprise and visitor on the corner’s lawn', () => {
    // the rainbow's foot is over the pond; the rest is on the lawn
    for (const surprise of SURPRISES.filter((s) => s !== 'rainbow')) expect(inLawn(dayPlaces(day({ surprise }), places, null, true).surprise!), surprise).toBe(true)
    for (const visitor of VISITORS) expect(inLawn(dayPlaces(day({ visitor }), places, null, true).visitor!), visitor).toBe(true)
  })

  it('gives her dog exactly one spot for whatever she does', () => {
    for (const dog of DOG_DOINGS) {
      const at = dayPlaces(day({ dog, visitor: dog === 'greet' ? 'deer' : null, treasure: dog === 'dig' ? 'bone' : null }), places, stone, true)
      expect(at.dog, dog).not.toBeNull()
      expect(at.treasure !== null, dog).toBe(dog === 'dig')
    }
    expect(dayPlaces(day({}), places, stone, true).dog).toBeNull()
  })

  it('sits her by today’s stone on a walk, or by the bench when there is no path', () => {
    const at = dayPlaces(day({ dog: 'walk' }), places, stone, true)
    expect(at.sitting).toBe(true)
    expect(Math.hypot(at.dog!.x - 3, at.dog!.z - 1)).toBeLessThan(0.4)
    const none = dayPlaces(day({ dog: 'walk' }), places, null, true)
    expect(none.dog).toEqual(places.dog)
  })

  it('naps on the bench only when the bench is free, else beside it', () => {
    expect(dayPlaces(day({ dog: 'nap' }), places, null, true).onBench).toBe(true)
    const busy = dayPlaces(day({ dog: 'nap' }), places, null, false)
    expect(busy.onBench).toBe(false)
    expect(busy.dog).toEqual(places.dog)
  })

  it('greets a visitor from a little way off, facing it', () => {
    const at = dayPlaces(day({ dog: 'greet', visitor: 'hedgehog' }), places, null, true)
    const d = Math.hypot(at.visitor!.x - at.dog!.x, at.visitor!.z - at.dog!.z)
    expect(d).toBeGreaterThan(0.1)
  })
})

describe.each(['tall', 'wide'] as const)('one of her creatures, %s', (id) => {
  it('leaves her dog and a visitor side by side, whatever she does', () => {
    const m = MAP[id]
    for (const visitor of VISITORS)
      for (const dog of DOG_DOINGS)
        for (const season of ['spring', 'winter'] as const) {
          const day: GardenDay = { surprise: null, visitor, dog, treasure: dog === 'dig' ? 'bone' : null }
          const things = lifeThings(m, { day, at: dayPlaces(day, lifePlaces(m), null, false), season, night: false, dog: ['#fff', '#fff', '#333'], creature: null, book: null })
          const [a, b] = [things.find((t) => t.name.startsWith('dog-'))!, things.find((t) => !t.name.startsWith('d') || t.name === 'deer')!].map((t) => boxOf(t)!)
          expect(overlap(a, b), `${visitor} ${dog}`).toBeLessThan(0.16)
        }
  })

  it('never sits on the deer, the fox or her dog', () => {
    const m = MAP[id]
    const u = lifeUnit(m)
    for (const visitor of VISITORS)
      for (const doing of VISIT_DOINGS.filter((d) => !d.startsWith('dog')))
        for (const night of [false, true]) {
          const day: GardenDay = { surprise: null, visitor, dog: 'greet', treasure: null }
          const at = dayPlaces(day, lifePlaces(m), null, false)
          const [spot] = visitSpots(m, [{ petId: 'p', doing } as Parameters<typeof visitSpots>[1][number]], at, night)
          for (const o of [at.visitor!, at.dog!]) expect(Math.hypot(spot.x - o.x * u, spot.y - o.z * u), `${visitor} ${doing}`).toBeGreaterThan(u * 0.7)
        }
  })
})
