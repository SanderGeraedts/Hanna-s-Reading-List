import { describe, expect, it } from 'vitest'
import { addDays } from '../insightsMore'
import type { DartsFinish, DartsPages } from './pages'
import { FACTOR_MAX, FACTOR_MIN, SAME_DAY_FROM, carryOver, play501 } from './game'
import { dartsStats } from './stats'
import { dayMoment } from './moments'

/** 501 against The Bookworm (T-0150, D-0116 §3–§6). */

const FROM = '2026-01-01'

/** 28 days of history before the kick-off at `per` pages a day: usual reading and calendar day = `per` */
function history(per: number): DartsPages {
  const out: DartsPages = {}
  for (let i = 1; i <= 28; i++) out[addDays(FROM, -i)] = { pages: per, books: { old: per } }
  return out
}
const day = (n: number) => addDays(FROM, n)
const read = (by: DartsPages, n: number, pages: number, book = 'a') => {
  const d = (by[day(n)] ??= { pages: 0, books: {} })
  d.pages += pages
  d.books[book] = (d.books[book] ?? 0) + pages
}
const finish = (n: number, bookId = 'a', over: Partial<DartsFinish> = {}): DartsFinish => ({
  day: day(n),
  bookId,
  title: `Book ${bookId}`,
  pages: 300,
  lastOfSeries: false,
  ...over,
})

describe('501: legs', () => {
  it('wins a leg only on a finish day at or below 0, not on the day she only passes 0', () => {
    const by = history(10)
    for (let i = 0; i < 8; i++) read(by, i, 100)
    // at day 4 she is at 1, day 5 at -99: no finish until day 7
    const g = play501(by, [finish(7)], { from: FROM, today: day(7) })
    const leg = g.legs[0]
    expect(leg.winner).toBe('her')
    expect(leg.end).toBe(day(7))
    expect(leg.checkout?.bookId).toBe('a')
    // a finish before she reached 0 checks out nothing
    const early = play501(by, [finish(2)], { from: FROM, today: day(7) })
    expect(early.legs[0].winner).toBeUndefined()
    expect(early.current.herLeft).toBeLessThanOrEqual(0)
  })

  it('starts the next leg the next day at 501, pages past 0 not carried', () => {
    const by = history(10)
    read(by, 0, 600)
    const g = play501(by, [finish(0)], { from: FROM, today: day(1) })
    expect(g.legs[1].start).toBe(day(1))
    expect(g.legs[1].startAt).toBe(501)
    expect(g.current).toBe(g.legs[1])
  })

  it('3 legs a set, 3 sets a match; then a new match', () => {
    const by = history(30)
    const fin: DartsFinish[] = []
    for (let i = 0; i < 9; i++) {
      read(by, i, 600)
      fin.push(finish(i))
    }
    const g = play501(by, fin, { from: FROM, today: day(9) })
    const m = g.matches[0]
    expect(m.winner).toBe('her')
    expect(m.sets).toHaveLength(3)
    for (const s of m.sets) expect(s.legs).toHaveLength(3)
    expect(m.end).toBe(day(8))
    expect(g.matches[1].start).toBe(day(9))
    expect(g.matches[1].rematch).toBe(false)
    expect(g.current.startAt).toBe(501)
  })

  it('The Bookworm keeps reading on days she does not, and wins legs; a lost match starts a rematch at 451', () => {
    const by = history(30)
    const g = play501(by, [], { from: FROM, today: day(400) })
    expect(g.legs[0].wormLeft).toBeLessThan(501)
    expect(g.legs[0].winner).toBe('worm')
    expect(g.matches[0].winner).toBe('worm')
    const second = g.matches[1]
    expect(second.rematch).toBe(true)
    expect(second.sets[0].legs[0].startAt).toBe(451)
    expect(second.sets[0].legs[0].rematch).toBe(true)
    // only the first leg of the rematch starts at 451
    expect(second.sets[0].legs[1]?.startAt ?? 501).toBe(501)
  })

  it("both start on 501 on kick-off day; The Bookworm's pages for a day count only once it is over", () => {
    const kick = play501(history(30), [], { from: FROM, today: FROM })
    expect(kick.current.herLeft).toBe(501)
    expect(kick.current.wormLeft).toBe(501)
    // the next morning: yesterday counts, today not yet
    const next = play501(history(30), [], { from: FROM, today: day(1) })
    expect(next.current.wormLeft).toBe(501 - 30)
  })

  it('a tie day goes to her', () => {
    // the worm reads 30 a day: 17 days to reach 0 (30 × 17 = 510); she reaches 0 on day 16 too
    const by = history(30)
    for (let i = 0; i < 17; i++) read(by, i, i === 16 ? 21 : 30)
    // the worm’s day 16 counts once day 16 is over
    const g = play501(by, [finish(16)], { from: FROM, today: day(17) })
    expect(g.legs[0].wormLeft).toBeLessThanOrEqual(0)
    expect(g.legs[0].herLeft).toBeLessThanOrEqual(0)
    expect(g.legs[0].winner).toBe('her')
  })

  it("The Bookworm's factor moves 5 % per match within 0.8–1.25", () => {
    const by = history(30)
    const fin: DartsFinish[] = []
    for (let i = 0; i < 9; i++) {
      read(by, i, 600)
      fin.push(finish(i))
    }
    expect(play501(by, fin, { from: FROM, today: day(9) }).factor).toBeCloseTo(1.05)
    expect(play501(by, fin, { from: FROM, today: day(9), factorStart: 1.25 }).factor).toBe(FACTOR_MAX)
    const lost = play501(history(30), [], { from: FROM, today: day(170) })
    expect(lost.matches[0].winner).toBe('worm')
    expect(lost.factor).toBeCloseTo(0.95)
    expect(lost.matches[1].factor).toBeCloseTo(0.95)
    expect(play501(history(30), [], { from: FROM, today: day(170), factorStart: 0.8 }).factor).toBe(FACTOR_MIN)
    // many lost matches never go below 0.8
    expect(play501(history(30), [], { from: FROM, today: day(2000) }).factor).toBeGreaterThanOrEqual(FACTOR_MIN)
  })

  it('a darts night counts her pages double', () => {
    const by = history(10)
    read(by, 0, 100)
    const g = play501(by, [], { from: FROM, today: day(0), isDartsNight: (d) => d === day(0) })
    expect(g.current.herLeft).toBe(301)
  })
})

describe('501: big moments', () => {
  it('180 at 3 × her usual reading day, Ton-forty at 2⅓ ×, Ton at 1⅔ ×, only the highest', () => {
    expect(dayMoment(90, 30)).toBe('180')
    expect(dayMoment(70, 30)).toBe('ton-forty')
    expect(dayMoment(50, 30)).toBe('ton')
    expect(dayMoment(49, 30)).toBeNull()
    const by = history(30)
    read(by, 0, 90)
    read(by, 1, 75)
    read(by, 2, 60) // the window has moved on: usual is now 33.75
    const g = play501(by, [], { from: FROM, today: day(2) })
    expect(g.legs[0].moments.map((m) => m.kind)).toEqual(['180', 'ton-forty', 'ton'])
  })

  it('a nine-darter: a leg won within 9 days, reading every day', () => {
    const by = history(30)
    for (let i = 0; i < 9; i++) read(by, i, 60)
    const g = play501(by, [finish(8)], { from: FROM, today: day(8) })
    expect(g.legs[0].moments.map((m) => m.kind)).toContain('nine-darter')
    // a day off in between: no nine-darter
    const gap = history(30)
    for (let i = 0; i < 9; i++) if (i !== 4) read(gap, i, 70)
    const g2 = play501(gap, [finish(8)], { from: FROM, today: day(8) })
    expect(g2.legs[0].winner).toBe('her')
    expect(g2.legs[0].moments.map((m) => m.kind)).not.toContain('nine-darter')
    // the day off repaired with a skip day: a nine-darter after all, and no pages from it
    const g3 = play501(gap, [finish(8)], { from: FROM, today: day(8), repaired: new Set([day(4)]) })
    expect(g3.legs[0].moments.map((m) => m.kind)).toContain('nine-darter')
    expect(g3.legs[0].readingDays).toBe(8)
    expect(g3.legs[0].pages).toBe(g2.legs[0].pages)
  })

  it('a big fish (checkout book of 170 pages or more) and a bullseye finish (last of a series)', () => {
    const by = history(30)
    read(by, 0, 600)
    read(by, 1, 600)
    const g = play501(by, [finish(0, 'a', { pages: 170 }), finish(1, 'b', { pages: 169, lastOfSeries: true })], { from: FROM, today: day(1) })
    expect(g.legs[0].moments.map((m) => m.kind)).toContain('big-fish')
    expect(g.legs[1].moments.map((m) => m.kind)).not.toContain('big-fish')
    expect(g.legs[1].moments.map((m) => m.kind)).toContain('bullseye')
  })

  it('a whitewash: a set won 3–0', () => {
    const by = history(30)
    const fin: DartsFinish[] = []
    for (let i = 0; i < 3; i++) {
      read(by, i, 600)
      fin.push(finish(i))
    }
    const g = play501(by, fin, { from: FROM, today: day(2) })
    expect(g.matches[0].sets[0].whitewash).toBe(true)
    expect(g.legs[2].moments.map((m) => m.kind)).toContain('whitewash')
    expect(dartsStats(g, by, FROM, day(2)).moments.whitewash).toBe(1)
  })
})

describe('501: book of the match and stats', () => {
  it('the book that scored the most pages in the match', () => {
    const by = history(30)
    const fin: DartsFinish[] = []
    for (let i = 0; i < 9; i++) {
      read(by, i, 500, 'big')
      read(by, i, 100, i === 3 ? 'small' : 'big')
      fin.push(finish(i, 'big'))
    }
    const g = play501(by, fin, { from: FROM, today: day(8) })
    expect(g.matches[0].bookOfMatch?.bookId).toBe('big')
    expect(g.matches[0].bookOfMatch?.pages).toBe(5300)
  })

  it('works out averages, head to head, the best run and the biggest checkout', () => {
    const by = history(30)
    read(by, 0, 600)
    read(by, 1, 550)
    const g = play501(by, [finish(0, 'a', { pages: 640, title: 'Big one' }), finish(1, 'b')], { from: FROM, today: day(1) })
    const s = dartsStats(g, by, FROM, day(1))
    expect(s.average).toBe(575)
    expect(s.bestLeg).toBe(600)
    expect(s.legs).toEqual({ her: 2, worm: 0 })
    expect(s.bestRun).toBe(2)
    // both legs were finished from 501 in one day: no real checkout (over 170), but the biggest winning book
    expect(s.biggestCheckout).toBeNull()
    expect(s.biggestBook?.pages).toBe(640)
    expect(s.biggestBook?.title).toBe('Big one')
    expect(dartsStats(play501({}, [], { from: FROM, today: FROM }), {}, FROM, FROM).average).toBeNull()
  })

  it('a real checkout is what was left that morning, 2–170 with a real finish (Hanna, 30 November)', () => {
    const by = history(30)
    read(by, 0, 400) // 101 left
    read(by, 1, 150)
    const g = play501(by, [finish(1, 'a', { pages: 280, title: 'Dragon' })], { from: FROM, today: day(1) })
    const s = dartsStats(g, by, FROM, day(1))
    expect(s.biggestCheckout).toEqual({ score: 101, title: 'Dragon', bookId: 'a' })
    expect(s.biggestBook?.pages).toBe(280)
  })
})

describe('the rules agreed on 30 November 2026 (from RULES_FROM)', () => {
  const NEW = '2026-12-01'
  const nd = (n: number) => addDays(NEW, n)
  const hist = (per: number): DartsPages => {
    const out: DartsPages = {}
    for (let i = 1; i <= 28; i++) out[addDays(NEW, -i)] = { pages: per, books: { old: per } }
    return out
  }
  const at = (by: DartsPages, n: number, pages: number, sleep = 0) => {
    const d = (by[nd(n)] ??= { pages: 0, books: {} })
    d.pages += pages
    if (pages) d.books.a = (d.books.a ?? 0) + pages
    if (sleep) d.sleep = (d.sleep ?? 0) + sleep
  }
  const fin = (n: number): DartsFinish => ({ day: nd(n), bookId: 'a', title: 'Book a', pages: 300, lastOfSeries: false })

  it('sleep reads count their pages, never doubled on a darts night', () => {
    const by = hist(10)
    at(by, 0, 100, 50)
    const g = play501(by, [], { from: NEW, today: nd(0), isDartsNight: () => true })
    expect(g.current?.herLeft).toBe(501 - 200 - 50)
  })

  it('sleep reads before the new rules still count nothing', () => {
    const by = history(10)
    read(by, 0, 100)
    by[day(0)].sleep = 50
    const g = play501(by, [], { from: FROM, today: day(0) })
    expect(g.current?.herLeft).toBe(401)
  })

  it('a nine-darter is a leg won within 3 reading days; a 5-day leg is not one', () => {
    const quick = hist(10)
    at(quick, 0, 200)
    at(quick, 1, 200)
    at(quick, 2, 150)
    const g = play501(quick, [fin(2)], { from: NEW, today: nd(2) })
    expect(g.legs[0].moments.map((m) => m.kind)).toContain('nine-darter')
    const slow = hist(10)
    for (let i = 0; i < 5; i++) at(slow, i, 110)
    const h = play501(slow, [fin(4)], { from: NEW, today: nd(4) })
    expect(h.legs[0].winner).toBe('her')
    expect(h.legs[0].moments.map((m) => m.kind)).not.toContain('nine-darter')
  })
})

describe('501: the season ends with a match still going (Hanna, 3 December 2026)', () => {
  const K = '2027-01-01'
  const d = (n: number) => addDays(K, n)
  function hist(per: number): DartsPages {
    const out: DartsPages = {}
    for (let i = 1; i <= 28; i++) out[addDays(K, -i)] = { pages: per, books: { old: per } }
    return out
  }
  it('whoever won more legs wins the match there; a new match starts at 501 the next day', () => {
    const by = hist(10)
    for (let i = 0; i < 4; i++) by[d(i)] = { pages: 200, books: { a: 200 } }
    const fin = { day: d(3), bookId: 'a', title: 'A', pages: 300, lastOfSeries: false }
    // she wins leg 1 on day 3; the season ends on day 5
    const g = play501(by, [fin], { from: K, today: d(8), seasonEnds: new Set([d(5)]) })
    const m = g.matches[0]
    expect(m.winner).toBe('her')
    expect(m.end).toBe(d(5))
    expect(m.seasonEnd).toBe(true)
    expect(g.matches[1].start).toBe(d(6))
    expect(g.matches[1].rematch).toBe(false)
    expect(g.current.startAt).toBe(501)
  })
  it('level on legs: fewer pages left in the leg wins; nothing changes without a season end', () => {
    const by = hist(10)
    by[d(0)] = { pages: 300, books: { a: 300 } }
    const g = play501(by, [], { from: K, today: d(4), seasonEnds: new Set([d(2)]) })
    expect(g.matches[0].winner).toBe('her')
    expect(g.legs[0].seasonEnd).toBe(true)
    const plain = play501(by, [], { from: K, today: d(4) })
    expect(plain.matches[0].winner).toBeUndefined()
  })
})

describe('501: the next leg starts the same day (Hanna, 3 Dec)', () => {
  const D = SAME_DAY_FROM
  const hist = (per: number): DartsPages => {
    const out: DartsPages = {}
    for (let i = 1; i <= 28; i++) out[addDays(D, -i)] = { pages: per, books: { old: per } }
    return out
  }

  it('starts the next leg on the win day, with only her pages after the win', () => {
    const by = hist(10)
    by[addDays(D, 0)] = { pages: 400, books: { a: 400 } }
    by[addDays(D, 1)] = { pages: 250, books: { a: 250 } }
    const fin: DartsFinish[] = [{ day: addDays(D, 1), bookId: 'a', title: 'A', pages: 300, lastOfSeries: false }]
    const g = play501(by, fin, { from: D, today: addDays(D, 2) })
    expect(g.legs[0].end).toBe(addDays(D, 1))
    expect(g.legs[1].start).toBe(addDays(D, 1))
    // she stood at 101 that morning: 149 of her 250 pages came after the win
    expect(g.legs[1].pages).toBe(149)
    expect(g.current).toBe(g.legs[1])
  })

  it('legs won before the change still start the next day', () => {
    const by = history(10)
    read(by, 0, 600)
    const g = play501(by, [finish(0)], { from: FROM, today: day(1) })
    expect(g.legs[1].start).toBe(day(1))
    expect(g.legs[1].herLeft).toBe(501)
  })

  it('carries only what came after the win', () => {
    expect(carryOver({ winner: 'her', pages: 250, leftBefore: 101, wormDay: 20, wormLeft: 300 })).toEqual({ her: 149, worm: 12 })
    // already past 0 that morning: every page that day came after reaching 0
    expect(carryOver({ winner: 'her', pages: 50, leftBefore: -10, wormDay: 20, wormLeft: 300 })).toEqual({ her: 50, worm: 20 })
    // The Bookworm checks out at the end of its day: only its pages past 0, none of hers
    expect(carryOver({ winner: 'worm', pages: 30, leftBefore: 80, wormDay: 20, wormLeft: -7 })).toEqual({ her: 0, worm: 7 })
  })
})
