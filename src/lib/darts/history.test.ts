import { describe, expect, it } from 'vitest'
import type { Game, Leg, Match } from './game'
import type { DartsPages } from './pages'
import type { TournamentResult } from './tournaments'
import { TOURNAMENTS, roundNames } from './tournaments'
import { bestNight, checkoutRate, checkoutText, matchHistory, monthlyAverages, resultText, tournamentRecord } from './history'

const titles: Record<string, string> = { a: 'Anne', b: 'Bee', c: 'Cee' }
const titleOf = (id: string) => titles[id]

describe('bestNight', () => {
  const byDay: DartsPages = {
    '2026-12-01': { pages: 300, books: { a: 300 } }, // not a darts night
    '2026-12-02': { pages: 120, books: { a: 100, b: 20 } },
    '2026-12-05': { pages: 250.4, books: { b: 50, c: 180 }, sleep: 20.4 },
    '2026-12-20': { pages: 999, books: { c: 999 } }, // after today
  }
  const days = new Set(['2026-12-02', '2026-12-05', '2026-12-20'])

  it('is the highest game score of a darts night up to today, with its books biggest first', () => {
    expect(bestNight(byDay, days, '2026-12-12', titleOf)).toEqual({
      day: '2026-12-05',
      score: 250,
      books: [
        { bookId: 'c', title: 'Cee', pages: 180 },
        { bookId: 'b', title: 'Bee', pages: 50 },
      ],
    })
  })

  it('is null before a darts night with pages', () => {
    expect(bestNight(byDay, new Set(['2026-12-03']), '2026-12-12', titleOf)).toBeNull()
  })
})

describe('monthlyAverages', () => {
  const byDay: DartsPages = {
    '2026-10-30': { pages: 500, books: {} }, // before the kick-off
    '2026-11-03': { pages: 30, books: {} },
    '2026-11-04': { pages: 50, books: {} },
    '2027-01-02': { pages: 20, books: {} },
    '2027-01-03': { pages: 0, books: {} },
    '2027-02-01': { pages: 90, books: {} }, // after today
  }

  it('has a bar for every month since the kick-off, empty months included', () => {
    expect(monthlyAverages(byDay, '2026-11-02', '2027-01-15')).toEqual([
      { month: '2026-11', pages: 80, days: 2, average: 40 },
      { month: '2026-12', pages: 0, days: 0, average: null },
      { month: '2027-01', pages: 20, days: 1, average: 20 },
    ])
  })

  it('is empty before the kick-off', () => {
    expect(monthlyAverages(byDay, '2027-03-01', '2027-01-15')).toEqual([])
  })
})

const ko = (code: string, start: string, reached: number, o: { champion?: boolean; over?: boolean; size?: number } = {}): TournamentResult => {
  const names = roundNames(o.size ?? 32)
  return {
    window: { code, start, end: start },
    tournament: TOURNAMENTS.find((t) => t.code === code)!,
    ko: { names, rounds: names.map(() => []) } as unknown as TournamentResult['ko'],
    champion: !!o.champion,
    reached,
    over: o.over ?? true,
  }
}
const pl = (start: string, reached: number, place: number, champion = false): TournamentResult => ({
  window: { code: 'p', start, end: start },
  tournament: TOURNAMENTS.find((t) => t.code === 'p')!,
  pl: { table: Array.from({ length: 8 }, (_, i) => ({ player: i === place - 1 ? -1 : i, played: 0, won: 0, points: 0 })) } as unknown as TournamentResult['pl'],
  champion,
  reached,
  over: true,
})

describe('tournamentRecord', () => {
  it('words each result: the round, champion, the Premier League place', () => {
    expect(resultText(ko('w', '2026-12-10', 3))).toBe('semi-final')
    expect(resultText(ko('w', '2026-12-10', 4, { champion: true }))).toBe('champion 🏆')
    expect(resultText(ko('w', '2026-12-10', 1, { over: false }))).toBe('still playing')
    expect(resultText(pl('2026-02-01', 0, 6))).toBe('6th place')
    expect(resultText(pl('2026-02-01', 0, 1))).toBe('1st place')
    expect(resultText(pl('2026-02-01', 3, 2))).toBe('semi-final')
    expect(resultText(pl('2026-02-01', 4, 1, true))).toBe('champion 🏆')
  })

  it('makes a card per tournament, a line per year, the best result marked', () => {
    const cards = tournamentRecord([ko('w', '2027-12-10', 4, { champion: true }), ko('m', '2027-07-01', 2), ko('w', '2026-12-10', 3), ko('w', '2028-12-10', 3)])
    expect(cards.map((c) => c.name)).toEqual(['World Championship', 'World Matchplay'])
    expect(cards[0].lines).toEqual([
      { year: '2026', text: 'semi-final', best: false },
      { year: '2027', text: 'champion 🏆', best: true },
      { year: '2028', text: 'semi-final', best: false },
    ])
    // one year: nothing to compare, nothing marked
    expect(cards[1].lines).toEqual([{ year: '2027', text: 'quarter-final', best: false }])
  })

  it('compares rounds across field sizes', () => {
    // a semi-final of 8 players beats the last 16 of 64
    const [card] = tournamentRecord([ko('u', '2026-03-01', 1, { size: 8 }), ko('u', '2027-03-01', 2, { size: 64 })])
    expect(card.lines.map((l) => [l.text, l.best])).toEqual([
      ['semi-final', true],
      ['last 16', false],
    ])
  })
})

const leg = (o: Partial<Leg>): Leg => ({ match: 1, set: 1, leg: 1, number: 1, start: '2026-12-01', startAt: 501, herLeft: 100, wormLeft: 100, moments: [], days: 1, readingDays: 1, pages: 0, average: null, rematch: false, ...o })

describe('checkoutRate', () => {
  it('counts the decided legs she reached 0 in, and the ones she checked out', () => {
    const game = {
      legs: [
        leg({ winner: 'her', herLeft: -12 }),
        leg({ winner: 'her', herLeft: 0 }),
        leg({ winner: 'worm', herLeft: -40 }), // on a finish, the Bookworm got there first
        leg({ winner: 'worm', herLeft: 80 }), // never reached 0
        leg({ herLeft: -5 }), // still playing
      ],
    } as unknown as Game
    const c = checkoutRate(game)
    expect(c).toEqual({ won: 2, of: 3, pct: 67 })
    expect(checkoutText(c)).toBe('67%')
  })

  it('is "–" before any', () => {
    expect(checkoutRate(null)).toEqual({ won: 0, of: 0, pct: null })
    expect(checkoutText(checkoutRate(null))).toBe('–')
  })
})

describe('matchHistory', () => {
  it('lists finished matches newest first, with each set\'s legs and checkout books', () => {
    const m1 = {
      number: 1,
      start: '2026-11-01',
      end: '2026-11-20',
      her: 3,
      worm: 1,
      winner: 'her',
      sets: [
        {
          set: 1,
          her: 2,
          worm: 1,
          legs: [
            leg({ number: 1, winner: 'her', checkout: { bookId: 'a', title: 'Anne', pages: 300 } }),
            leg({ number: 2, winner: 'worm' }),
            leg({ number: 3, winner: 'her', checkout: { bookId: 'b', title: 'Bee', pages: 600, quarter: 50 } }),
          ],
        },
      ],
    } as unknown as Match
    const m2 = { ...m1, number: 2, start: '2026-11-21', end: '2026-12-05', her: 1, worm: 3, winner: 'worm' } as Match
    const playing = { ...m1, number: 3, end: undefined, winner: undefined } as unknown as Match
    const h = matchHistory({ matches: [m1, m2, playing] } as unknown as Game)
    expect(h.map((m) => [m.number, m.won, `${m.her}–${m.worm}`])).toEqual([
      [2, false, '1–3'],
      [1, true, '3–1'],
    ])
    expect(h[1].sets[0].legs).toEqual([
      { number: 1, winner: 'her', checkout: { bookId: 'a', title: 'Anne' } },
      { number: 2, winner: 'worm' },
      { number: 3, winner: 'her', checkout: { bookId: 'b', title: 'Bee', quarter: 50 } },
    ])
  })
})
