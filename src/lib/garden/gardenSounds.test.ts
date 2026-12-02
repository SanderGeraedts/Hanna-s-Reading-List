import { describe, expect, it } from 'vitest'
import { gardenMood } from './gardenSounds'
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
