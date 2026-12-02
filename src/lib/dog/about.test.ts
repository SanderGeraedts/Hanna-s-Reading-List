import { describe, expect, it } from 'vitest'
import { aboutLine, greetingFor, lifeStage } from './about'

describe('the day line about her', () => {
  it('reacts to the genre, or one of her habits and quirks, fixed for the day', () => {
    const line = aboutLine({ k: 'd', q: ['loves the postman'] }, 'Pip', ['Romance'], '2026-12-03')!
    expect(['Pip snuggles up close: a romance calls for cuddles. 💕', 'Pip is stealing a sock again. 🧦', 'Pip loves the postman']).toContain(line)
    expect(aboutLine({ k: 'd', q: ['loves the postman'] }, 'Pip', ['Romance'], '2026-12-03')).toBe(line)
    expect(aboutLine(undefined, 'Pip', ['Thriller'], '2026-12-03')).toBe('Pip sits up, ears alert: is that a clue?')
    expect(aboutLine({ q: ['She snores'] }, 'Pip', [], '2026-12-03')).toBe('Pip snores')
    expect(aboutLine(undefined, 'Pip', [], '2026-12-03')).toBeUndefined()
  })
  it('greets by time away, never sad', () => {
    expect([1, 5, 30, 100].map(greetingFor)).toEqual(['none', 'wag', 'trot', 'party'])
  })
  it('is a puppy, an adult or a senior by age', () => {
    expect([1, 5, 12].map((g) => lifeStage({ g }))).toEqual(['puppy', 'adult', 'senior'])
    expect(lifeStage(undefined)).toBeUndefined()
  })
})
