import { describe, expect, it } from 'vitest'
import type { DartsPages } from './pages'
import { addDaysIso } from './ical'
import { HER, playTournaments } from './tournaments'
import type { Window } from './tournaments'
import { AFTER_DAYS, CROWD_SIGNS, cheerSign, worldsFinal } from './worldsFinal'
import { FLIGHTS, earnedFlights, flightHint } from './rewards'
import { tournamentWins } from './tournamentRewards'

/** The Worlds final is a big night (Hanna, 29 November 2026). */

const pagesEvery = (from: string, n: number, pages: number): DartsPages => {
  const out: DartsPages = {}
  for (let i = 0; i < n; i++) out[addDaysIso(from, i)] = { pages, books: { b: pages } }
  return out
}

const worlds: Window = { code: 'w', start: '2026-12-11', end: '2027-01-03' }
// 10 darts days, every other day: the final is the last two (30 Dec and 1 Jan)
const days = Array.from({ length: 10 }, (_, i) => addDaysIso('2026-12-11', i * 2))
const finalDays = days.slice(8)
const pace = pagesEvery('2026-11-01', 40, 20)
const lots = { ...pace, ...pagesEvery('2026-12-11', 30, 500) }
const play = (byDay: DartsPages, today: string, w: Window[] = [worlds]) => playTournaments(w, new Set(days), byDay, pace, today)

describe('the Worlds final', () => {
  it('is nothing before its final round, or without the Worlds', () => {
    expect(worldsFinal(play(lots, days[7]), days[7])).toBeNull()
    expect(worldsFinal(play(lots, days[8], [{ ...worlds, code: 'm' }]), days[8])).toBeNull()
  })

  it('is a big night on its final days when she plays in it', () => {
    for (const day of finalDays) {
      const wf = worldsFinal(play(lots, day), day)!
      expect(wf.bigNight).toBe(true)
      expect(wf.days).toEqual(finalDays)
      expect(wf.opponent).not.toBeNull()
      expect(wf.opponent).not.toBe(HER)
      expect(wf.result).toBeNull()
      expect(wf.year).toBe('2027')
    }
  })

  it('after she wins it: the celebration and the replay for a few days, then nothing', () => {
    const after = addDaysIso(finalDays[1], 1)
    const wf = worldsFinal(play(lots, after), after)!
    expect(wf.bigNight).toBe(false)
    expect(wf.result?.champion).toBe(HER)
    expect(wf.result!.champ).toBeGreaterThanOrEqual(wf.result!.runner)
    expect(wf.celebrate).toBe(true)
    expect(wf.replay).toBe(true)
    const later = addDaysIso(finalDays[1], AFTER_DAYS + 1)
    const old = worldsFinal(play(lots, later), later)!
    expect(old.celebrate).toBe(false)
    expect(old.replay).toBe(false)
  })

  it("when she is out, no big night, but the rival champion's walk-on can be replayed", () => {
    const final = worldsFinal(play(pace, finalDays[0]), finalDays[0])
    // she is out early: the final isn't drawn for her, so no big night
    expect(final?.bigNight ?? false).toBe(false)
    const after = addDaysIso(finalDays[1], 1)
    const wf = worldsFinal(play(pace, after), after)!
    expect(wf.result).not.toBeNull()
    expect(wf.result!.champion).not.toBe(HER)
    expect(wf.result!.runnerUp).not.toBe(HER)
    expect(wf.opponent).toBeNull()
    expect(wf.replay).toBe(true)
    expect(wf.celebrate).toBe(false)
  })

  it("the crowd's signs name no real venue or player, and cheer her by her darts nickname", () => {
    expect(CROWD_SIGNS.join(' ')).not.toMatch(/ally pally|alexandra|palace|pdc/i)
    expect(cheerSign('Hanna')).toBe('Go Hanna!')
  })
})

describe('the gold flight', () => {
  it('is earned only by winning the Worlds, inside darts', () => {
    const gold = FLIGHTS.find((f) => f.id === 'worlds-gold')!
    expect(gold.id.length).toBeLessThanOrEqual(12)
    const record = { legsWon: 0, matchesWon: 0, had180: false, nineDarter: false }
    expect(earnedFlights(record).some((f) => f.id === 'worlds-gold')).toBe(false)
    expect(flightHint(gold, record)).toBe('Win the Worlds')
    const after = addDaysIso(finalDays[1], 1)
    const wins = tournamentWins(play(lots, after))
    expect(earnedFlights({ ...record, tournamentWins: wins }).some((f) => f.id === 'worlds-gold')).toBe(true)
  })
})
