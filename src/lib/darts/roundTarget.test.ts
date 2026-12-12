import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import type { DartsPages } from './pages'
import { addDaysIso } from './ical'
import { HER, knockout, premierLeague } from './tournaments'
import type { Game, Window } from './tournaments'
import { byWhen, knockoutRecap, knockoutTarget, leagueRecap, leagueTarget, targetLine, toWinLine, topBookOn } from './roundTarget'
import type { RoundTarget } from './roundTarget'

/** Each round's target, the pages still needed and the recap (Hanna, 12 December 2026, T-0201). */

const pagesEvery = (from: string, n: number, pages: number, book = 'b'): DartsPages => {
  const out: DartsPages = {}
  for (let i = 0; i < n; i++) out[addDaysIso(from, i)] = { pages, books: { [book]: pages } }
  return out
}
const theirs = (g: Game) => (g.a === HER ? g.sb : g.sa)
const hers = (g: Game) => (g.a === HER ? g.sa : g.sb)

describe("a knock-out round's target", () => {
  const w: Window = { code: 'w', start: '2026-12-11', end: '2027-01-03' }
  // 15 darts days, every other day: three days a round
  const days = Array.from({ length: 15 }, (_, i) => addDaysIso('2026-12-11', i * 2))
  const pace = pagesEvery('2026-11-01', 40, 20)
  const lots = { ...pace, ...pagesEvery('2026-12-11', 40, 300) }

  it("is exactly the opponent's final score once the round is over, in every round", () => {
    const ko = knockout(w, days, lots, pace, '2027-01-20')
    expect(ko.champion).toBe(true)
    for (const { round, game } of ko.path) expect(ko.targets[round]).toBe(theirs(game))
  })

  it('is known from the first day of the round and does not move while it is played', () => {
    const r1 = ['2026-12-17', '2026-12-19', '2026-12-21']
    const after = knockout(w, days, lots, pace, '2026-12-22')
    const final = theirs(after.path[1].game)
    for (const today of ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-21']) {
      const ko = knockout(w, days, lots, pace, today)
      expect(ko.roundDays[1]).toEqual(r1)
      expect(ko.targets[1]).toBe(final)
      expect(knockoutTarget(ko, today)!.target).toBe(final)
    }
  })

  it('counts the pages still to win: target minus her score, a tie is hers', () => {
    const slow = { ...pace, ...pagesEvery('2026-12-11', 40, 10) }
    const ko = knockout(w, days, slow, pace, '2026-12-13')
    const t = knockoutTarget(ko, '2026-12-13')!
    expect(t.label).toBe('Last 32')
    expect(t.started).toBe(true)
    expect(t.her).toBe(hers(ko.path[0].game))
    expect(t.toWin).toBe(t.target - t.her)
    // the 13th and the 15th are still to come
    expect(t.daysLeft).toBe(2)
    expect(toWinLine(t)).toBe(`${t.toWin} more pages to win this round`)
    expect(targetLine(t, '2026-12-13')).toBe(`Beat ${t.target} by Tuesday: about ${Math.ceil(t.toWin / 2)} a day`)
    const last = knockoutTarget(knockout(w, days, slow, pace, '2026-12-15'), '2026-12-15')!
    expect(last.daysLeft).toBe(1)
    expect(targetLine(last, '2026-12-15')).toBe(`Beat ${last.target} tonight`)
  })

  it('previews the next round before its first day, from all its days', () => {
    // the last 32 is over on the 16th, the last 16 starts on the 17th
    const ko = knockout(w, days, lots, pace, '2026-12-16')
    expect(ko.current).toBeNull()
    const t = knockoutTarget(ko, '2026-12-16')!
    expect(t.label).toBe('Last 16')
    expect(t.started).toBe(false)
    expect(t.her).toBe(0)
    expect(t.daysLeft).toBe(3)
    expect(t.perDay).toBe(Math.ceil(t.target / 3))
    expect(targetLine(t, '2026-12-16')).toBe(`Beat ${t.target} by Monday: about ${t.perDay} a day`)
    expect(toWinLine(t)).toBeNull()
  })

  it('is nothing once she is out', () => {
    const ko = knockout(w, days, pace, pace, '2026-12-20')
    expect(ko.out).toBe(true)
    expect(knockoutTarget(ko, '2026-12-20')).toBeNull()
  })

  it('counts team points in the World Cup with her dog', () => {
    const cup: Window = { code: 'c', start: '2027-06-01', end: '2027-06-10' }
    const cupDays = Array.from({ length: 10 }, (_, i) => addDaysIso('2027-06-01', i))
    const cupPace = pagesEvery('2027-04-01', 80, 20)
    const ko = knockout(cup, cupDays, cupPace, cupPace, '2027-06-01', 32, { pair: { name: 'Pip', tenthsOn: () => 30, boost: 1.1 } })
    const t = knockoutTarget(ko, '2027-06-01')!
    expect(t.team).toBe(true)
    expect(toWinLine(t)).toMatch(/more points to win this round$/)
    const over = knockout(cup, cupDays, cupPace, cupPace, '2027-06-30', 32, { pair: { name: 'Pip', tenthsOn: () => 30, boost: 1.1 } })
    expect(over.targets[0]).toBe(theirs(over.path[0].game))
  })
})

describe('the lines', () => {
  const base: RoundTarget = { label: 'Last 16', opponent: 3, target: 186, her: 0, lastDay: '2026-12-20', daysLeft: 4, toWin: 186, perDay: 47, started: false, team: false }
  it('says when, plainly', () => {
    expect(byWhen('2026-12-20', '2026-12-16')).toBe('Sunday')
    expect(byWhen('2026-12-16', '2026-12-16')).toBe('tonight')
    expect(byWhen('2026-12-30', '2026-12-16')).toBe('Wed 30 Dec')
    expect(targetLine(base, '2026-12-16')).toBe('Beat 186 by Sunday: about 47 a day')
  })
  it('cheers when she is past their target or level', () => {
    expect(toWinLine({ ...base, started: true, her: 200, toWin: 0, perDay: 0 })).toBe("You're ahead of their target 🎯")
    expect(toWinLine({ ...base, started: true, her: 186, toWin: 0, perDay: 0 })).toBe('Level with their target: a tie is yours 🎯')
    expect(toWinLine({ ...base, started: true, her: 185, toWin: 1, perDay: 1 })).toBe('1 more page to win this round')
    expect(targetLine({ ...base, started: true, her: 200, toWin: 0, perDay: 0 }, '2026-12-16')).toBe('Their target: 186 by Sunday')
  })
})

describe('a Premier League night', () => {
  it("aims at the night's opponent score with her pages of its 7 days", () => {
    const w: Window = { code: 'p', start: '2027-02-04', end: '2027-03-25' }
    const nights = Array.from({ length: 8 }, (_, i) => addDaysIso('2027-02-04', i * 7))
    const byDay = pagesEvery('2026-12-01', 120, 15)
    const today = '2027-02-09'
    const pl = premierLeague(w, nights, byDay, byDay, today)
    const t = leagueTarget(pl, today)!
    const night = pl.her.find((h) => h.night === '2027-02-11')!
    expect(t.target).toBe(theirs(night.game))
    expect(t.lastDay).toBe('2027-02-11')
    // the 9th, 10th and 11th are still to come
    expect(t.daysLeft).toBe(3)
    expect(t.her).toBe(15 * 5)
    expect(toWinLine(t)).toMatch(/to win this night$|ahead|Level/)
    // the night before: its recap with its 7 days
    const r = leagueRecap(pl, byDay, [{ id: 'b', title: 'Pages' } as Book])!
    expect(r.days).toHaveLength(7)
    expect(r.days.at(-1)).toBe('2027-02-04')
    expect(r.book?.title).toBe('Pages')
  })
})

describe('the round recap', () => {
  const w: Window = { code: 'w', start: '2026-12-11', end: '2027-01-03' }
  const days = Array.from({ length: 15 }, (_, i) => addDaysIso('2026-12-11', i * 2))
  const pace = pagesEvery('2026-11-01', 40, 20)
  const books = [{ id: 'a', title: 'Ash' }, { id: 'b', title: 'Birch' }] as Book[]

  it('shows her last decided round with both scores, its days and her top book, until the next result', () => {
    const lots: DartsPages = { ...pace }
    for (let i = 0; i < 40; i++) lots[addDaysIso('2026-12-11', i)] = { pages: 300, books: i < 6 ? { a: 200, b: 100 } : { a: 50, b: 250 } }
    expect(knockoutRecap(knockout(w, days, lots, pace, '2026-12-13'), lots, books)).toBeNull()
    const r0 = knockoutRecap(knockout(w, days, lots, pace, '2026-12-18'), lots, books)!
    expect(r0.label).toBe('Last 32')
    expect(r0.won).toBe(true)
    expect(r0.days).toEqual(['2026-12-11', '2026-12-13', '2026-12-15'])
    expect(r0.book?.title).toBe('Ash')
    expect(r0.her).toBeGreaterThan(r0.theirs)
    const r1 = knockoutRecap(knockout(w, days, lots, pace, '2026-12-22'), lots, books)!
    expect(r1.label).toBe('Last 16')
    expect(r1.book?.title).toBe('Birch')
  })

  it('picks no book on days without pages', () => {
    expect(topBookOn({}, ['2026-12-11'], books)).toBeNull()
  })
})
