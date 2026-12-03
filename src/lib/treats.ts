import type { Book } from './library'
import { localDay, timesRead } from './library'
import { challengeBooks, challengeDone, ruleOptions } from './ownChallenges'
import type { OwnChallenge } from './ownChallenges'
import { seriesGroups } from './series'
import { sleepReadIds } from './sleepSeries'
import { booksForChallenge } from './sleepCounts'
import { isExtras, treatStart } from './extras'
import type { Extras, Treat } from './extras'
import { keptDaySet, readingDays as allReadingDays } from './keptDays'

/**
 * Treat yourself (T-0139, D-0107): what her books have earned. Nothing here is saved; it is
 * all worked out from her books, the extras entry and her goals.
 *
 * The rules (D-0107 §3-4): only what happens after the moment it was set up counts; sleep
 * reads never count; a wishlist book needs first reads (no re-reads).
 */

const dayOf = (t: number) => localDay(new Date(t))

/** Each read of a book as a day, oldest first; reads without a day ('') come first. */
function readDays(b: Book): string[] {
  const days = [...(b.finished ?? [])].sort()
  const reads = Math.max(timesRead(b), days.length)
  return [...Array<string>(Math.max(0, reads - days.length)).fill(''), ...days]
}

/** The day she first finished a book, or '' when the first read has no day (it was before). */
const firstReadDay = (b: Book): string => readDays(b)[0] ?? ''

const shelfOnly = (books: readonly Book[]) => books.filter((b) => !b.wish)

// ---- a wishlist book every N books ------------------------------------------------------

export interface WishlistTreats {
  on: boolean
  every: number
  /** first reads toward the next one */
  progress: number
  /** unlocked and not yet used by buying a wish */
  waiting: number
  /** unlocked in all, since it was turned on */
  unlocked: number
  /** the day the latest one was unlocked, or '' */
  lastUnlock: string
}

/**
 * Every N books finished for the first time since `treatsFrom` unlock one wishlist book; a wish
 * bought since then uses one, but only when one is waiting: buying early never eats into the
 * next one (the Design's point 1 for Hanna). So the count never goes below 0.
 */
export function wishlistTreats(books: readonly Book[], x: Extras): WishlistTreats {
  const every = x.treatEvery ?? 0
  if (!every || x.treatsFrom === undefined) return { on: false, every: 0, progress: 0, waiting: 0, unlocked: 0, lastUnlock: '' }
  const from = dayOf(x.treatsFrom)
  const shelf = shelfOnly(books)
  const sleep = sleepReadIds(shelf)
  const firsts = shelf
    .filter((b) => !sleep.has(b.id))
    .map(firstReadDay)
    .filter((d) => d !== '' && d >= from)
    .sort()
  const unlocks = firsts.filter((_, i) => (i + 1) % every === 0)
  const buys = shelf
    .filter((b) => b.wasWished && b.addedAt >= x.treatsFrom!)
    .map((b) => dayOf(b.addedAt))
    .sort()
  // in time order; on the same day an unlock comes before a buy
  const events = [...unlocks.map((d) => ({ d, up: true })), ...buys.map((d) => ({ d, up: false }))].sort(
    (a, b) => a.d.localeCompare(b.d) || Number(b.up) - Number(a.up),
  )
  let waiting = 0
  for (const e of events) waiting = e.up ? waiting + 1 : Math.max(0, waiting - 1)
  return { on: true, every, progress: firsts.length % every, waiting, unlocked: unlocks.length, lastUnlock: unlocks.at(-1) ?? '' }
}

// ---- her own treats ---------------------------------------------------------------------

export interface TreatContext {
  /** her own challenges (the extras entry is skipped) */
  challenges: readonly OwnChallenge[]
  /** her reading goals, year → books */
  goals: Readonly<Record<number, number>>
  /** today, yyyy-mm-dd */
  today?: string
  /** her kept days (T-0143, D-0110): they count in a streak treat */
  kept?: ReadonlySet<string>
}

/** How many times something was earned, and the day it last was ('' for never). */
export interface Earning {
  n: number
  last: string
}

/** Whole days since 1970 for a yyyy-mm-dd day. */
const dayNumber = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 86_400_000

/** Times a series was finished since `from`: the k-th time is when every book has its k-th read. */
function seriesFinishes(books: readonly Book[], from: string, key?: string): Earning {
  const shelf = shelfOnly(books)
  const groups = seriesGroups(shelf)
  const sleep = sleepReadIds(shelf)
  const bySeries = new Map<string, Book[]>()
  for (const b of shelf) {
    const g = groups.get(b.id)
    if (!g?.key || (key !== undefined && g.key !== key)) continue
    bySeries.set(g.key, [...(bySeries.get(g.key) ?? []), b])
  }
  let n = 0
  let last = ''
  for (const list of bySeries.values()) {
    if (list.length < 2 || list.some((b) => sleep.has(b.id))) continue
    const reads = list.map(readDays)
    const passes = Math.min(...reads.map((r) => r.length))
    for (let k = 0; k < passes; k++) {
      const done = reads.map((r) => r[k]).sort().at(-1) ?? ''
      if (done !== '' && done >= from) {
        n++
        if (done > last) last = done
      }
    }
  }
  return { n, last }
}

/**
 * Reading days since `from`, as day numbers: the one function's days (D-0110 §4) of the books
 * that aren't a sleep read, and every kept day, also one that came from a sleep read (§6).
 */
function readingDays(books: readonly Book[], from: string, kept?: ReadonlySet<string>): Set<number> {
  const sleep = sleepReadIds(shelfOnly(books))
  const days = new Set<number>()
  for (const d of allReadingDays(
    shelfOnly(books).filter((b) => !sleep.has(b.id)),
    kept,
  ))
    if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d >= from) days.add(dayNumber(d))
  return days
}

/** Streaks of `length` days in a row since `from`: a run of 2×length counts twice; and the run going now. */
function streaks(
  books: readonly Book[],
  from: string,
  length: number,
  today: string,
  kept?: ReadonlySet<string>,
): { earned: number; now: number; last: string } {
  const days = readingDays(books, from, kept)
  let earned = 0
  let lastN: number | null = null
  let run = 0
  let prev: number | null = null
  for (const n of [...days].sort((a, b) => a - b)) {
    run = prev !== null && n === prev + 1 ? run + 1 : 1
    // every `length` days of one run is one streak, earned on the day it is reached
    if (run % length === 0) {
      earned++
      lastN = n
    }
    prev = n
  }
  // the run going now: up to today, or up to yesterday while today has none yet
  const t = dayNumber(today)
  let now = 0
  for (let n = days.has(t) ? t : t - 1; days.has(n); n--) now++
  return { earned, now, last: lastN === null ? '' : new Date(lastN * 86_400_000).toISOString().slice(0, 10) }
}

/** A goal's books: different books (no sleep reads) with a finish that year, and the day the goal-th came. */
function goalCount(books: readonly Book[], year: number, goal: number): { done: number; reached: string } {
  const shelf = shelfOnly(books)
  const sleep = sleepReadIds(shelf)
  const firstIn = shelf
    .filter((b) => !sleep.has(b.id))
    .map((b) => (b.finished ?? []).filter((d) => d.startsWith(`${year}-`)).sort()[0])
    .filter((d): d is string => !!d)
    .sort()
  return { done: firstIn.length, reached: goal >= 1 ? (firstIn[goal - 1] ?? '') : '' }
}

const ownChallenge = (ctx: TreatContext, id: unknown) => ctx.challenges.find((c) => !isExtras(c) && c.id === id)

/** How far a challenge is and whether it was finished since `from` (the last book that counts came after it). */
function challengeState(c: OwnChallenge, books: readonly Book[], from: string): { done: number; of: number; finished: boolean; last: string } {
  // her "Sleep reads count" switch (this device)
  const counts = booksForChallenge(c, [...books])
  const counted = challengeBooks(c, counts)
  const done = challengeDone(c, counted, counts)
  const of = c.kind === 'monthly' ? 12 : c.target
  const last = counted.flatMap((b) => b.finished ?? []).sort().at(-1) ?? ''
  return { done, of, finished: done >= of && last >= from, last }
}

/** Whether a treat can be earned again (a series, a streak, a book) or only once (a challenge, a goal). */
export const repeats = (t: Pick<Treat, 'on'>) => t.on === 'series' || t.on === 'streak' || t.on === 'book'

/** How many times a treat has been earned since it was made. Sleep reads never count. */
export const treatEarned = (t: Treat, books: readonly Book[], ctx: TreatContext): number => treatEarning(t, books, ctx).n

/** How many times a treat has been earned, and the day it last was ('' for never). */
export function treatEarning(t: Treat, books: readonly Book[], ctx: TreatContext): Earning {
  const none = { n: 0, last: '' }
  const start = treatStart(t)
  if (!Number.isFinite(start)) return none
  const from = dayOf(start)
  switch (t.on) {
    case 'series':
      return seriesFinishes(books, from, typeof t.value === 'string' ? t.value : undefined)
    case 'streak':
      if (typeof t.value !== 'number') return none
      const s = streaks(books, from, t.value, ctx.today ?? localDay(), ctx.kept)
      return { n: s.earned, last: s.last }
    case 'book': {
      const b = shelfOnly(books).find((x) => x.id === t.value)
      if (!b || sleepReadIds(shelfOnly(books)).has(b.id)) return none
      const days = readDays(b).filter((d) => d !== '' && d >= from)
      return { n: days.length, last: days.at(-1) ?? '' }
    }
    case 'challenge': {
      const c = ownChallenge(ctx, t.value)
      const s = c && challengeState(c, books, from)
      return s && s.finished ? { n: 1, last: s.last } : none
    }
    case 'goal': {
      const goal = typeof t.value === 'number' ? ctx.goals[t.value] : undefined
      if (!goal) return none
      const g = goalCount(books, t.value as number, goal)
      return g.done >= goal && g.reached >= from ? { n: 1, last: g.reached } : none
    }
  }
}

export interface TreatState {
  treat: Treat
  earned: number
  had: number
  /** earned and not had yet */
  waiting: number
  /** how far, for a streak, a challenge or a goal ("12 of 30") */
  progress?: { done: number; of: number }
  /** a challenge treat whose challenge was deleted */
  ended?: boolean
  /** a goal treat with no goal set for its year */
  noGoal?: boolean
}

/** Everything a treat's row shows. */
export function treatState(t: Treat, books: readonly Book[], ctx: TreatContext): TreatState {
  const earned = treatEarned(t, books, ctx)
  const had = t.had ?? 0
  const state: TreatState = { treat: t, earned, had, waiting: Math.max(0, earned - had) }
  const start = treatStart(t)
  const from = Number.isFinite(start) ? dayOf(start) : '9999-12-31'
  if (t.on === 'streak' && typeof t.value === 'number') {
    state.progress = { done: streaks(books, from, t.value, ctx.today ?? localDay(), ctx.kept).now % t.value, of: t.value }
  } else if (t.on === 'challenge') {
    const c = ownChallenge(ctx, t.value)
    if (!c) state.ended = true
    else {
      const s = challengeState(c, books, from)
      state.progress = { done: Math.min(s.done, s.of), of: s.of }
    }
  } else if (t.on === 'goal' && typeof t.value === 'number') {
    const goal = ctx.goals[t.value]
    if (!goal) state.noGoal = true
    else state.progress = { done: Math.min(goalCount(books, t.value, goal).done, goal), of: goal }
  }
  return state
}

/** The muted line under a treat: what earns it ("Finish a series", "Read 30 days in a row"). */
export function treatWhat(t: Treat, books: readonly Book[], challenges: readonly OwnChallenge[]): string {
  switch (t.on) {
    case 'series': {
      if (typeof t.value !== 'string') return 'Finish a series'
      const name = ruleOptions('series', [...books]).find((o) => o.value === t.value)?.label ?? t.value
      return `Finish ${name}`
    }
    case 'streak':
      return `Read ${t.value} days in a row`
    case 'book':
      return `Finish ${books.find((b) => b.id === t.value)?.title ?? 'a book'}`
    case 'challenge': {
      const c = challenges.find((x) => !isExtras(x) && x.id === t.value)
      // a removed challenge: its name as she made the treat (1 Dec 2026), else plainly that it is gone
      return c ? `Finish ${c.name}` : t.label ? `Finish ${t.label} (removed)` : 'A challenge you removed'
    }
    case 'goal':
      return `Reach your ${t.value} goal`
  }
}

/**
 * What waits in "Waiting for you" (T-0139): a wishlist book to buy, and each treat earned and
 * not had yet. The key changes when something new is earned (the next wishlist book, the same
 * treat again), so a line she put away with Nice comes back only then.
 */
export function earnedNow(books: readonly Book[], x: Extras, ctx: TreatContext): Array<{ key: string; treat?: Treat; day: string }> {
  const out: Array<{ key: string; treat?: Treat; day: string }> = []
  const wish = wishlistTreats(books, x)
  if (wish.waiting > 0) out.push({ key: `wish:${x.treatsFrom}:${wish.unlocked}`, day: wish.lastUnlock })
  for (const t of x.treats ?? []) {
    const e = treatEarning(t, books, { ...ctx, kept: ctx.kept ?? keptDaySet(x.keptDays) })
    if (e.n - (t.had ?? 0) > 0) out.push({ key: `${t.id}:${e.n}`, treat: t, day: e.last })
  }
  // oldest earned first (the Design); on the same day, in the block's order
  return out.sort((p, q) => p.day.localeCompare(q.day))
}
