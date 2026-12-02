import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { TRAITS, bestBuddies, birthdayLines, traitOf, wishLine, wishOfTheDay } from './personality'

const pet = (id: string, hatchDay: string) => ({ id, name: id.toUpperCase(), hatchDay })

describe('creatures: personality, buddies, birthdays, wishes (Hanna, 3 December 2026)', () => {
  it('a personality, fixed for each pet', () => {
    expect(TRAITS).toContain(traitOf({ id: 'e1' }))
    expect(traitOf({ id: 'e1' })).toBe(traitOf({ id: 'e1' }))
  })
  it('pets hatched one after another become best buddies after 30 days together', () => {
    const pets = [pet('a', '2026-01-01'), pet('b', '2026-02-01'), pet('c', '2026-03-01')]
    expect(bestBuddies(pets, '2026-02-20').size).toBe(0)
    const m = bestBuddies(pets, '2026-03-05')
    expect(m.get('a')).toBe('b')
    expect(m.get('b')).toBe('a')
    expect(m.has('c')).toBe(false)
  })
  it('a birthday line on its hatch day, from its first birthday', () => {
    expect(birthdayLines([pet('pip', '2025-12-03'), pet('new', '2026-12-03')], '2026-12-03')).toEqual(['PIP turns 1 today! 🎉'])
  })
  it('one wish a day, the same all day; it comes true by reading', () => {
    const pets = [pet('a', '2026-01-01')]
    const unread = [{ id: 'x', title: 'X', status: 'reading', pages: 100, genres: ['Fantasy'] }] as Book[]
    const w = wishOfTheDay(pets, unread, '2026-12-03')!
    expect(w.done).toBe(false)
    expect(wishLine(w)).toMatch(/^🌟 A wishes you'd read /)
    const read = [{ ...unread[0], readingLog: { '2026-12-03': 0.5 } }] as Book[]
    const done = wishOfTheDay(pets, read, '2026-12-03')!
    expect(done.text).toBe(w.text)
    expect(done.done).toBe(true)
    expect(wishLine(done)).toMatch(/^A's wish came true/)
    expect(wishOfTheDay([], read, '2026-12-03')).toBeNull()
  })
})
