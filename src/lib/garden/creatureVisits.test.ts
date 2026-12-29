import { describe, expect, it } from 'vitest'
import { addDays } from '../creatures/days'
import { traitOf } from '../creatures/personality'
import { gardenVisits, ownDoing, visitLine, visitPreviewOf } from './creatureVisits'
import type { VisitInput } from './creatureVisits'

const pet = (id: string, hatchDay = '2026-11-25') => ({ id, name: id.toUpperCase(), hatchDay })
const base: VisitInput = { pets: [pet('a'), pet('b'), pet('c')], day: '2026-07-01', season: 'summer', night: false, pond: { frozen: false }, dog: null, kindness: new Set() }
const days = (n: number, from = '2026-06-01') => Array.from({ length: n }, (_, i) => addDays(from, i))
const withTrait = (trait: string) => {
  for (let i = 0; i < 500; i++) if (traitOf({ id: `p${i}` }).id === trait) return `p${i}`
  throw new Error(trait)
}

describe('her creatures explore the garden (Hanna, 3 December 2026)', () => {
  it('one or two a day, the same all day, none without pets', () => {
    expect(gardenVisits({ ...base, pets: [] })).toEqual([])
    const counts = new Set<number>()
    for (const day of days(40)) {
      const v = gardenVisits({ ...base, day })
      expect(v).toEqual(gardenVisits({ ...base, day, pets: [...base.pets].reverse() }))
      expect(new Set(v.map((x) => x.petId)).size).toBe(v.length)
      counts.add(v.length)
    }
    expect(counts).toEqual(new Set([1, 2]))
  })

  it('splashes only at a pond that is there and not frozen', () => {
    for (const day of days(60)) {
      for (const pond of [null, { frozen: true }]) expect(gardenVisits({ ...base, day, pond }).some((v) => v.doing === 'splash')).toBe(false)
    }
    expect(days(60).some((day) => gardenVisits({ ...base, day }).some((v) => v.doing === 'splash'))).toBe(true)
  })

  it('sleeps under the reading tree at night', () => {
    for (const day of days(20)) expect(gardenVisits({ ...base, day, night: true, kindness: new Set(['water']) }).every((v) => v.doing === 'tree')).toBe(true)
    expect(visitLine([{ petId: 'a', name: 'Pip', doing: 'tree' }], 'summer', true)).toBe('Pip is asleep under the reading tree.')
  })

  it('personality colours it: a curious one sniffs more, a sleepy one sits under the tree more', () => {
    const curious = withTrait('curious')
    const sleepy = withTrait('sleepy')
    const count = (id: string, doing: string) => days(200).filter((day) => ownDoing({ id }, { day, night: false, pond: { frozen: false } }) === doing).length
    expect(count(curious, 'sniff')).toBeGreaterThan(count(sleepy, 'sniff'))
    expect(count(sleepy, 'tree')).toBeGreaterThan(count(curious, 'tree'))
  })

  it('best buddies come out together and do the same thing', () => {
    const buddies = [pet('a', '2026-01-01'), pet('b', '2026-01-02')]
    for (const day of days(30)) {
      const v = gardenVisits({ ...base, pets: buddies, day })
      expect(v).toHaveLength(2)
      expect(v[0].doing).toBe(v[1].doing)
    }
    expect(visitLine([{ petId: 'a', name: 'Pip', doing: 'splash' }, { petId: 'b', name: 'Bo', doing: 'splash' }], 'summer', false)).toBe('Pip and Bo are splashing at the pond together.')
  })

  it('plays with her dog sometimes, only when she is out doing something to join', () => {
    const games = (dog: VisitInput['dog'], walking = false) => days(80).filter((day) => gardenVisits({ ...base, day, dog, walking }).some((v) => v.doing.startsWith('dog-'))).length
    expect(games(null)).toBe(0)
    expect(games('rest')).toBe(0)
    expect(games('greet')).toBe(0)
    expect(games('walk', false)).toBe(0)
    const chase = games('butterflies')
    expect(chase).toBeGreaterThan(10)
    expect(chase).toBeLessThan(80)
    expect(days(80).some((day) => gardenVisits({ ...base, day, dog: 'roll' }).some((v) => v.doing === 'dog-roll'))).toBe(true)
    expect(days(80).some((day) => gardenVisits({ ...base, day, dog: 'walk', walking: true }).some((v) => v.doing === 'dog-walk'))).toBe(true)
  })

  it('helps with today’s kindness: waters, carries a leaf, scatters seed', () => {
    for (const day of days(20)) {
      expect(gardenVisits({ ...base, day, kindness: new Set(['water', 'seed']) }).some((v) => v.doing === 'water')).toBe(true)
      expect(gardenVisits({ ...base, day, kindness: new Set(['sweep']) }).some((v) => v.doing === 'leaf')).toBe(true)
      expect(gardenVisits({ ...base, day, kindness: new Set(['seed']) }).some((v) => v.doing === 'seed')).toBe(true)
      expect(gardenVisits({ ...base, day }).some((v) => ['water', 'leaf', 'seed'].includes(v.doing))).toBe(false)
    }
  })

  it('says what each one does, with its own name', () => {
    expect(visitLine([], 'summer', false)).toBe('')
    expect(visitLine([{ petId: 'a', name: 'Pip', doing: 'splash' }], 'summer', false)).toBe('Pip is splashing at the pond.')
    expect(visitLine([{ petId: 'a', name: 'Pip', doing: 'sniff' }], 'winter', false)).toBe('Pip is sniffing round the winter beds.')
    expect(
      visitLine(
        [
          { petId: 'a', name: 'Pip', doing: 'dog-chase' },
          { petId: 'b', name: 'Bo', doing: 'water' },
        ],
        'summer',
        false,
      ),
    ).toBe('Pip is chasing your dog round the lawn. Bo is helping you water the plants.')
  })

  it('a dev preview can pick what the first one does, and bring a second', () => {
    const v = gardenVisits(base)
    expect(visitPreviewOf('pet-splash', v, base.pets)[0].doing).toBe('splash')
    expect(visitPreviewOf('pet-chase', v, base.pets)[0].doing).toBe('dog-chase')
    expect(visitPreviewOf('pets-2', [v[0]], base.pets)).toHaveLength(2)
    expect(visitPreviewOf('pets-off', v, base.pets)).toEqual([])
    expect(visitPreviewOf('rainbow', v, base.pets)).toEqual(v)
  })
})
