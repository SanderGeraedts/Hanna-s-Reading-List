import { describe, expect, it } from 'vitest'
import type { DartsPages } from './pages'
import { addDaysIso } from './ical'
import { HER, knockout, playTournaments } from './tournaments'
import type { Window } from './tournaments'
import { BOOST_MAX, KM_POINTS, USUAL_PARTNER_POINTS, dogPartner, teamBoost, teamScore, walkPoints } from './worldCup'
import type { Partner } from './worldCup'
import { tournamentWins } from './tournamentRewards'

/** The World Cup with her dog (Hanna, 29 November 2026): a pairs knock-out, the dog's walk counts. */

const pagesEvery = (from: string, n: number, pages: number): DartsPages => {
  const out: DartsPages = {}
  for (let i = 0; i < n; i++) out[addDaysIso(from, i)] = { pages, books: { b: pages } }
  return out
}

const cup: Window = { code: 'c', start: '2027-06-01', end: '2027-06-10' }
const days = Array.from({ length: 10 }, (_, i) => addDaysIso('2027-06-01', i))
const pace = pagesEvery('2027-04-01', 80, 20)
/** a made-up dog for the tests */
const walker = (tenths: number, boost = 1): Partner => ({ name: 'Pip', tenthsOn: () => tenths, boost })

describe('the team boost from friendship', () => {
  it('is +5% a level above the first, at most +25%', () => {
    expect(teamBoost(1)).toBe(1)
    expect(teamBoost(2)).toBe(1.05)
    expect(teamBoost(4)).toBe(1.15)
    expect(teamBoost(6)).toBe(1 + BOOST_MAX)
    expect(teamBoost(10)).toBe(1.25)
    expect(teamBoost(0)).toBe(1)
  })

  it('turns kilometres into points and adds them to her pages', () => {
    expect(walkPoints(80)).toBe(8 * KM_POINTS)
    expect(walkPoints(-5)).toBe(0)
    expect(teamScore(40, 16, 1.1)).toBe(62)
  })
})

describe('her dog as her partner', () => {
  it('is nobody without a dog she has met', () => {
    expect(dogPartner(undefined, pace)).toBeNull()
    expect(dogPartner({ p: 300 }, pace)).toBeNull()
  })

  it('takes the name from her saved dog and the boost from their friendship level', () => {
    const p = dogPartner({ n: 'Pip', p: 250 }, pace)!
    expect(p.name).toBe('Pip')
    // 250 points is level 5
    expect(p.boost).toBe(1.2)
    // a usual reading day walks 8 km at level 1 pace, faster with friendship (1.2 at level 5)
    expect(p.tenthsOn('2027-05-31')).toBe(Math.round(80 * 1.2))
    expect(p.tenthsOn('2027-08-01')).toBe(0)
  })
})

describe('a pairs knock-out', () => {
  it("adds the dog's walk on the round's days to her pages, boosted, and the opposing pair brings a usual walk", () => {
    const alone = knockout(cup, days, pace, pace, '2027-06-03')
    const pair = knockout(cup, days, pace, pace, '2027-06-03', 32, { pair: walker(100, 1.25) })
    const her = (g: { a: number; sa: number; sb: number }) => (g.a === HER ? g.sa : g.sb)
    const theirs = (g: { a: number; sa: number; sb: number }) => (g.a === HER ? g.sb : g.sa)
    const g0 = alone.path[0].game
    const p0 = pair.path[0].game
    // round 1 is 2 days: 20 + 20 pages, the dog 10 km a day = 20 points a day
    expect(her(g0)).toBe(40)
    expect(her(p0)).toBe(teamScore(40, 40, 1.25))
    // the same opponent, with a partner who walks a usual 8 km a day
    expect(Math.abs(theirs(p0) - theirs(g0) - 2 * USUAL_PARTNER_POINTS)).toBeLessThanOrEqual(1)
    // round 2 started today: one day walked so far
    expect(pair.pair).toEqual({ name: 'Pip', boost: 1.25, points: [40, 20] })
    expect(alone.pair).toBeUndefined()
    // a good friend who walks a lot carries the team through
    expect(p0.winner).toBe(HER)
  })

  it('a dog that does not walk leaves her behind a pair that does', () => {
    const lazy = knockout(cup, days, pace, pace, '2027-06-03', 32, { pair: walker(0) })
    expect(lazy.path[0].game.winner).not.toBe(HER)
  })

  it('only the World Cup is played in pairs, and only with a dog', () => {
    const worlds: Window = { code: 'w', start: '2027-06-01', end: '2027-06-10' }
    const set = new Set(days)
    const withDog = playTournaments([cup, worlds], set, pace, pace, '2027-06-05', {}, undefined, walker(80))
    expect(withDog.find((r) => r.window.code === 'c')!.ko!.pair?.name).toBe('Pip')
    expect(withDog.find((r) => r.window.code === 'w')!.ko!.pair).toBeUndefined()
    const noDog = playTournaments([cup], set, pace, pace, '2027-06-05')
    expect(noDog[0].ko!.pair).toBeUndefined()
    expect(noDog[0].ko!.rounds[0]).toHaveLength(16)
  })

  it('a World Cup won with the dog earns her no new darts reward for the dog (the World Cup has no flight)', () => {
    const lots = { ...pace, ...pagesEvery('2027-06-01', 10, 400) }
    const won = playTournaments([cup], new Set(days), lots, pace, '2027-06-20', {}, undefined, walker(80))
    expect(won[0].champion).toBe(true)
    expect(tournamentWins(won)).toEqual([])
  })
})
