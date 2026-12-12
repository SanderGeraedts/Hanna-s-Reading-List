import { describe, expect, it } from 'vitest'
import type { DartsPages } from './pages'
import { addDaysIso } from './ical'
import {
  HER,
  hardFactor,
  countdownText,
  decodeWindows,
  encodeWindows,
  knockout,
  playTournaments,
  playerName,
  ROUNDS,
  roundNames,
  roundShort,
  stageOf,
  premierLeague,
  resultText,
  tournamentIn,
  tournamentOf,
  windowsFromEvents,
} from './tournaments'
import { PLAYERS } from './players'
import { tournamentPoints } from './orderOfMerit'

/** Tournaments from her darts calendar (D-0118 §5–§6). */

const pagesEvery = (from: string, n: number, pages: number): DartsPages => {
  const out: DartsPages = {}
  for (let i = 0; i < n; i++) out[addDaysIso(from, i)] = { pages, books: { b: pages } }
  return out
}

describe('tournament windows', () => {
  it('spots tournaments by name, case-insensitive, and only those', () => {
    expect(tournamentIn('WORLDS night')?.code).toBe('w')
    expect(tournamentIn('PDC World Championship')?.code).toBe('w')
    expect(tournamentIn('Premier League Night 3')?.code).toBe('p')
    expect(tournamentIn('World Matchplay')?.code).toBe('m')
    expect(tournamentIn('Darts with Sander')).toBeNull()
  })

  it('makes one window of events less than 45 days apart, across New Year', () => {
    const w = windowsFromEvents([
      { day: '2026-12-11', name: 'Worlds' },
      { day: '2026-12-20', name: 'Darts' },
      { day: '2027-01-03', name: 'Worlds final' },
      { day: '2027-03-01', name: 'Worlds?' },
    ])
    expect(w).toEqual([
      { code: 'w', start: '2026-12-11', end: '2027-01-03' },
      { code: 'w', start: '2027-03-01', end: '2027-03-01' },
    ])
  })

  it('saves windows in 4 characters each and reads them back', () => {
    const windows = [{ code: 'w', start: '2026-12-11', end: '2027-01-03' }]
    const t = encodeWindows(windows)
    expect(t['2026']).toHaveLength(4)
    expect(decodeWindows(t)).toEqual(windows)
  })

  it('a window longer than 35 days keeps its real end (an end piece)', () => {
    const t = encodeWindows([{ code: 'p', start: '2027-02-04', end: '2027-05-27' }])
    const days = new Set(['2027-02-04', '2027-03-11', '2027-04-15', '2027-05-27', '2027-09-01'])
    expect(decodeWindows(t, days)).toEqual([{ code: 'p', start: '2027-02-04', end: '2027-05-27' }])
  })
})

describe('the countdown', () => {
  const worlds = [{ code: 'w', start: '2026-12-11', end: '2027-01-03' }]
  it('shows from 30 days before, with "tomorrow" at 1 day', () => {
    expect(countdownText(worlds, '2026-11-10')).toBeNull()
    expect(countdownText(worlds, '2026-11-11')).toBe('Worlds start in 30 days')
    expect(countdownText(worlds, '2026-11-29')).toBe('Worlds start in 12 days')
    expect(countdownText(worlds, '2026-12-10')).toBe('Worlds start tomorrow')
    expect(countdownText(worlds, '2026-12-11')).toBeNull()
    expect(countdownText([{ code: 'p', start: '2027-02-04', end: '2027-05-27' }], '2027-02-01')).toBe('Premier League starts in 3 days')
  })
})

describe('a knock-out', () => {
  const w = { code: 'w', start: '2026-12-11', end: '2027-01-03' }
  const days = Array.from({ length: 10 }, (_, i) => addDaysIso('2026-12-11', i * 2))
  const pace = pagesEvery('2026-11-01', 40, 20)

  it('a round is decided after its last day: she wins it with more pages, and the next round is drawn', () => {
    const lots = { ...pace, ...pagesEvery('2026-12-11', 30, 200) }
    const ko = knockout(w, days, lots, pace, '2026-12-14')
    expect(ko.roundDays[0]).toEqual(['2026-12-11', '2026-12-13'])
    expect(ko.rounds[0]).toHaveLength(16)
    const mine = ko.path[0].game
    expect(mine.winner).toBe(HER)
    expect(ko.rounds[1]).toHaveLength(8)
    expect(ko.current).toBeNull()
    expect(knockout(w, days, lots, pace, '2026-12-15').current).toBe(1)
    expect(ko.out).toBe(false)
    // every creature is a made-up player, each once
    const players = ko.rounds[0].flatMap((g) => [g.a, g.b])
    expect(new Set(players).size).toBe(32)
    expect(players.filter((p) => p !== HER).every((p) => PLAYERS[p])).toBe(true)
  })

  it('she is out after a round with too few pages, and wins it all with plenty', () => {
    const none = knockout(w, days, pace, pace, '2026-12-14')
    expect(none.out).toBe(true)
    expect(none.path).toHaveLength(1)
    expect(resultText(tournamentOf('w')!, '2026', none)).toBe('Worlds 2026: last 32')
    const lots = { ...pace, ...pagesEvery('2026-12-11', 30, 500) }
    const all = knockout(w, days, lots, pace, '2027-01-05')
    expect(all.champion).toBe(true)
    expect(all.path.map((p) => p.round)).toEqual([0, 1, 2, 3, 4])
  })

  it('is the same on every device (seeded by the window)', () => {
    expect(knockout(w, days, pace, pace, '2027-01-05')).toEqual(knockout(w, days, pace, pace, '2027-01-05'))
  })
})

describe('the Premier League', () => {
  const w = { code: 'p', start: '2027-02-04', end: '2027-02-25' }
  const nights = ['2027-02-04', '2027-02-11', '2027-02-18', '2027-02-25']
  const pace = pagesEvery('2027-01-01', 60, 20)

  it('a table of 8 with 2 points a win, her matches night by night', () => {
    const lots = { ...pace, ...pagesEvery('2027-01-28', 30, 300) }
    const pl = premierLeague(w, nights, lots, pace, '2027-02-12')
    expect(pl.table).toHaveLength(8)
    expect(pl.her.map((h) => h.night)).toEqual(['2027-02-04', '2027-02-11', '2027-02-18'])
    const me = pl.table.find((r) => r.player === HER)!
    expect(me).toEqual({ player: HER, played: 2, won: 2, points: 4 })
    expect(pl.table.reduce((n, r) => n + r.points, 0)).toBe(2 * 4 * 2)
    expect(pl.next?.night).toBe('2027-02-18')
    expect(pl.final).toBeNull()
  })

  it('the final night has the top 4', () => {
    const lots = { ...pace, ...pagesEvery('2027-01-28', 40, 300) }
    const pl = premierLeague(w, nights, lots, pace, '2027-02-26')
    expect(pl.final).toHaveLength(3)
    expect(pl.reached).toBe(4)
    expect(pl.champion).toBe(true)
    expect(pl.over).toBe(true)
  })
})

describe('"How many players?": a knock-out of 8 to 1024 players', () => {
  const w = { code: 'm', start: '2027-07-10', end: '2027-07-31' }
  const days = Array.from({ length: 11 }, (_, i) => addDaysIso('2027-07-10', i * 2))
  const pace = pagesEvery('2027-06-01', 60, 20)
  const lots = { ...pace, ...pagesEvery('2027-07-10', 30, 900) }

  it('names the rounds from the field: Last 1024 … Last 16, Quarter-final, Semi-final, Final', () => {
    expect(roundNames(32)).toEqual([...ROUNDS])
    expect(roundNames(8)).toEqual(['Quarter-final', 'Semi-final', 'Final'])
    expect(roundNames(1024)).toEqual(['Last 1024', 'Last 512', 'Last 256', 'Last 128', 'Last 64', 'Last 32', 'Last 16', 'Quarter-final', 'Semi-final', 'Final'])
    expect(roundShort(16)).toEqual(['16', 'QF', 'SF', 'Final'])
  })

  it('32 players draws exactly as before the choice', () => {
    expect(knockout(w, days, lots, pace, '2027-08-01', 32)).toEqual(knockout(w, days, lots, pace, '2027-08-01'))
  })

  it('a field of 8 has 3 rounds, of 1024 has 10 rounds with 1024 different made-up players', () => {
    const small = knockout(w, days, lots, pace, '2027-08-01', 8)
    expect(small.rounds).toHaveLength(3)
    expect(small.rounds[0]).toHaveLength(4)
    expect(small.champion).toBe(true)
    expect(resultText(tournamentOf('m')!, '2027', { ko: small, champion: false, reached: 1 })).toBe('World Matchplay 2027: semi-final')
    const big = knockout(w, days, lots, pace, '2027-08-01', 1024)
    expect(big.rounds).toHaveLength(10)
    expect(big.rounds[0]).toHaveLength(512)
    const field = big.rounds[0].flatMap((g) => [g.a, g.b])
    expect(new Set(field).size).toBe(1024)
    const names = field.filter((p) => p !== HER).map((p) => playerName(p, 'Me'))
    expect(new Set(names).size).toBe(1023)
    expect(big.champion).toBe(true)
    expect(big.path.map((p) => p.round)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(resultText(tournamentOf('m')!, '2027', { ko: big, champion: false, reached: 0 })).toBe('World Matchplay 2027: last 1024')
  })

  it('the points count the round as in a field of 32: the final is always worth the same', () => {
    const big = knockout(w, days, lots, pace, '2027-08-01', 1024)
    expect(stageOf({ reached: 9, ko: big })).toBe(4)
    expect(stageOf({ reached: 0, ko: big })).toBe(-5)
    expect(tournamentPoints(stageOf({ reached: 0, ko: big }), false)).toBe(1)
    const small = knockout(w, days, lots, pace, '2027-08-01', 8)
    expect(stageOf({ reached: 0, ko: small })).toBe(2)
  })

  it('a skipped knock-out is not played; a picked size is used', () => {
    const dartsDays = new Set(days)
    const skipped = playTournaments([w], dartsDays, lots, pace, '2027-08-01', { 'm:2027-07-10': 'skip' })
    expect(skipped).toEqual([])
    const sixteen = playTournaments([w], dartsDays, lots, pace, '2027-08-01', { 'm:2027-07-10': 16 })
    expect(sixteen[0].ko?.size).toBe(16)
    expect(playTournaments([w], dartsDays, lots, pace, '2027-08-01')[0].ko?.size).toBe(32)
  })
})

describe('harder opponents from the next tournament (Hanna, 12 December 2026, T-0206)', () => {
  const day = (start: string, n: number) => Array.from({ length: n }, (_, i) => addDaysIso(start, i))
  // 40 pages every day for the 28 days before: a usual calendar day of 40
  const pace: DartsPages = Object.fromEntries(day('2026-11-01', 80).map((d) => [d, { pages: 40, books: {} }]))
  const run = (start: string, hard: boolean) =>
    playTournaments([{ code: 'u', start, end: addDaysIso(start, 9) }], new Set(day(start, 10)), pace, pace, '2027-02-01', {}, undefined, null, hard ? pace : undefined)[0]

  it('a tournament that started before 13 December 2026 plays exactly as before', () => {
    expect(run('2026-12-01', true)).toEqual(run('2026-12-01', false))
  })

  it('a newer one aims at her usual darts score: about 0.85 of it in round 1, rising to 1.15 in the final', () => {
    const ko = run('2026-12-20', true).ko!
    const R = ko.names.length
    // her usual darts day is 2 × 40 = 80; each target keeps the ±10 % spread and the drawn opponent's toughness (0.9–1.1)
    ko.targets.forEach((t, r) => {
      if (t === undefined) return
      const ratio = t / ko.roundDays[r].length / 80 / hardFactor(r, R)
      expect(ratio).toBeGreaterThan(0.9 * 0.9 - 0.02)
      expect(ratio).toBeLessThan(1.1 * 1.1 + 0.02)
    })
    expect(hardFactor(0, R)).toBeCloseTo(0.85)
    expect(hardFactor(R - 1, R)).toBeCloseTo(1.15)
    // and clearly harder than the old rule (her usual normal day × 1.05 per round)
    const old = run('2026-12-20', false).ko!
    expect(ko.targets[0]).toBeGreaterThan(old.targets[0] * 1.3)
  })
})
