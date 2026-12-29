import { describe, expect, it } from 'vitest'
import { gardenLookOf, gardenPreviewOf } from './devPreview'
import { NO_DAY } from './garden/gardenDay'

/** `?garden=…` (dev only): a look at today's garden surprises, visitors and her dog. */
describe('the garden preview', () => {
  const base = { ...NO_DAY, dog: 'rest' as const }

  it('puts in a surprise, a visitor (her dog greets it) or what her dog does', () => {
    expect(gardenPreviewOf('rainbow', base, true)).toMatchObject({ surprise: 'rainbow', dog: 'rest' })
    expect(gardenPreviewOf('rainbow,fox', base, true)).toMatchObject({ surprise: 'rainbow', visitor: 'fox', dog: 'greet' })
    expect(gardenPreviewOf('dig-key', base, true)).toMatchObject({ dog: 'dig', treasure: 'key' })
    expect(gardenPreviewOf('dig', base, true)).toMatchObject({ dog: 'dig', treasure: 'bone' })
    expect(gardenPreviewOf('walk', base, true)).toMatchObject({ dog: 'walk', treasure: null })
  })

  it('never brings a dog she hasn’t met, and leaves the day alone without a preview', () => {
    expect(gardenPreviewOf('walk,hedgehog', NO_DAY, false)).toMatchObject({ dog: null, visitor: 'hedgehog' })
    expect(gardenPreviewOf(null, base, true)).toBe(base)
  })

  it('shows another season, hour or weather for trying one (T-0289)', () => {
    expect(gardenLookOf('winter,night,rain,fox')).toEqual({ season: 'winter', night: true, weather: 'rain' })
    expect(gardenLookOf('day')).toEqual({ night: false })
    expect(gardenLookOf(null)).toEqual({})
  })
})
