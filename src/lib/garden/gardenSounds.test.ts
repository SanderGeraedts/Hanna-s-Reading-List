import { describe, expect, it } from 'vitest'
import { ducksQuack, gardenMood, quackCount, quackGap } from './gardenSounds'
import { MOOD_FILES } from '../sounds'

/** Garden sounds (Garden part 2): the calm sounds' mood follows the garden while it is open. */
describe('the garden’s sounds', () => {
  it('rain when it rains, crickets at night, birds by day, wind in snow', () => {
    expect(gardenMood({ weather: 'rain', night: false, season: 'summer' })).toBe('autumn-rain')
    expect(gardenMood({ weather: 'shower', night: true, season: 'spring' })).toBe('autumn-rain')
    expect(gardenMood({ weather: 'sun', night: true, season: 'summer' })).toBe('summer-evening')
    expect(gardenMood({ weather: 'cloud', night: false, season: 'autumn' })).toBe('spring-birds')
    expect(gardenMood({ weather: 'snow', night: false, season: 'winter' })).toBe('winter-wind')
  })

  it('only uses the bundled CC0 recordings or the wind the app makes (no duck clip is bundled)', () => {
    for (const weather of ['sun', 'rain', 'snow', 'mist'] as const)
      for (const night of [false, true]) {
        const mood = gardenMood({ weather, night, season: 'summer' })
        expect(mood === 'winter-wind' || !!MOOD_FILES[mood]).toBe(true)
      }
  })
})

describe('the ducks’ quack', () => {
  it('quacks only on a duck day, by day', () => {
    expect(ducksQuack({ ducks: 1, night: false })).toBe(true)
    expect(ducksQuack({ ducks: 2, night: true })).toBe(false)
    expect(ducksQuack({ ducks: 0, night: false })).toBe(false)
  })

  it('stays calm: 14 to 40 s apart, one to three quacks', () => {
    expect(quackGap(0)).toBe(14)
    expect(quackGap(1)).toBe(40)
    expect([0, 0.5, 0.99].map(quackCount)).toEqual([1, 2, 3])
  })
})
