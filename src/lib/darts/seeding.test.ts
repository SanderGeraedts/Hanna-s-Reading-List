import { describe, expect, it } from 'vitest'
import type { DartsPages } from './pages'
import { addDaysIso } from './ical'
import { HER, knockout, playTournaments } from './tournaments'
import type { Window } from './tournaments'
import { SEEDING_FROM, bracketOrder, seedCount, seededBracket, toughness } from './seeding'
import { seeded } from './players'

/** Seeding by the Order of Merit; the UK Open's open draw (Hanna, 29 November). */

const pagesEvery = (from: string, n: number, pages: number): DartsPages => {
  const out: DartsPages = {}
  for (let i = 0; i < n; i++) out[addDaysIso(from, i)] = { pages, books: { b: pages } }
  return out
}
const days = (from: string, n: number, step = 2) => Array.from({ length: n }, (_, i) => addDaysIso(from, i * step))
/** her, then the 63 regulars in order: a made-up ranking */
const ranking = (herAt: number) => {
  const r = Array.from({ length: 63 }, (_, i) => i)
  r.splice(herAt, 0, HER)
  return r
}
/** the round two players can first meet in, in a bracket of `n` slots */
const meetRound = (a: number, b: number) => {
  let r = 0
  while (a !== b) {
    a >>= 1
    b >>= 1
    r++
  }
  return r - 1
}

describe('the seeded bracket', () => {
  it('places seeds the real way: 1 and 2 in different halves, the top 4 in different quarters', () => {
    expect(bracketOrder(2)).toEqual([1, 2])
    expect(bracketOrder(4)).toEqual([1, 4, 2, 3])
    expect(bracketOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6])
    const o = bracketOrder(32)
    const at = (s: number) => o.indexOf(s)
    expect(meetRound(at(1), at(2))).toBe(4) // only in the final
    for (const [a, b] of [[1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]) expect(meetRound(at(a), at(b))).toBeGreaterThanOrEqual(3)
    expect(new Set(o).size).toBe(32)
  })

  it('has half the field as seeds, at most 32', () => {
    expect(seedCount(8)).toBe(4)
    expect(seedCount(32)).toBe(16)
    expect(seedCount(1024)).toBe(32)
  })

  it('a seed meets an unseeded player first; she is always in, seeded or not', () => {
    for (const herAt of [0, 40]) {
      const { field, seeds } = seededBracket(seeded('x'), 32, ranking(herAt))
      expect(field).toHaveLength(32)
      expect(new Set(field).size).toBe(32)
      expect(field).toContain(HER)
      expect(seeds).toHaveLength(16)
      for (let i = 0; i < 32; i += 2) {
        const seededA = seeds.includes(field[i])
        const seededB = seeds.includes(field[i + 1])
        expect(seededA && seededB).toBe(false)
      }
    }
    expect(seededBracket(seeded('x'), 32, ranking(0)).seeds[0]).toBe(HER)
  })

  it('fills a field over 64 with extra entrants, and is the same every time from its seed', () => {
    const a = seededBracket(seeded('big'), 128, ranking(10))
    expect(a.field).toHaveLength(128)
    expect(new Set(a.field).size).toBe(128)
    expect(a.field.some((p) => p >= 63)).toBe(true)
    expect(seededBracket(seeded('big'), 128, ranking(10))).toEqual(a)
  })

  it('a stronger opponent pushes a little harder: 0.9 to 1.1', () => {
    expect(toughness(0.6)).toBeCloseTo(0.9)
    expect(toughness(1.4)).toBeCloseTo(1.1)
  })
})

describe('knock-outs from the seeding day on', () => {
  const pages = pagesEvery('2026-11-01', 200, 30)
  const w: Window = { code: 'm', start: '2027-07-10', end: '2027-07-20' }
  const d = days(w.start, 5)

  it('a seeded knock-out keeps her seed 1 away from seed 2 until the final', () => {
    const ko = knockout(w, d, pages, pages, '2027-08-01', 32, { ranking: ranking(0) })
    expect(ko.seeds?.[0]).toBe(HER)
    const s2 = ko.seeds![1]
    const first = ko.rounds[0].flatMap((g) => [g.a, g.b])
    expect(meetRound(first.indexOf(HER), first.indexOf(s2))).toBe(4)
  })

  it('the UK Open is an open draw: no seeds, and later rounds are drawn afresh', () => {
    const u: Window = { code: 'u', start: '2027-03-05', end: '2027-03-15' }
    const results = playTournaments([u], new Set(days(u.start, 5)), pages, pages, '2027-04-01', {}, () => ranking(0))
    const ko = results[0].ko!
    expect(ko.open).toBe(true)
    expect(ko.seeds).toBeUndefined()
    // a fixed bracket pairs the winners of games 0 and 1; somewhere an open draw doesn't
    const fixed = ko.rounds.slice(1).every((games, r) =>
      games.every((g, i) => {
        const prev = ko.rounds[r]
        return g.a === prev[2 * i].winner && g.b === prev[2 * i + 1].winner
      }),
    )
    expect(fixed).toBe(false)
  })

  it('windows before the seeding day keep their old draw, so trophies already won never change', () => {
    const old: Window = { code: 'g', start: '2026-10-05', end: '2026-10-15' }
    expect(old.start < SEEDING_FROM).toBe(true)
    const dd = new Set(days(old.start, 5))
    const plain = playTournaments([old], dd, pages, pages, '2026-11-01')
    const ranked = playTournaments([old], dd, pages, pages, '2026-11-01', {}, () => ranking(0))
    expect(ranked).toEqual(plain)
    expect(ranked[0].ko!.seeds).toBeUndefined()
  })

  it('the seeding asks for the ranking with only the tournaments before it', () => {
    const a: Window = { code: 'g', start: '2027-01-10', end: '2027-01-20' }
    const b: Window = { code: 'm', start: '2027-02-10', end: '2027-02-20' }
    const seen: number[] = []
    playTournaments([b, a], new Set([...days(a.start, 5), ...days(b.start, 5)]), pages, pages, '2027-03-01', {}, (_w, before) => {
      seen.push(before.length)
      return ranking(0)
    })
    expect(seen).toEqual([0, 1])
  })
})
