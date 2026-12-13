import { beforeEach, describe, expect, it } from 'vitest'
import { FACT_LEGS, RECENT_FACTS, WORLDS_FACTS, WORLDS_FINALS, factLeg, markFactSaid, recentFacts, worldsFact } from './worldsFacts'

const leg = (match: number, number: number, start = '2026-12-01') => ({ match, number, start })

describe('World Championship facts (T-0215)', () => {
  beforeEach(() => localStorage.clear())

  it('every fact is well-formed: a cheerful "Did you know?" line, no doubles, no empty names', () => {
    expect(WORLDS_FACTS.length).toBeGreaterThan(40)
    expect(new Set(WORLDS_FACTS).size).toBe(WORLDS_FACTS.length)
    for (const f of WORLDS_FACTS) {
      expect(f).toMatch(/^Did you know\? [A-Z0-9].*[!.]$/)
      expect(f).not.toMatch(/undefined|NaN|\s{2}/)
      expect(f.length).toBeLessThan(170)
    }
  })

  it('the finals run from 1994 to 2026, one a year, the winner with the most sets', () => {
    expect(WORLDS_FINALS.map((f) => f[0])).toEqual(Array.from({ length: 33 }, (_, i) => 1994 + i))
    for (const [, champion, won, lost, runnerUp] of WORLDS_FINALS) {
      expect(won).toBeGreaterThan(lost)
      expect([6, 7]).toContain(won)
      expect(champion).not.toBe(runnerUp)
    }
    expect(WORLDS_FACTS).toContain('Did you know? In 2025 Luke Littler beat Michael van Gerwen 7-3 in the World Championship final!')
    expect(WORLDS_FACTS.some((f) => f.includes('114.05'))).toBe(true)
  })

  it('at most one fact a match: only on its fact leg, one of the first four', () => {
    for (let m = 1; m <= 200; m++) {
      const at = factLeg(m)
      expect(at).toBeGreaterThanOrEqual(1)
      expect(at).toBeLessThanOrEqual(FACT_LEGS)
      const said = Array.from({ length: 9 }, (_, i) => worldsFact(leg(m, i + 1))).filter((f) => f !== null)
      expect(said).toHaveLength(1)
    }
  })

  it('never in a rematch leg', () => {
    const m = 3
    expect(worldsFact({ ...leg(m, factLeg(m)), rematch: true })).toBeNull()
  })

  it('the same leg gets the same fact (seeded), and a different seed spreads them', () => {
    const l = leg(5, factLeg(5))
    expect(worldsFact(l)).toBe(worldsFact(l))
    const picks = new Set(Array.from({ length: 60 }, (_, m) => worldsFact(leg(m, factLeg(m)))))
    expect(picks.size).toBeGreaterThan(20)
  })

  it('never the same fact twice in a row, nor one of the last few said', () => {
    let last: number | null = null
    for (let m = 1; m <= 120; m++) {
      const f = worldsFact(leg(m, factLeg(m)), recentFacts())
      expect(f).not.toBeNull()
      expect(f).not.toBe(last)
      expect(recentFacts()).not.toContain(f)
      markFactSaid(f!)
      last = f
    }
    expect(recentFacts()).toHaveLength(RECENT_FACTS)
  })

  it('a fact said lately is stepped past to the next one', () => {
    const l = leg(7, factLeg(7))
    const first = worldsFact(l)!
    expect(worldsFact(l, [first])).toBe((first + 1) % WORLDS_FACTS.length)
  })

  it('remembers what was said, newest last, and ignores rubbish in storage', () => {
    markFactSaid(3)
    markFactSaid(5)
    markFactSaid(3)
    expect(recentFacts()).toEqual([5, 3])
    localStorage.setItem('hrl:darts:facts', '["x", 2, -1, 9999, 4]')
    expect(recentFacts()).toEqual([2, 4])
    localStorage.setItem('hrl:darts:facts', '{bad')
    expect(recentFacts()).toEqual([])
  })
})
