import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { bookOfTournament, liveScore, newsOfTheDay, ordinal, roundResult } from './news'
import { HER, tournamentOf } from './tournaments'
import type { TournamentResult } from './tournaments'
import { nicknameOf } from './rivals'

const window = { code: 'g', start: '2026-12-01', end: '2026-12-04' }
function ko(over: Partial<NonNullable<TournamentResult['ko']>>): TournamentResult {
  return {
    window,
    tournament: tournamentOf('g')!,
    champion: false,
    reached: 0,
    over: false,
    ko: { window, size: 4, names: ['Semi-final', 'Final'], rounds: [], roundDays: [['2026-12-01', '2026-12-02'], ['2026-12-03', '2026-12-04']], path: [], reached: 0, out: false, champion: false, current: null, targets: [], ...over },
  }
}

describe('darts news (Hanna, 3 December 2026)', () => {
  it('the live score of the round she is playing', () => {
    const g = { a: HER, b: 3, sa: 84, sb: 62 }
    const s = { tournaments: [ko({ current: 0, path: [{ round: 0, game: g }] })] }
    expect(liveScore(s)).toBe(`Semi-final vs ${nicknameOf(3)} · You 84 – 62`)
  })
  it('the round she finished yesterday: a win names the next round, a loss the next tournament', () => {
    const won = { a: 3, b: HER, sa: 180, sb: 212, winner: HER }
    const next = { a: HER, b: 5, sa: 0, sb: 0 }
    const s = { tournaments: [ko({ path: [{ round: 0, game: won }], rounds: [[won], [next]] })], windows: [window] }
    expect(roundResult(s, '2026-12-03')).toEqual({ line: `You beat ${nicknameOf(3)} 212–180! Final next: ${nicknameOf(5)}.`, party: true })
    const lost = { ...won, winner: 3 }
    const later = { code: 'm', start: '2026-12-20', end: '2026-12-22' }
    const r = roundResult({ tournaments: [ko({ path: [{ round: 0, game: lost }], out: true })], windows: [window, later] }, '2026-12-03')!
    expect(r.party).toBe(false)
    expect(r.line).toMatch(/^Out in the semi-final against .+, 212–180\. Next up: the .+ in 2 weeks\.$/)
    expect(roundResult(s, '2026-12-05')).toBeNull()
  })
  it('one news item a day, the same all day', () => {
    const s = { tournaments: [], merit: { rows: [], place: 12, points: 0 } }
    expect(newsOfTheDay(s, '2026-12-03')).toBe("You're 12th in the Order of Merit.")
    expect([1, 2, 3, 11, 22].map(ordinal)).toEqual(['1st', '2nd', '3rd', '11th', '22nd'])
  })
  it('the Book of the tournament: most pages over its days', () => {
    const books = [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }] as Book[]
    const byDay = { '2026-12-01': { pages: 50, books: { a: 50 } }, '2026-12-02': { pages: 80, books: { b: 80 } }, '2026-12-09': { pages: 500, books: { a: 500 } } }
    expect(bookOfTournament(ko({}), byDay, books)!.id).toBe('b')
  })
})
