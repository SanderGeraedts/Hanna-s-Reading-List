import { describe, expect, it } from 'vitest'
import { addDays } from '../creatures/days'
import { SKY_WEATHER, dayLine, dogDoing, gardenDay, surpriseOf, todaysWeather, treasureOf, visitorOf } from './gardenDay'
import { weatherOf } from './weather'

/** Something new in the garden each day (Garden part 2): worked out from the day, never saved. */

const days = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

describe('weather surprises', () => {
  it('gives a rainbow on a day of showers, by day only', () => {
    expect(surpriseOf({ weather: 'shower', yesterday: 'sun', season: 'spring', night: false })).toBe('rainbow')
    expect(surpriseOf({ weather: 'shower', yesterday: 'sun', season: 'spring', night: true })).not.toBe('rainbow')
  })

  it('gives a puddle for the birds on a bright day after rain, mushrooms after rain otherwise', () => {
    expect(surpriseOf({ weather: 'sun', yesterday: 'rain', season: 'summer', night: false })).toBe('puddle')
    expect(surpriseOf({ weather: 'cloud', yesterday: 'shower', season: 'autumn', night: false })).toBe('mushrooms')
    expect(surpriseOf({ weather: 'rain', yesterday: 'cloud', season: 'autumn', night: false })).toBe('mushrooms')
  })

  it('gives frost patterns on a frosty day, and no rain surprises in winter', () => {
    expect(surpriseOf({ weather: 'frost', yesterday: 'rain', season: 'winter', night: false })).toBe('frost')
    expect(surpriseOf({ weather: 'cloud', yesterday: 'rain', season: 'winter', night: false })).toBeNull()
  })

  it('has quiet days too: a dry day after a dry day brings nothing', () => {
    expect(surpriseOf({ weather: 'sun', yesterday: 'sun', season: 'summer', night: false })).toBeNull()
  })
})

describe('visitors', () => {
  it('come now and then, about one day in three, and are the same for the same day', () => {
    const year = days('2026-01-01', 365)
    const visits = year.filter((d) => visitorOf(d, 'summer', false)).length
    expect(visits).toBeGreaterThan(80)
    expect(visits).toBeLessThan(170)
    for (const d of year.slice(0, 30)) expect(visitorOf(d, 'summer', false)).toBe(visitorOf(d, 'summer', false))
  })

  it('a hedgehog only at night and never in winter; a fox cub only in spring and summer', () => {
    const year = days('2026-01-01', 365)
    for (const d of year) {
      const night = visitorOf(d, 'autumn', true)
      expect(night === null || night === 'hedgehog').toBe(true)
      expect(visitorOf(d, 'winter', true)).toBeNull()
      expect(visitorOf(d, 'autumn', false)).not.toBe('fox')
      expect(visitorOf(d, 'summer', false)).not.toBe('hedgehog')
    }
    expect(new Set(year.map((d) => visitorOf(d, 'summer', false)))).toEqual(new Set([null, 'deer', 'fox']))
  })
})

describe('her dog', () => {
  const base = { weather: 'sun' as const, season: 'summer' as const, night: false, path: true }

  it('always greets a visitor (never chases it away)', () => {
    expect(dogDoing({ ...base, day: '2026-07-01', visitor: 'deer' })).toBe('greet')
  })

  it('rests at night, never naps in the sun when it rains, and walks only where there is a path', () => {
    const year = days('2026-01-01', 365)
    for (const day of year) {
      expect(dogDoing({ ...base, day, night: true, visitor: null })).toBe('rest')
      const wet = dogDoing({ ...base, day, weather: 'rain', visitor: null })
      expect(['nap', 'roll', 'butterflies']).not.toContain(wet)
      expect(dogDoing({ ...base, day, path: false, visitor: null })).not.toBe('walk')
    }
  })

  it('does all sorts of things over a year, and digs up a treasure now and then', () => {
    const year = days('2026-01-01', 365)
    const doings = year.map((day) => dogDoing({ ...base, day, visitor: null }))
    expect(new Set(doings)).toEqual(new Set(['dig', 'walk', 'butterflies', 'roll', 'nap', 'rest']))
    const digs = doings.filter((d) => d === 'dig').length
    expect(digs).toBeGreaterThan(30)
    expect(digs).toBeLessThan(100)
    expect(new Set(year.map(treasureOf))).toEqual(new Set(['bone', 'ball', 'key']))
  })
})

describe('the whole day', () => {
  it('has no dog when she has none, and a treasure only when digging', () => {
    for (const day of days('2026-03-01', 60)) {
      const d = gardenDay({ day, weather: weatherOf(day), season: 'spring', night: false, dog: false, path: true })
      expect(d.dog).toBeNull()
      expect(d.treasure).toBeNull()
      const withDog = gardenDay({ day, weather: weatherOf(day), season: 'spring', night: false, dog: true, path: true })
      expect(withDog.treasure !== null).toBe(withDog.dog === 'dig')
    }
  })

  it('uses her town’s weather when it is fresh, else the garden’s own', () => {
    expect(todaysWeather('2026-07-15', 'rain')).toBe('rain')
    expect(todaysWeather('2026-07-15', 'fog')).toBe('mist')
    expect(todaysWeather('2026-07-15', null)).toBe(weatherOf('2026-07-15'))
    expect(Object.keys(SKY_WEATHER)).toHaveLength(5)
  })

  it('says it in one quiet line, never with her dog’s name', () => {
    expect(dayLine({ surprise: 'rainbow', visitor: 'hedgehog', dog: 'greet', treasure: null })).toBe(
      'A rainbow over the pond between the showers. A hedgehog is snuffling under the reading tree. Your dog is wagging hello.',
    )
    expect(dayLine({ surprise: null, visitor: null, dog: 'dig', treasure: 'key' })).toBe('Your dog dug up an old key!')
    expect(dayLine({ surprise: null, visitor: null, dog: 'rest', treasure: null })).toBe('')
  })
})
