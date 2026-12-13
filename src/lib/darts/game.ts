import { addDays } from '../insightsMore'
import type { DartsFinish, DartsPages, Quarter } from './pages'
import { usualCalendarDay, usualReadingDay } from './pages'
import { dayMoment, legMoments } from './moments'
import type { Moment } from './moments'
import { checkoutFor } from './checkout'
import { levelFactor } from './levels'

/**
 * 501 against The Bookworm (D-0116 §3–§6), worked out from her darts pages and finishes from the
 * kick-off day; nothing per game is saved. Pure: part 2 (trophy cabinet, flights, Arrange by
 * darts) and part 3 (tournaments reuse the leg scoring; darts nights pass `isDartsNight`) read
 * the same timeline.
 *
 * - Her darts pages count down from 501 (451 in the first leg of a rematch). At or below 0 the leg
 *   is hers on the day she finishes a book (no bust); passing 0 alone wins nothing.
 * - The Bookworm reads every calendar day: her usual calendar day × its factor, whole pages,
 *   counted once the day is over (today never counts yet). It checks out the day it reaches 0.
 *   Both on the same day: the leg is hers.
 * - The next leg starts the next day; pages past 0 are not carried. 3 legs a set, 3 sets a match.
 *   From SAME_DAY_FROM (Hanna, 3 December) the next leg and the next match start the same day, with
 *   only the pages read after the win (see carryOver).
 * - After each match the factor moves 5 % (up when she won, down when she lost), within
 *   0.8–1.25; after a lost match her first leg starts at 451.
 * - Easy or hard (T-0207): in a match she chose easy The Bookworm's day is × 0.8, hard × 1.2, on
 *   top of the factor; an easy match never moves the factor, won or lost.
 */

export type Side = 'her' | 'worm'

export const START = 501
export const REMATCH_START = 451
/**
 * The darts rules Hanna agreed on 30 November 2026 count from this day; what happened before keeps
 * the old rules, so nothing she already won changes: every match starts at 501 (no 451 rematch),
 * sleep reads count their pages (never doubled or boosted), a nine-darter is a leg won within 3
 * reading days, and a whitewash is a match won without losing a leg.
 */
export const RULES_FROM = '2026-12-01'
/**
 * From this day (Hanna, 3 December 2026) the next leg, set and match start on the day the last one
 * was won, not the next day; legs won before it keep their next-day start, so nothing changes.
 */
export const SAME_DAY_FROM = '2026-12-03'

/**
 * The pages that count for a leg starting on the day the last one was won (Hanna, 3 December:
 * "pages read after the win"). Only day totals are kept, so: when she won, her pages that day past
 * where she stood that morning (she had to read those first), and The Bookworm only the same share
 * of its day; when The Bookworm won, it checked out at the end of its day, so only its pages past 0,
 * and none of hers.
 */
export function carryOver(o: { winner: Side; pages: number; leftBefore: number; wormDay: number; wormLeft: number }): { her: number; worm: number } {
  if (o.winner === 'worm') return { her: 0, worm: Math.min(o.wormDay, Math.max(0, -o.wormLeft)) }
  const her = Math.max(0, Math.min(o.pages, o.pages - Math.max(0, o.leftBefore)))
  return { her, worm: o.pages > 0 ? Math.round((o.wormDay * her) / o.pages) : 0 }
}

/** a leg won within this many reading days is a nine-darter (from RULES_FROM) */
export const NINE_NEW = 3
export const LEGS_PER_SET = 3
export const SETS_PER_MATCH = 3
export const FACTOR_MIN = 0.8
export const FACTOR_MAX = 1.25
export const FACTOR_STEP = 0.05

export interface Checkout {
  bookId: string
  title: string
  /** the checkout book's length in darts pages */
  pages: number
  /**
   * The real checkout (Hanna, 30 November): the score she had left that morning, when it can be
   * checked out like in darts (2–170 with a real finish). Left out for a bigger finish, or for legs
   * played before this was kept.
   */
  score?: number
  /** checked out by passing this quarter mark of the book, not by finishing it (Hanna, 4 December 2026) */
  quarter?: Quarter
}

export interface Leg {
  match: number
  set: number
  /** 1–3 within its set */
  leg: number
  /** 1–9 within its match */
  number: number
  /** the first day of the leg; from SAME_DAY_FROM the day the last one was won, before it the day after */
  start: string
  /** the day it was won; left out while it is playing */
  end?: string
  /** 501, or 451 in the first leg of a rematch */
  startAt: number
  /** pages left; at or below 0 she needs a finished book */
  herLeft: number
  wormLeft: number
  winner?: Side
  checkout?: Checkout
  moments: Array<{ day: string; kind: Moment }>
  /** days played so far (start to end or today) */
  days: number
  /** days with darts pages */
  readingDays: number
  /** her darts pages in this leg */
  pages: number
  /** her darts pages per reading day; null with no reading day */
  average: number | null
  rematch: boolean
  /** the season ended while it was playing (Hanna, 3 December 2026): no winner, its match was decided */
  seasonEnd?: true
}

export interface DartsSet {
  match: number
  set: number
  legs: Leg[]
  her: number
  worm: number
  winner?: Side
  /** won 3–0 */
  whitewash: boolean
}

export interface Match {
  number: number
  start: string
  end?: string
  sets: DartsSet[]
  her: number
  worm: number
  winner?: Side
  /** a rematch: her first leg started at 451 */
  rematch: boolean
  /** The Bookworm's factor during this match */
  factor: number
  /** she chose this match easy (The Bookworm × 0.8) or hard (× 1.2) on its first day (T-0207); left out: normal */
  level?: 'e' | 'h'
  /** the book that scored the most darts pages in the match (finished matches) */
  bookOfMatch?: { bookId: string; pages: number }
  /** decided at the end of the season (the Worlds' last day): whoever was ahead won */
  seasonEnd?: true
}

export type DartsEventKind =
  | 'leg-start'
  | 'rematch'
  | Moment
  | 'leg-her'
  | 'leg-worm'
  | 'set-her'
  | 'set-worm'
  | 'match-her'
  | 'match-worm'

export interface DartsEvent {
  day: string
  kind: DartsEventKind
  match: number
  set: number
  leg: number
  /** on 'leg-her': checked out at this quarter mark of `title`, not by finishing a book */
  quarter?: Quarter
  title?: string
}

export interface Game {
  matches: Match[]
  /** every leg, oldest first */
  legs: Leg[]
  /** the leg being played (before SAME_DAY_FROM it could start tomorrow when one was won today) */
  current: Leg
  /** The Bookworm's factor now */
  factor: number
  /** what happened, oldest first: for the caller */
  events: DartsEvent[]
}

export interface PlayOptions {
  /** the kick-off day (D-0117 `k`) */
  from: string
  /** the last day to play; the device's today by default is the caller's job */
  today: string
  factorStart?: number
  /** a darts night (D-0118): her pages count double that day */
  isDartsNight?: (day: string) => boolean
  /** days she repaired with a skip day (skip days): they count as read for a nine-darter, never for pages */
  repaired?: ReadonlySet<string>
  /**
   * The last day of each darts season (the Worlds' last day). A match still going at the end of that
   * day is decided there (Hanna, 3 December 2026): more legs won wins; level on legs, fewer pages
   * left in the leg being played wins; still level, she does. The next match starts at 501.
   */
  seasonEnds?: ReadonlySet<string>
  /** her easy or hard choice per match number (T-0207, `levels.ts`); left out: every match normal */
  level?: (match: number) => 'e' | 'h' | undefined
}

/** Season ends before this day never decide a match (they were played under the old rule). */
export const SEASON_END_FROM = '2026-12-03'

const clampFactor = (f: number) => Math.round(Math.min(FACTOR_MAX, Math.max(FACTOR_MIN, f)) * 10_000) / 10_000

/** The factor after a match: 5 % up when she won, down when she lost; an easy match leaves it (T-0207). */
export const nextFactor = (factor: number, winner: Side, level?: 'e' | 'h') =>
  level === 'e' ? factor : clampFactor(factor * (winner === 'her' ? 1 + FACTOR_STEP : 1 - FACTOR_STEP))

/** The 501 timeline from `from` to `today`. */
export function play501(byDay: DartsPages, finishes: readonly DartsFinish[], opts: PlayOptions): Game {
  const { from, today } = opts
  const finishOn = new Map<string, DartsFinish[]>()
  for (const f of finishes) if (f.day >= from) finishOn.set(f.day, [...(finishOn.get(f.day) ?? []), f])

  let factor = clampFactor(opts.factorStart ?? 1)
  const matches: Match[] = []
  const legs: Leg[] = []
  const events: DartsEvent[] = []
  const bookPages = new Map<string, number>()

  const newMatch = (start: string, rematch: boolean): Match => {
    const number = matches.length + 1
    const level = opts.level?.(number)
    const m: Match = { number, start, sets: [], her: 0, worm: 0, rematch, factor, ...(level && { level }) }
    matches.push(m)
    bookPages.clear()
    return m
  }
  const newSet = (m: Match): DartsSet => {
    const s: DartsSet = { match: m.number, set: m.sets.length + 1, legs: [], her: 0, worm: 0, whitewash: false }
    m.sets.push(s)
    return s
  }
  const newLeg = (m: Match, s: DartsSet, start: string): Leg => {
    const first = m.sets.length === 1 && s.legs.length === 0
    const startAt = m.rematch && first && start < RULES_FROM ? REMATCH_START : START
    const l: Leg = {
      match: m.number,
      set: s.set,
      leg: s.legs.length + 1,
      number: m.sets.reduce((n, x) => n + x.legs.length, 0) + 1,
      start,
      startAt,
      herLeft: startAt,
      wormLeft: START,
      moments: [],
      days: 0,
      readingDays: 0,
      pages: 0,
      average: null,
      rematch: m.rematch && first,
    }
    s.legs.push(l)
    legs.push(l)
    if (start <= today) {
      const at = { day: start, match: m.number, set: s.set, leg: l.leg }
      events.push({ ...at, kind: l.rematch ? 'rematch' : 'leg-start' })
    }
    return l
  }

  let match = newMatch(from, false)
  let set = newSet(match)
  let leg = newLeg(match, set, from)
  // a leg's reading days plus its repaired days, for moments that need every day read
  let keptLeg = leg
  let streakDays = 0

  for (let day = from; day <= today; day = addDays(day, 1)) {
    const at = { day, match: match.number, set: set.set, leg: leg.leg }
    const raw = byDay[day]
    const double = opts.isDartsNight?.(day) ? 2 : 1
    // sleep reads count their pages from RULES_FROM, never doubled or boosted (Hanna, 30 November)
    // podcast listening (5 Dec 2026) counts as it is too
    const pages = Math.round((raw?.pages ?? 0) * double + (day >= RULES_FROM ? (raw?.sleep ?? 0) : 0) + (raw?.podcast ?? 0))
    const read = pages > 0
    leg.days++
    if (keptLeg !== leg) {
      keptLeg = leg
      streakDays = 0
    }
    if (read || opts.repaired?.has(day)) streakDays++
    if (raw && read) {
      leg.readingDays++
      leg.pages += pages
      for (const [id, p] of Object.entries(raw.books)) bookPages.set(id, (bookPages.get(id) ?? 0) + p * double)
      const moment = dayMoment(pages, usualReadingDay(byDay, day))
      if (moment) {
        leg.moments.push({ day, kind: moment })
        events.push({ ...at, kind: moment })
      }
    }
    const leftBefore = leg.herLeft
    leg.herLeft -= pages
    // its pages for a day count once that day is over, so it never leads before she has had her
    // chance: both on 501 on kick-off day and every morning (D-0116 §4 note, UX review 29 Nov)
    const wormDay = day < today ? Math.round(usualCalendarDay(byDay, day) * factor * levelFactor(match.level)) : 0
    leg.wormLeft -= wormDay
    leg.average = leg.readingDays ? leg.pages / leg.readingDays : null

    // she checks out on a finish day at or below 0; a tie goes to her
    const done = leg.herLeft <= 0 ? finishOn.get(day) : undefined
    let winner: Side | undefined
    if (done?.length) {
      winner = 'her'
      // the checkout book: a finished book before a quarter mark, then the one she read most of that day
      const pick = [...done].sort((a, b) => Number(!!a.quarter) - Number(!!b.quarter) || (raw?.books[b.bookId] ?? 0) - (raw?.books[a.bookId] ?? 0))[0]
      leg.checkout = { bookId: pick.bookId, title: pick.title, pages: pick.pages, ...(pick.quarter && { quarter: pick.quarter }) }
      if (leftBefore >= 2 && checkoutFor(leftBefore)) leg.checkout.score = leftBefore
      for (const kind of legMoments({
        days: leg.days,
        readingDays: Math.max(leg.readingDays, streakDays),
        // a quarter mark wins the leg, but a big fish needs a finished book (Hanna, 4 December 2026)
        checkoutPages: pick.quarter ? 0 : pick.pages,
        lastOfSeries: !pick.quarter && done.some((f) => f.lastOfSeries && !f.quarter && f.bookId === pick.bookId),
        newRules: day >= RULES_FROM,
        realReadingDays: leg.readingDays,
      })) {
        leg.moments.push({ day, kind })
        events.push({ ...at, kind })
      }
    } else if (leg.wormLeft <= 0) winner = 'worm'
    if (!winner) {
      if (day < today && day >= SEASON_END_FROM && opts.seasonEnds?.has(day)) endOfSeason(day, true)
      continue
    }

    leg.winner = winner
    leg.end = day
    set[winner]++
    const q = winner === 'her' ? leg.checkout?.quarter : undefined
    events.push({ ...at, kind: winner === 'her' ? 'leg-her' : 'leg-worm', ...(q && { quarter: q, title: leg.checkout!.title }) })
    // from SAME_DAY_FROM the next one starts today, with only the pages read after the win
    const sameDay = day >= SAME_DAY_FROM
    const next = sameDay ? day : addDays(day, 1)
    const carry = carryOver({ winner, pages, leftBefore, wormDay, wormLeft: leg.wormLeft })
    const startWith = (l: Leg) => {
      if (!sameDay) return
      l.days = 1
      l.herLeft -= carry.her
      l.wormLeft -= carry.worm
      if (carry.her > 0) {
        l.readingDays = 1
        l.pages = carry.her
        l.average = carry.her
      }
    }
    const lastDay = day < today && day >= SEASON_END_FROM && !!opts.seasonEnds?.has(day)
    if (set[winner] < LEGS_PER_SET) {
      if (lastDay) {
        endOfSeason(day, false)
        continue
      }
      leg = newLeg(match, set, next)
      startWith(leg)
      continue
    }
    set.winner = winner
    set.whitewash = set[winner === 'her' ? 'worm' : 'her'] === 0
    // before RULES_FROM a set won 2–0 was a whitewash; from then on a whole match without losing a leg
    const matchDone = match[winner] + 1 >= SETS_PER_MATCH
    const whitewash =
      day < RULES_FROM ? set.whitewash : matchDone && winner === 'her' && [...match.sets].every((x) => x.worm === 0)
    if (whitewash && winner === 'her') {
      leg.moments.push({ day, kind: 'whitewash' })
      events.push({ ...at, kind: 'whitewash' })
    }
    match[winner]++
    if (match[winner] < SETS_PER_MATCH) {
      events.push({ ...at, kind: winner === 'her' ? 'set-her' : 'set-worm' })
      if (lastDay) {
        endOfSeason(day, false)
        continue
      }
      set = newSet(match)
      leg = newLeg(match, set, next)
      startWith(leg)
      continue
    }
    match.winner = winner
    match.end = day
    events.push({ ...at, kind: winner === 'her' ? 'match-her' : 'match-worm' })
    let best: { bookId: string; pages: number } | undefined
    for (const [bookId, p] of bookPages) if (!best || p > best.pages) best = { bookId, pages: Math.round(p) }
    if (best) match.bookOfMatch = best
    factor = nextFactor(factor, winner, match.level)
    match = newMatch(next, winner === 'worm')
    set = newSet(match)
    leg = newLeg(match, set, next)
    startWith(leg)
    // a match that ended on the season's last day: the next one simply starts the new season
  }

  /** the season ends with a match still going: whoever is ahead wins it, a new one starts tomorrow */
  function endOfSeason(day: string, legOpen: boolean) {
    const legsOf = (side: Side) => match.sets.reduce((n, s) => n + s[side], 0)
    const her = legsOf('her')
    const worm = legsOf('worm')
    const winner: Side = her !== worm ? (her > worm ? 'her' : 'worm') : legOpen && leg.wormLeft < Math.max(0, leg.herLeft) ? 'worm' : 'her'
    const at = { day, match: match.number, set: set.set, leg: leg.leg }
    if (legOpen) {
      leg.end = day
      leg.seasonEnd = true
    }
    match.winner = winner
    match.end = day
    match.seasonEnd = true
    events.push({ ...at, kind: winner === 'her' ? 'match-her' : 'match-worm' })
    let best: { bookId: string; pages: number } | undefined
    for (const [bookId, p] of bookPages) if (!best || p > best.pages) best = { bookId, pages: Math.round(p) }
    if (best) match.bookOfMatch = best
    factor = nextFactor(factor, winner, match.level)
    const next = addDays(day, 1)
    // a fresh start for the new season: 501, never a 451 rematch
    match = newMatch(next, false)
    set = newSet(match)
    leg = newLeg(match, set, next)
  }

  return { matches, legs, current: leg, factor, events }
}
