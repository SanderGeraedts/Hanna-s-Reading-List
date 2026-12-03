import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { FIELD, betterBest, creaturePoints, herPoints, orderOfMerit, shortTable, tournamentPoints } from './orderOfMerit'
import { bracketSize, rankingBooks, rankingState, seedOrder } from './ranking'
import { betweenLegs, nightBadges, nightRoomOn, showWeekCard, weekOf } from './nights'
import { mergeCalendar } from './calendarSync'
import { dartsDays, setDartsDay } from './store'
import type { Darts } from './store'
import { play501 } from './game'
import { dartsFinishes, dartsPagesByDay } from './pages'
import { season, yearInDarts } from './season'
import type { TournamentResult } from './tournaments'
import { encodeWindows } from './tournaments'
import { addDaysIso } from './ical'

/** Darts part 3 (T-0152): Order of Merit, ranking, darts days and nights, the calendar's merge, the year in darts. */

const book = (id: string, over: Partial<Book> = {}): Book =>
  ({ id, title: `Book ${id}`, authors: ['A'], status: 'read', addedAt: '2026-01-01', ...over }) as Book

describe('Order of Merit (D-0118 §7)', () => {
  it('points: 1 a leg, 5 a match, 2^round reached, 25 for a win', () => {
    expect(tournamentPoints(0, false)).toBe(2)
    expect(tournamentPoints(2, false)).toBe(8)
    expect(tournamentPoints(4, true)).toBe(32 + 25)
    const game = {
      legs: [
        { winner: 'her', end: '2026-03-01' },
        { winner: 'her', end: '2026-03-05' },
        { winner: 'worm', end: '2026-03-08' },
        { winner: 'her', end: '2025-12-30' },
      ],
      matches: [{ winner: 'her', end: '2026-03-05' }],
    } as unknown as Parameters<typeof herPoints>[0]
    const t = [{ window: { code: 'u', start: '2026-03-02', end: '2026-03-04' }, reached: 1, champion: false }] as TournamentResult[]
    expect(herPoints(game, t, '2026', '2026-06-01')).toBe(2 + 5 + 4)
  })

  it('resets every year: on 1 January everyone starts at 0 and she starts at the bottom', () => {
    expect(creaturePoints(0, '2027-01-01')).toBeLessThan(creaturePoints(0, '2026-12-31'))
    const jan = orderOfMerit(0, '2027-01-01')
    expect(jan.rows).toHaveLength(FIELD)
    expect(jan.place).toBe(64)
    // a few points early in the year lift her up the table
    expect(orderOfMerit(20, '2027-01-10').place).toBeLessThan(10)
    // her best ever only gets better, and never from 0 points
    expect(betterBest(undefined, 64, 0)).toBeUndefined()
    expect(betterBest(undefined, 23, 86)).toBe(23)
    expect(betterBest(12, 23, 86)).toBeUndefined()
    expect(betterBest(12, 5, 300)).toBe(5)
  })

  it('the short table: top 3, …, two above her, her, two below', () => {
    const om = orderOfMerit(creaturePoints(30, '2026-06-01'), '2026-06-01')
    const short = shortTable(om.rows)
    const at = short.findIndex((r) => r?.player === -1)
    expect(short.slice(0, 3).map((r) => r!.place)).toEqual([1, 2, 3])
    expect(short[at - 1]!.place).toBe(om.place - 1)
    expect(short[at + 2]!.place).toBe(om.place + 2)
  })
})

describe('the ranking of her books', () => {
  const year = '2026'
  const books = [
    ...Array.from({ length: 18 }, (_, i) => book(`b${i}`, { rating: 5 - (i % 5) * 0.5, finished: ['2026-05-01'] })),
    book('reread', { rating: 3, finished: ['2025-01-01', '2026-02-01'] }),
    book('sleep', { rating: 5, finished: ['2026-03-01'], sleepRead: true } as Partial<Book>),
    book('old', { rating: 5, finished: ['2025-03-01'] }),
  ]

  it('top 16 of the year by stars then re-reads; sleep reads never', () => {
    const r = rankingBooks(books, year)
    expect(r).toHaveLength(16)
    expect(r.map((b) => b.id)).not.toContain('sleep')
    expect(r.map((b) => b.id)).not.toContain('old')
    expect(r[0].rating).toBe(5)
    // the biggest bracket that fits
    expect([bracketSize(1), bracketSize(2), bracketSize(5), bracketSize(9), bracketSize(40)]).toEqual([0, 2, 4, 8, 16])
  })

  it('a re-read beats a book with the same stars read once', () => {
    const few = [book('once', { rating: 3, finished: ['2026-01-01'] }), book('twice', { rating: 3, finished: ['2025-01-01', '2026-01-02'] })]
    expect(rankingBooks(few, year).map((b) => b.id)).toEqual(['twice', 'once'])
  })

  it('picks move through the bracket to a champion; a bad pick is ignored', () => {
    expect(seedOrder(4)).toEqual([0, 3, 1, 2])
    const ids = ['a', 'b', 'c', 'd']
    expect(rankingState(ids, []).match).toMatchObject({ round: 'Semi-final', number: 1, of: 2, a: 'a', b: 'd' })
    expect(rankingState(ids, ['d']).match).toMatchObject({ number: 2, a: 'b', b: 'c' })
    expect(rankingState(ids, ['d', 'b']).match).toMatchObject({ round: 'Final', a: 'd', b: 'b' })
    expect(rankingState(ids, ['d', 'b', 'b']).champion).toBe('b')
    expect(rankingState(ids, ['x']).match?.number).toBe(1)
  })
})

describe('darts days and nights', () => {
  it('Monday ticks only in a week without calendar days, until she answers', () => {
    const today = '2026-11-30' // a Monday
    expect(weekOf('2026-12-03')[0]).toBe('2026-11-30')
    expect(showWeekCard(today, new Set(), new Set(), false)).toBe(true)
    expect(showWeekCard(today, new Set(['2026-12-03']), new Set(), false)).toBe(false)
    expect(showWeekCard(today, new Set(), new Set(['2026-12-04']), false)).toBe(false)
    expect(showWeekCard(today, new Set(), new Set(), true)).toBe(false)
    // a calendar day in another week doesn't count
    expect(showWeekCard(today, new Set(['2026-12-10']), new Set(), false)).toBe(true)
  })

  it('a past darts day is not changed by a later calendar read', () => {
    let d: Darts = {}
    d = setDartsDay(d, '2026-11-26', true, '2026-11-26')
    // a week later the calendar no longer has the 26th, but has the 3rd and the 4th
    const next = mergeCalendar(d, { days: ['2026-12-03', '2026-12-04'], windows: [] }, '2026-12-01')
    expect([...dartsDays(next)].sort()).toEqual(['2026-11-26', '2026-12-03', '2026-12-04'])
    // nor added to: a past day the calendar now has stays off
    const later = mergeCalendar({}, { days: ['2026-11-20', '2026-12-03'], windows: [] }, '2026-12-01')
    expect([...dartsDays(later)]).toEqual(['2026-12-03'])
    // an event taken out of the calendar clears a coming day of that week
    const out = mergeCalendar(next, { days: ['2026-12-03'], windows: [] }, '2026-12-01')
    expect([...dartsDays(out)].sort()).toEqual(['2026-11-26', '2026-12-03'])
  })

  it('a week without calendar days keeps her ticks; windows are saved, ended ones stay as they were', () => {
    const ticked = setDartsDay({}, '2026-12-10', true, '2026-12-01')
    const next = mergeCalendar(ticked, { days: ['2026-12-03'], windows: [{ code: 'w', start: '2026-12-11', end: '2027-01-03' }] }, '2026-12-01')
    expect(dartsDays(next).has('2026-12-10')).toBe(true)
    expect(next.t).toBeDefined()
  })

  it('darts nights double 501 pages', () => {
    const books = [book('x', { pages: 300, readingLog: { '2026-11-02': 0.5 }, status: 'reading' } as Partial<Book>)]
    const byDay = dartsPagesByDay(books)
    const plain = play501(byDay, dartsFinishes(books), { from: '2026-11-01', today: '2026-11-02' })
    const night = play501(byDay, dartsFinishes(books), { from: '2026-11-01', today: '2026-11-02', isDartsNight: (d) => d === '2026-11-02' })
    expect(501 - plain.current.herLeft).toBe(150)
    expect(501 - night.current.herLeft).toBe(300)
    // and the season reads her darts days for it
    const d = setDartsDay({ k: '2026-11-01' }, '2026-11-02', true, '2026-11-01')
    expect(501 - season(books, d, '2026-11-02').game!.current.herLeft).toBe(300)
  })

  it('the room from 18:00 on darts days; between legs and night badges', () => {
    const days = new Set(['2026-12-03'])
    expect(nightRoomOn(days, new Date(2026, 11, 3, 17, 59))).toBe(false)
    expect(nightRoomOn(days, new Date(2026, 11, 3, 18, 0))).toBe(true)
    expect(nightRoomOn(days, new Date(2026, 11, 4, 19, 0))).toBe(false)
    const byDay = { '2026-12-03': { pages: 12, books: {} }, '2026-12-04': { pages: 4, books: {} } }
    expect(betweenLegs(byDay, '2026-12-04')).toEqual({ pages: 4, done: false })
    expect(betweenLegs(byDay, '2026-12-03').done).toBe(true)
    expect(nightBadges(byDay, new Set(['2026-12-03', '2026-12-04']), '2026-12-05')).toBe(1)
  })
})

describe('the year in darts', () => {
  it('legs won always; other rows only when not 0; nothing before the kick-off year', () => {
    const books = [book('x', { pages: 600, readingLog: { '2026-11-02': 1 }, finished: ['2026-11-02'] } as Partial<Book>)]
    const y = yearInDarts(books, { k: '2026-11-01' }, 2026, '2026-12-31')!
    expect(y.rows[0]).toEqual(['Legs won', '1'])
    // 600 pages from 501 in one day is no real checkout (over 170, Hanna 30 November)
    expect(y.rows.find(([k]) => k === 'Best checkout')).toBeUndefined()
    expect(yearInDarts(books, { k: '2026-11-01' }, 2025, '2026-12-31')).toBeNull()
    expect(yearInDarts(books, {}, 2026, '2026-12-31')).toBeNull()
    const none = yearInDarts([], { k: '2026-11-01' }, 2026, '2026-12-31')!
    expect(none.rows).toEqual([['Legs won', '0']])
  })
})

describe("part 2's hooks: tournament flights, cabinet shapes and the look's automatic start", () => {
  it('a tournament win earns its winner flights and a cabinet shape; a running window turns the look on', async () => {
    const { tournamentRunning, tournamentTrophies, tournamentWins } = await import('./tournamentRewards')
    const { encodeWindows } = await import('./tournaments')
    const { dartsLookOn } = await import('./look')
    const won = [
      { window: { code: 'w', start: '2026-12-11', end: '2027-01-03' }, champion: true, reached: 4, over: true },
      { window: { code: 'u', start: '2026-03-01', end: '2026-03-03' }, champion: true, reached: 4, over: true },
      { window: { code: 'p', start: '2026-02-01', end: '2026-05-01' }, champion: false, reached: 3, over: true },
    ] as unknown as TournamentResult[]
    expect(tournamentWins(won)).toEqual(['worlds'])
    expect(tournamentTrophies(won).map((t) => [t.shelf, t.id])).toEqual([
      ['tournament', 't-u-2026-03-01'],
      ['tournament', 't-w-2026-12-11'],
    ])
    const d: Darts = { t: encodeWindows([{ code: 'w', start: '2026-12-11', end: '2027-01-03' }]) }
    expect(tournamentRunning(d, '2026-12-20')).toBe(true)
    expect(tournamentRunning(d, '2027-01-04')).toBe(false)
    const now = new Date(2027, 0, 2, 10)
    expect(dartsLookOn({ switchOn: false, now, tournament: tournamentRunning(d, '2027-01-02') })).toBe(true)
  })
})

describe('the darts-night room (review fix 1)', () => {
  it('shows from 18:00 on a darts day after the kick-off, with the leg being played', async () => {
    const { dartsNightRoom } = await import('./nights')
    const books = [book('x', { pages: 300, readingLog: { '2026-12-17': 0.2 }, status: 'reading' } as Partial<Book>)]
    const d = setDartsDay({ k: '2026-12-01' }, '2026-12-17', true, '2026-12-01')
    const s = season(books, d, '2026-12-17')
    const names = { nick: 'Queen', worm: 'The Bookworm' }
    // every day now (Hanna, 3 December): the scoreboard is there before 18:00 too, without the night look
    const day = dartsNightRoom(s.game, s.days, new Date(2026, 11, 17, 17, 59), names)!
    expect(day).toMatchObject({ nick: 'Queen', worm: 'The Bookworm', night: false, sets: [0, 0], legs: [0, 0] })
    const night = dartsNightRoom(s.game, s.days, new Date(2026, 11, 17, 19, 30), names)!
    expect(night).toMatchObject({ nick: 'Queen', worm: 'The Bookworm', night: true })
    expect(night.her).toBe(s.game!.current.herLeft)
    // not a darts day: still the scoreboard, never the night look
    expect(dartsNightRoom(s.game, s.days, new Date(2026, 11, 18, 19, 30), names)).toMatchObject({ night: false })
    expect(dartsNightRoom(null, s.days, new Date(2026, 11, 17, 19, 30), names)).toBeNull()
    // a leg won today, the next starting tomorrow (before SAME_DAY_FROM): the board shows today's leg
    const fake = {
      current: { match: 1, set: 2, start: '2026-12-18', herLeft: 501, wormLeft: 501 },
      legs: [{ match: 1, set: 1, start: '2026-12-10', herLeft: -4, wormLeft: 120 }],
      matches: [{ her: 1, worm: 0, sets: [{ her: 3, worm: 1 }, { her: 0, worm: 0 }] }],
    }
    expect(dartsNightRoom(fake, s.days, new Date(2026, 11, 17, 19, 30), names)).toEqual({
      nick: 'Queen',
      her: 0,
      worm: 'The Bookworm',
      theirs: 120,
      sets: [1, 0],
      legs: [3, 1],
      night: true,
    })
    // before the kick-off: no leg has started, so no scoreboard
    const early = { ...fake, current: { ...fake.current, start: '2027-01-01' }, legs: [] }
    expect(dartsNightRoom(early, s.days, new Date(2026, 11, 17, 12), names)).toBeNull()
  })

  it('shows the current leg with its sets and legs once a leg is won (next leg the same day)', async () => {
    const { dartsNightRoom } = await import('./nights')
    const game = {
      current: { match: 1, set: 1, start: '2026-12-20', herLeft: 380, wormLeft: 470 },
      legs: [
        { match: 1, set: 1, start: '2026-12-10', herLeft: -3, wormLeft: 90 },
        { match: 1, set: 1, start: '2026-12-20', herLeft: 380, wormLeft: 470 },
      ],
      matches: [{ her: 0, worm: 0, sets: [{ her: 1, worm: 0 }] }],
    }
    const score = dartsNightRoom(game, new Set(), new Date(2026, 11, 20, 9), { nick: 'Queen', worm: 'The Bookworm' })!
    expect(score).toMatchObject({ her: 380, theirs: 470, sets: [0, 0], legs: [1, 0], night: false })
  })
})

describe('tester send-back', () => {
  it('a Premier League ends on its last night, even with darts days every week after it', async () => {
    const { decodeWindows, encodeWindows, countdownText } = await import('./tournaments')
    const { savedWindows, tournamentRunning } = await import('./tournamentRewards')
    let d: Darts = {}
    // her darts nights: every Tuesday from 2 Feb 2027 to the end of the year, and the Thursday league nights
    for (let day = '2027-02-02'; day <= '2027-12-31'; ) {
      d = setDartsDay(d, day, true, '2027-01-01')
      const t = new Date(`${day}T00:00:00Z`)
      t.setUTCDate(t.getUTCDate() + 7)
      day = t.toISOString().slice(0, 10)
    }
    for (const day of ['2027-02-04', '2027-03-04', '2027-04-01', '2027-05-27']) d = setDartsDay(d, day, true, '2027-01-01')
    d = mergeCalendar(d, { days: [], windows: [{ code: 'p', start: '2027-02-04', end: '2027-05-27' }] }, '2027-01-01')
    expect(savedWindows(d)).toEqual([{ code: 'p', start: '2027-02-04', end: '2027-05-27' }])
    expect(tournamentRunning(d, '2027-05-27')).toBe(true)
    expect(tournamentRunning(d, '2027-10-20')).toBe(false)
    const worlds = [...savedWindows(d), { code: 'w', start: '2027-12-10', end: '2028-01-03' }]
    expect(countdownText(worlds, '2027-11-20')).toBe('Worlds start in 20 days')
    // every length comes back exactly (a long one with its end piece), also across New Year
    for (const len of [1, 12, 35, 36, 41, 113, 200, 330]) {
      const end = new Date(Date.UTC(2027, 1, 4 + len - 1)).toISOString().slice(0, 10)
      const [w] = decodeWindows(encodeWindows([{ code: 'p', start: '2027-02-04', end }]))
      expect(w.end).toBe(end)
    }
  })

  it('a coming darts night taken out of her calendar is cleared, even in a week left empty; ticks and past days stay', () => {
    const first = mergeCalendar({}, { days: ['2026-12-10'], windows: [] }, '2026-12-01')
    expect(dartsDays(first).has('2026-12-10')).toBe(true)
    const moved = mergeCalendar(first, { days: [], windows: [] }, '2026-12-01', ['2026-12-10'])
    expect(dartsDays(moved).has('2026-12-10')).toBe(false)
    // a day she ticked was never in an answer: it stays
    const ticked = setDartsDay(first, '2026-12-17', true, '2026-12-01')
    const after = mergeCalendar(ticked, { days: [], windows: [] }, '2026-12-01', ['2026-12-10'])
    expect([...dartsDays(after)]).toEqual(['2026-12-17'])
    // a past day stays, whatever the calendar says now
    const past = mergeCalendar(first, { days: [], windows: [] }, '2026-12-11', ['2026-12-10'])
    expect(dartsDays(past).has('2026-12-10')).toBe(true)
  })

  it('reads the Worlds by its official names', async () => {
    const { tournamentIn } = await import('./tournaments')
    for (const n of ['PDC World Darts Championship', 'World Darts Championship final', 'PDC World Championship']) expect(tournamentIn(n)?.code).toBe('w')
  })
})

describe('the year in darts: the World Cup with her dog (Hanna, 3 Dec)', () => {
  it('adds a row for the World Cup she played in pairs with her dog, and none without a dog', () => {
    const cup = { code: 'c', start: '2027-06-01', end: '2027-06-10' }
    let d: Darts = { k: '2027-01-01', t: encodeWindows([cup]) }
    for (let i = 1; i <= 10; i++) d = setDartsDay(d, `2027-06-${String(i).padStart(2, '0')}`, true, '2027-01-01')
    const log: Record<string, number> = {}
    for (let i = 0; i < 160; i++) log[addDaysIso('2027-01-01', i)] = 1 / 400
    const books = [book('long', { pages: 400 * 160, status: 'reading', readingLog: log } as Partial<Book>)]
    const withDog = yearInDarts(books, d, 2027, '2027-12-31', {}, { n: 'Pip', p: 250 })!
    const row = withDog.rows.find(([k]) => k === 'World Cup with Pip')
    expect(row).toBeDefined()
    expect(row![1]).not.toBe('still playing')
    const noDog = yearInDarts(books, d, 2027, '2027-12-31')!
    expect(noDog.rows.some(([k]) => k.startsWith('World Cup'))).toBe(false)
  })
})
