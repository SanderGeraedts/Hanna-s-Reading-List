import { describe, expect, it } from 'vitest'
import { PLAY_KINDS, PLAY_PLACE, PLAY_SECS, PLAY_SLOT, playAt, playLine, playPlace, playWeights, playingAt } from './denPlay'
import type { PlayMoment } from './denPlay'
import { TRAITS, traitOf } from './personality'
import { CURRENT_RANGE } from './denRoam'
import { BOWL_RADIUS } from './denProps'
import { BOWL_SPOT, DEN_SPOTS } from '#/components/creatures/shopModels'

const pet = (id: string, hatchDay = '2026-01-01') => ({ id, name: id.toUpperCase(), hatchDay })
/** a pet id with this personality */
const withTrait = (trait: string, not: string[] = []) => {
  for (let i = 0; i < 500; i++) if (traitOf({ id: `p${i}` }).id === trait && !not.includes(`p${i}`)) return `p${i}`
  throw new Error(trait)
}
const DAY = '2026-12-03'
const moments = (pets: ReturnType<typeof pet>[], days = 20, slots = 60) => {
  const out: PlayMoment[] = []
  for (let d = 1; d <= days; d++) for (let s = 0; s < slots; s++) {
    const m = playAt(pets, `2026-11-${String(d).padStart(2, '0')}`, s)
    if (m) out.push(m)
  }
  return out
}

describe('her creatures play together in the den (Hanna, 3 December 2026)', () => {
  it('needs two pets, and is the same for the same day and slot', () => {
    expect(playAt([pet('a')], DAY, 3)).toBeNull()
    for (let s = 0; s < 30; s++) expect(playAt([pet('a'), pet('b')], DAY, s)).toEqual(playAt([pet('b'), pet('a')], DAY, s))
  })

  it('plays every game, two different pets each time, inside its slot', () => {
    const all = moments([pet('a'), pet('b'), pet('c')])
    expect(new Set(all.map((m) => m.kind))).toEqual(new Set(PLAY_KINDS))
    for (const m of all) {
      expect(m.a).not.toBe(m.b)
      expect(m.to - m.from).toBe(PLAY_SECS[m.kind])
      expect(m.from).toBeGreaterThanOrEqual(0)
      expect(m.to).toBeLessThanOrEqual(PLAY_SLOT)
    }
  })

  it('best buddies play more often, and mostly with each other', () => {
    // hatched one after the other, together for more than 30 days: buddies
    const buddies = [pet('a', '2026-01-01'), pet('b', '2026-01-02'), pet('c', '2026-11-20')]
    const fresh = [pet('a', '2026-11-20'), pet('b', '2026-11-21'), pet('c', '2026-11-22')]
    const withBuddies = moments(buddies)
    const without = moments(fresh)
    expect(withBuddies.length).toBeGreaterThan(without.length)
    const ab = withBuddies.filter((m) => [m.a, m.b].sort().join() === 'a,b')
    expect(ab.length / withBuddies.length).toBeGreaterThan(0.5)
    expect(ab.every((m) => m.buddies)).toBe(true)
    expect(without.some((m) => m.buddies)).toBe(false)
  })

  it('a sleepy pet naps more, a playful one chases more', () => {
    const sleepy = withTrait('sleepy')
    const playful = withTrait('playful')
    const plain = withTrait('brave')
    const plain2 = withTrait('brave', [plain])
    const count = (ids: string[], kind: string) => moments(ids.map((id) => pet(id)), 30).filter((m) => m.kind === kind).length
    expect(count([sleepy, plain], 'pile')).toBeGreaterThan(count([plain, plain2], 'pile'))
    expect(count([playful, plain], 'chase')).toBeGreaterThan(count([sleepy, plain2], 'chase'))
    expect(playWeights({ id: sleepy }, { id: plain }).pile).toBeGreaterThan(playWeights({ id: plain }, { id: plain2 }).pile)
    expect(TRAITS.length).toBeGreaterThan(3)
  })

  it('plays on open rug: inside the big pet’s range, clear of the bowl and the toy', () => {
    for (const kind of PLAY_KINDS) {
      const m: PlayMoment = { kind, a: 'a', b: 'b', buddies: false, from: 0, to: PLAY_SECS[kind], ...PLAY_PLACE[kind] }
      for (let t = 0; t < PLAY_SECS[kind]; t += 0.25)
        for (const id of ['a', 'b']) {
          const p = playPlace(m, id, t)
          expect(Math.abs(p.x), `${kind} ${id} ${t}`).toBeLessThanOrEqual(CURRENT_RANGE.x)
          expect(p.z).toBeGreaterThanOrEqual(CURRENT_RANGE.zMin)
          expect(p.z).toBeLessThanOrEqual(CURRENT_RANGE.zMax)
          expect(Math.hypot(p.x - BOWL_SPOT[0], p.z - BOWL_SPOT[2])).toBeGreaterThan(BOWL_RADIUS)
          expect(Math.hypot(p.x - DEN_SPOTS.toy[0], p.z - DEN_SPOTS.toy[2])).toBeGreaterThan(0.25)
        }
    }
  })

  it('the two face each other to wave, and wave only once they are there', () => {
    const m: PlayMoment = { kind: 'wave', a: 'a', b: 'b', buddies: false, from: 0, to: PLAY_SECS.wave, x: 0.55, z: 0.15 }
    const a = playPlace(m, 'a', 2)
    const b = playPlace(m, 'b', 2)
    expect(a.pose).toBe('wave')
    expect(a.x).toBeLessThan(b.x)
    expect(Math.sin(a.turn)).toBeGreaterThan(0.5)
    expect(Math.sin(b.turn)).toBeLessThan(-0.5)
    expect(playPlace(m, 'a', 0.2).pose).toBe('sit')
  })

  it('a pet knows when it is playing, on the den’s clock', () => {
    const pets = [pet('a'), pet('b')]
    let found = false
    for (let s = 0; s < 40 && !found; s++) {
      const m = playAt(pets, DAY, s)
      if (!m) continue
      found = true
      const mid = s * PLAY_SLOT + m.from + 1
      expect(playingAt(pets, DAY, m.a, mid)?.m).toEqual(m)
      expect(playingAt(pets, DAY, m.b, mid)?.k).toBeCloseTo(1)
      expect(playingAt(pets, DAY, m.a, s * PLAY_SLOT + m.to + 0.5)).toBeNull()
      expect(playLine(m, (id) => id.toUpperCase())).toMatch(/^[AB] and [AB] are /)
    }
    expect(found).toBe(true)
  })
})
