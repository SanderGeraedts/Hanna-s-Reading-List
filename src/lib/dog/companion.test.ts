import { describe, expect, it } from 'vitest'
import { companionOf, withCompanion } from './companion'

/** Who the companion is (T-0154, D-0121 §6). Made-up names only. */
describe('the companion', () => {
  it('is the shelf pet when m is left out, the dog with m: 1', () => {
    expect(companionOf(undefined)).toBe('pet')
    expect(companionOf({ n: 'Pip' })).toBe('pet')
    expect(companionOf({ n: 'Pip', m: 1 })).toBe('dog')
  })
  it('the dog only once she has met her', () => {
    expect(companionOf({ m: 1 })).toBe('pet')
    expect(withCompanion({ p: 4 }, 'dog')).toEqual({ p: 4 })
    expect(withCompanion({ n: 'Pip' }, 'dog')).toEqual({ n: 'Pip', m: 1 })
    expect(withCompanion({ n: 'Pip', m: 1 }, 'pet')).toEqual({ n: 'Pip' })
  })
})
