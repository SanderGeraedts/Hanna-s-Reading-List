import { describe, expect, it } from 'vitest'
import { cheerKey, shelfPetId, shouldCheer, shouldWave, finishedToday, waveKey, wavePose } from './shelfPet'
import type { ChoiceEvent } from './choices'
import type { Book } from '../library'

const ev = (id: string, at: number, pet: string): ChoiceEvent =>
  ({ id, at, kind: 'shelf', key: 'shelf', pet }) as unknown as ChoiceEvent

const living = new Set(['p1', 'p2'])

describe('shelf pet choice (T-0033 §8b)', () => {
  it('newest wins', () => {
    const log = [ev('s1', 1, 'p1'), ev('s2', 2, 'p2')]
    expect(shelfPetId(log, living)).toBe('p2')
  })

  it('empty when none chosen', () => {
    expect(shelfPetId([], living)).toBeNull()
  })

  it('"take off" is an empty pet value', () => {
    const log = [ev('s1', 1, 'p1'), ev('s2', 2, '')]
    expect(shelfPetId(log, living)).toBeNull()
  })

  it('released: falls back to her first remaining pet', () => {
    const log = [ev('s1', 1, 'gone')]
    expect(shelfPetId(log, living, 'p1')).toBe('p1')
  })
})

const book = (p: Partial<Book>): Book =>
  ({ id: 'b', title: 't', addedAt: '2026', status: 'read', finished: ['2026-11-23'], ...p }) as Book

describe('finished-today cheer (T-0033 §8d)', () => {
  it('cheers when a finish day matches', () => {
    expect(finishedToday([book({})], '2026-11-23')).toBe(true)
  })

  it('does not cheer when nothing finished today', () => {
    expect(finishedToday([book({ finished: ['2026-11-22'] })], '2026-11-23')).toBe(false)
  })

  it('cheer is only once per day', () => {
    const b = [book({})]
    expect(shouldCheer(b, '2026-11-23', false)).toBe(true)
    expect(shouldCheer(b, '2026-11-23', true)).toBe(false)
  })
})

describe('the welcome wave (T-0137)', () => {
  it('has a day flag of its own, next to the cheer', () => {
    expect(waveKey('2026-11-28')).toBe('hrl:shelf-wave:2026-11-28')
    expect(waveKey('2026-11-28')).not.toBe(cheerKey('2026-11-28'))
  })

  it('raises the paw and swings it for about 1.5 s, then is done', () => {
    const swings = [0.1, 0.3, 0.6, 0.85, 1.1, 1.35].map((k) => wavePose(k).armZ)
    expect(swings.some((z) => z > 0.2)).toBe(true)
    expect(swings.some((z) => z < -0.2)).toBe(true)
    expect(wavePose(0.5).armX).toBeLessThan(-1)
    expect(wavePose(0.5).headZ).toBeGreaterThan(0)
    expect(wavePose(1.5).done).toBe(true)
  })

  it('with reduce motion holds the paw up for a second without swinging', () => {
    expect(wavePose(0.5, true)).toEqual({ armX: -1.3, armZ: 0, headZ: 0.12, done: false })
    expect(wavePose(1, true).done).toBe(true)
  })

  it('waves on a welcome day while awake, once', () => {
    expect(shouldWave(true, false, false)).toBe(true)
    expect(shouldWave(true, true, false)).toBe(false)
    expect(shouldWave(true, false, true)).toBe(false)
    expect(shouldWave(false, false, false)).toBe(false)
  })
})
