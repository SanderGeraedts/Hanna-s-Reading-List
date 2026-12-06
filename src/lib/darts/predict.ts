import { addDaysIso } from './ical'
import { isCountry } from './countries'
import { TOP32, plainName, top32Country, top32Seed } from './top32'
import type { TopList } from './top32'
import { cleanName } from './store'
import { TOURNAMENTS, tournamentOf } from './tournaments'
import type { Window } from './tournaments'
import type { CabinetTrophy } from './part2'

/**
 * Darts predictions (T-0170, D-0136): a bracket around a big real tournament. Hanna types the real
 * draw, picks winners round by round for herself and up to three other people, and enters the real
 * results. Pure; saved on this device always and under `predict` in the `games` field once the
 * server at Sander's home keeps it (`predictStore.ts`, `src/server/games.ts`). Never in the extras
 * entry.
 *
 * A match is a number: round 1's matches first (slot 1 meets slot 2, 3 meets 4 …), then round 2's,
 * up to the final. A player is a slot of the draw (0 … size-1); results and picks hold the winner's
 * slot, or -1.
 */

export const SIZES = [8, 16, 32, 64, 128] as const
/** the usual full draw per tournament (Hanna, 6 Dec 2026); the Grand Slam's bracket starts at the last 16 */
export const DEFAULT_SIZE: Readonly<Record<string, number>> = { w: 128, f: 64, u: 128, m: 32, g: 32, e: 32, a: 32, s: 16, c: 32 }
/** the World Cup is played by countries */
export const TEAMS = 'c'
export const MAX_PEOPLE = 3
export const NAME_MAX = 30
export const BEFORE_DAYS = 7
export const AFTER_DAYS = 3
/** a bracket started by hand: its tab shows at most this long after its first day */
export const HAND_MAX_DAYS = 45
/** kept brackets keep their last-16 tree this long (by the tournament's start); after it only the score line */
export const FULL_YEARS = 2
export const PREDICT_BUDGET = 24 * 1024
export const MAX_OPEN = 4
export const MAX_KEPT = 60
export const NONE = -1

export interface Bracket {
  code: string
  /** the tournament's first day, yyyy-mm-dd */
  start: string
  /** the calendar window's last day; left out for a bracket started by hand */
  end?: string
  /** started by hand in Darts settings */
  hand?: 1
  size: number
  /** the draw in draw order, '' while not typed */
  names: string[]
  /** the other people (up to three); she is person 0 and has no name here */
  people: string[]
  /** per match: the real winner's slot, or -1 */
  res: number[]
  /** picks[person][match]: the picked slot, or -1; person 0 is her */
  picks: number[][]
  /** the setup is done: the page shows the bracket */
  go?: 1
  /** the day the final's real result was entered */
  done?: string
  /** match days: 4 digits (mmdd) per match, '0000' for none (Hanna, 6 Dec 2026); see `matchDay` */
  days?: string
  /** seeds she typed in: draw slot → seed number (Hanna, 6 Dec 2026); the Order of Merit isn't fetched */
  seeds?: Record<string, number>
  /** the matches whose results were entered last, newest last, at most 5 (Latest results, Hanna, 6 Dec 2026) */
  last?: number[]
}

export const LAST_RESULTS = 5

/** The latest results, newest first: the ones entered last, else (an older bracket) the furthest-on matches played. */
export function latestResults(b: Pick<Bracket, 'res' | 'last'>): number[] {
  const kept = (b.last ?? []).filter((k) => b.res[k] >= 0)
  if (kept.length) return [...kept].reverse()
  const played: number[] = []
  for (let m = b.res.length - 1; m >= 0 && played.length < LAST_RESULTS; m--) if (b.res[m] >= 0) played.push(m)
  return played
}

export interface ScoreLine {
  /** the person's name */
  n: string
  /** points */
  pt: number
  /** right picks */
  ok: number
  /** matches with a real result */
  of: number
}

/** A bracket after its window: the last-16 part (dropped after two years) and the score line. */
export interface KeptBracket {
  code: string
  start: string
  /** 16, or 8 for an 8-player draw */
  size: number
  names?: string[]
  res?: number[]
  picks?: number[][]
  /** [0] is her */
  score: ScoreLine[]
  /** she won or shared the win */
  won?: 1
}

export interface Predict {
  /** when it last changed (ms): the newer of device and server wins */
  at: number
  /** the tournaments she ticked (codes), knock-outs only */
  tick: string[]
  open: Bracket[]
  kept: KeptBracket[]
  /** a player's country per name, picked once and remembered, newest last (Hanna, 6 Dec 2026) */
  flags?: Record<string, string>
  /** a newer PDC top 32 than the built-in one, set through the bracket MCP server (D-0137) */
  top?: TopList
}

export const TOP_SIZE = 32

/** The top 32 in use: the saved one when it is as new as the built-in one or newer, else the built-in one. */
export const activeTop = (p?: Pick<Predict, 'top'> | null): TopList => (p?.top && p.top.updated >= TOP32.updated ? p.top : TOP32)
export const topSource = (p?: Pick<Predict, 'top'> | null): 'saved' | 'built-in' => (activeTop(p) === TOP32 ? 'built-in' : 'saved')

export const MAX_FLAGS = 200

/** "D. Van den Bergh" for "Dimitri Van den Bergh" (Hanna, 6 Dec 2026): on the match cards and in the trees; one word stays as it is. */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length < 2) return name.trim()
  const first = Array.from(parts[0])[0] ?? ''
  return `${first.toUpperCase()}. ${parts.slice(1).join(' ')}`
}

/** A name's remembered country, or null. */
export const flagOf = (p: Pick<Predict, 'flags' | 'top'>, name: string | undefined) =>
  (name && Object.hasOwn(p.flags ?? {}, name.trim()) ? p.flags![name.trim()] : null) || (name ? top32Country(name, activeTop(p)) : null)

/** A player's country set, changed (a player can switch countries) or taken away; the newest go last. */
export function setFlag(p: Predict, name: string, code: string | null): Predict {
  const n = cleanName(name)
  if (!n || (code !== null && !isCountry(code))) return p
  const flags = { ...(p.flags ?? {}) }
  delete flags[n]
  if (code) flags[n] = code
  const keys = Object.keys(flags)
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_FLAGS))) delete flags[k]
  const next: Predict = { ...p, flags }
  if (!Object.keys(flags).length) delete next.flags
  return next
}

export const EMPTY_PREDICT: Predict = { at: 0, tick: [], open: [], kept: [] }

/** The knock-out tournaments a bracket can be for: never the Premier League. */
export const KNOCKOUTS = TOURNAMENTS.filter((t) => t.format === 'ko')
export const isKnockout = (code: unknown): code is string => typeof code === 'string' && tournamentOf(code)?.format === 'ko'

export const bracketId = (code: string, start: string) => `${code}:${start}`
export const idOf = (b: { code: string; start: string }) => bracketId(b.code, b.start)

// ---------------------------------------------------------------- match and round maths

export const roundCount = (size: number) => Math.round(Math.log2(size))
/** the first match of round r */
export const roundStart = (size: number, r: number) => size - size / 2 ** r
export const matchesIn = (size: number, r: number) => size / 2 ** (r + 1)
export const matchCount = (size: number) => size - 1
export const matchAt = (size: number, r: number, i: number) => roundStart(size, r) + i

export function roundOf(size: number, m: number): { r: number; i: number } {
  let r = 0
  while (r < roundCount(size) - 1 && m >= roundStart(size, r + 1)) r++
  return { r, i: m - roundStart(size, r) }
}

/** the match its winner plays next, or -1 after the final */
export function nextMatch(size: number, m: number): number {
  const { r, i } = roundOf(size, m)
  return r >= roundCount(size) - 1 ? -1 : matchAt(size, r + 1, i >> 1)
}

/** points for a right pick in round r: 1, 2, 4, 8 … (the final the most) */
export const pointsFor = (r: number) => 2 ** r

/** The rounds' names: R1, R2 … then Last 16, Quarter-finals, Semi-finals, Final. */
export function roundLabels(size: number): string[] {
  return Array.from({ length: roundCount(size) }, (_, r) => {
    const left = size / 2 ** r
    return left === 2 ? 'Final' : left === 4 ? 'Semi-finals' : left === 8 ? 'Quarter-finals' : left === 16 ? 'Last 16' : left === 32 ? 'Last 32' : left === 64 ? 'Last 64' : `R${r + 1}`
  })
}

/** The match's two players (slots), -1 while one isn't known yet. */
export function playersOf(b: Pick<Bracket, 'size' | 'names' | 'res'>, m: number): [number, number] {
  const { r, i } = roundOf(b.size, m)
  if (r === 0) return [b.names[2 * i] ? 2 * i : NONE, b.names[2 * i + 1] ? 2 * i + 1 : NONE]
  return [b.res[matchAt(b.size, r - 1, 2 * i)] ?? NONE, b.res[matchAt(b.size, r - 1, 2 * i + 1)] ?? NONE]
}

/** Both players are known, so the match can be picked. */
export const known = (b: Pick<Bracket, 'size' | 'names' | 'res'>, m: number) => playersOf(b, m).every((p) => p >= 0)

// ---------------------------------------------------------------- making and changing

export function newBracket(code: string, start: string, opts: { end?: string; hand?: boolean; size?: number } = {}): Bracket {
  const size = (SIZES as readonly number[]).includes(opts.size ?? 0) ? opts.size! : (DEFAULT_SIZE[code] ?? 32)
  const b: Bracket = { code, start, size, names: Array(size).fill(''), people: [], res: Array(size - 1).fill(NONE), picks: [Array(size - 1).fill(NONE)] }
  if (opts.end) b.end = opts.end
  if (opts.hand) b.hand = 1
  return b
}

/** Another draw size: the names kept as far as they fit; results and picks start again. */
export function resize(b: Bracket, size: number): Bracket {
  if (!(SIZES as readonly number[]).includes(size) || size === b.size) return b
  const names = Array.from({ length: size }, (_, i) => b.names[i] ?? '')
  const next: Bracket = { ...b, size, names, res: Array(size - 1).fill(NONE), picks: b.picks.map(() => Array(size - 1).fill(NONE)) }
  delete next.done
  delete next.last
  delete next.days
  return next
}

/** A slot's seed, or null. */
/**
 * A slot's seed (Hanna, 6 Dec 2026): the one she typed, or 0 when she cleared it; otherwise a
 * top-32 player's place in the Order of Merit by itself (`top32.ts`), unless she typed that number
 * for someone else or the draw is smaller.
 */
export function seedOf(b: Pick<Bracket, 'seeds' | 'names' | 'size'>, slot: number, top: TopList = TOP32): number | null {
  if (slot < 0) return null
  const typed = b.seeds?.[String(slot)]
  if (typed !== undefined) return typed || null
  const auto = top32Seed(b.names?.[slot] ?? '', top)
  if (!auto || auto > b.size || Object.values(b.seeds ?? {}).includes(auto)) return null
  return auto
}

/** A seed set or taken away (empty or 0); a seed number is used once, so it moves from any other slot. */
export function setSeed(b: Bracket, slot: number, seed: number | null, top: TopList = TOP32): Bracket {
  if (slot < 0 || slot >= b.size) return b
  if (seed !== null && !(Number.isInteger(seed) && seed >= 1 && seed <= b.size)) return b
  const seeds: Record<string, number> = {}
  for (const [k, v] of Object.entries(b.seeds ?? {})) if (k !== String(slot) && (v !== seed || v === 0)) seeds[k] = v
  if (seed) seeds[String(slot)] = seed
  // clearing a top-32 player's seed is kept as 0, so the automatic seed doesn't come back
  else if (top32Seed(b.names[slot] ?? '', top)) seeds[String(slot)] = 0
  const next: Bracket = { ...b, seeds }
  if (!Object.keys(seeds).length) delete next.seeds
  return next
}

/**
 * A match's day (Hanna, 6 Dec 2026): set on 🏁 Results; picks for it can change until midnight
 * before it. Kept as 4 digits (mmdd) per match, '0000' for none; the year from the bracket's start
 * (a month well before the start's is the next year: the Worlds cross New Year).
 */
export function matchDay(b: Pick<Bracket, 'start' | 'days'>, m: number): string | null {
  const s = b.days?.slice(4 * m, 4 * m + 4)
  if (!s || s.length < 4 || s === '0000') return null
  const mm = Number(s.slice(0, 2))
  const y = Number(b.start.slice(0, 4)) + (mm < Number(b.start.slice(5, 7)) - 1 ? 1 : 0)
  const day = `${y}-${s.slice(0, 2)}-${s.slice(2)}`
  return isDay(day) ? day : null
}

export function setMatchDay(b: Bracket, m: number, day: string | null): Bracket {
  if (m < 0 || m >= matchCount(b.size)) return b
  if (day !== null && !isDay(day)) return b
  const all = (b.days && b.days.length === 4 * (b.size - 1) ? b.days : '0000'.repeat(b.size - 1)).split('')
  const code = day ? day.slice(5, 7) + day.slice(8, 10) : '0000'
  all.splice(4 * m, 4, ...code.split(''))
  const days = all.join('')
  const next: Bracket = { ...b, days }
  if (/^0+$/.test(days)) delete next.days
  return next
}

/**
 * Winners to fill in (Hanna, 6 Dec 2026): matches whose day has passed, both players known, no result
 * yet. `yesterday` tells whether they were all played yesterday (the morning-after reminder).
 */
export function winnersToEnter(b: Bracket, today: string): { n: number; yesterday: boolean } {
  let n = 0
  let older = false
  for (let m = 0; m < matchCount(b.size); m++) {
    const d = matchDay(b, m)
    if (!d || d >= today || b.res[m] >= 0 || !known(b, m)) continue
    n++
    if (dayGap(d, today) > 1) older = true
  }
  return { n, yesterday: n > 0 && !older }
}
const dayGap = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)

/**
 * Tomorrow's games still to pick (Hanna, 6 Dec 2026): matches on tomorrow's day, both players known,
 * where she or one of the others has no pick yet; picks close at midnight.
 */
export function picksForTomorrow(b: Bracket, today: string): number {
  const tomorrow = new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
  let n = 0
  for (let m = 0; m < matchCount(b.size); m++) {
    if (matchDay(b, m) !== tomorrow || b.res[m] >= 0 || !known(b, m)) continue
    const players = playersOf(b, m)
    if (Array.from({ length: b.people.length + 1 }, (_, p) => b.picks[p]?.[m] ?? NONE).some((x) => !players.includes(x))) n++
  }
  return n
}

/** Today's games (Hanna, 6 Dec 2026): the matches whose day is today, in match order. */
export function todaysGames(b: Pick<Bracket, 'size' | 'start' | 'days'>, today: string): number[] {
  const out: number[] = []
  for (let m = 0; m < matchCount(b.size); m++) if (matchDay(b, m) === today) out.push(m)
  return out
}

/** Picks for a match are closed from the start of its day (and once its result is in). */
export function pickClosed(b: Pick<Bracket, 'start' | 'days' | 'res'>, m: number, today: string): boolean {
  if (b.res[m] >= 0) return true
  const d = matchDay(b, m)
  return !!d && today >= d
}

export function setName(b: Bracket, slot: number, name: string): Bracket {
  if (slot < 0 || slot >= b.size) return b
  const names = [...b.names]
  names[slot] = cleanName(name) ?? ''
  return { ...b, names }
}

/** The other people: up to three names; their picks follow them by place. */
export function setPeople(b: Bracket, people: readonly string[]): Bracket {
  const list = people.map((p) => cleanName(p) ?? '').filter(Boolean).slice(0, MAX_PEOPLE)
  const blank = () => Array(b.size - 1).fill(NONE)
  return { ...b, people: list, picks: [b.picks[0] ?? blank(), ...list.map((_, i) => b.picks[i + 1] ?? blank())] }
}

/** A pick: only between the match's two known players, and never once its real result is in. */
export function setPick(b: Bracket, person: number, m: number, slot: number, today?: string): Bracket {
  if (person < 0 || person > b.people.length || m < 0 || m >= matchCount(b.size)) return b
  if (b.res[m] >= 0 || !known(b, m) || !playersOf(b, m).includes(slot)) return b
  // from midnight on the match's day its picks are closed (Hanna, 6 Dec 2026)
  if (today && pickClosed(b, m, today)) return b
  const picks = b.picks.map((p) => [...p])
  while (picks.length <= person) picks.push(Array(b.size - 1).fill(NONE))
  picks[person][m] = slot
  return { ...b, picks }
}

/** The real winner of a match: locks its picks. The final's result ends a bracket started by hand 3 days later. */
export function setResult(b: Bracket, m: number, slot: number, today: string): Bracket {
  if (m < 0 || m >= matchCount(b.size) || b.res[m] >= 0 || !known(b, m) || !playersOf(b, m).includes(slot)) return b
  const res = [...b.res]
  res[m] = slot
  const next: Bracket = { ...b, res, last: [...(b.last ?? []).filter((k) => k !== m), m].slice(-LAST_RESULTS) }
  if (nextMatch(b.size, m) < 0) next.done = today
  return next
}

/** A wrong tap undone: the result goes, its picks unlock, and later results that depended on it go too. */
export function undoResult(b: Bracket, m: number): Bracket {
  if (m < 0 || m >= matchCount(b.size) || b.res[m] < 0) return b
  const res = [...b.res]
  for (let k = m; k >= 0 && res[k] >= 0; k = nextMatch(b.size, k)) res[k] = NONE
  const next: Bracket = { ...b, res }
  const last = (b.last ?? []).filter((k) => res[k] >= 0)
  if (last.length) next.last = last
  else delete next.last
  if (res[matchCount(b.size) - 1] < 0) delete next.done
  return next
}

// ---------------------------------------------------------------- scores

/** Everyone's points and right picks, her first. */
export function scores(b: Pick<Bracket, 'size' | 'res' | 'picks' | 'people'>, nick: string): ScoreLine[] {
  return [nick, ...b.people].map((n, p) => {
    let pt = 0
    let ok = 0
    let of = 0
    for (let m = 0; m < matchCount(b.size); m++) {
      if (b.res[m] < 0) continue
      of++
      if (b.picks[p]?.[m] === b.res[m]) {
        ok++
        pt += pointsFor(roundOf(b.size, m).r)
      }
    }
    return { n, pt, ok, of }
  })
}

/** Who leads (or won): the most points; equal points, the most right picks; still equal, a shared lead. */
export function leaders(lines: readonly ScoreLine[]): number[] {
  let best: ScoreLine | null = null
  // right picks only (Hanna, 6 Dec 2026): the most right picks wins; equal, a shared lead
  for (const l of lines) if (!best || l.ok > best.ok) best = l
  return best ? lines.flatMap((l, i) => (l.ok === best!.ok ? [i] : [])) : []
}

/** Matches she (or `person`) can still pick: both players known, no result yet, no pick between them. */
export function toFill(b: Bracket, person = 0, today?: string): number {
  let n = 0
  for (let m = 0; m < matchCount(b.size); m++) {
    if (b.res[m] >= 0 || !known(b, m) || (today && pickClosed(b, m, today))) continue
    if (!playersOf(b, m).includes(b.picks[person]?.[m] ?? NONE)) n++
  }
  return n
}

/** The final has a real result. */
export const finished = (b: Pick<Bracket, 'size' | 'res'>) => b.res[matchCount(b.size) - 1] >= 0

// ---------------------------------------------------------------- when the tab shows

export interface BracketWindow {
  id: string
  code: string
  start: string
  /** the calendar window's last day (calendar windows only) */
  end?: string
  /** the first and last day the tab shows */
  from: string
  until: string
  hand: boolean
}

const minDay = (a: string, b: string) => (a < b ? a : b)

/** A bracket started by hand: until 3 days after the final's result, at most 45 days after its first day. */
const handUntil = (b: Bracket) => {
  const most = addDaysIso(b.start, HAND_MAX_DAYS)
  return b.done ? minDay(most, addDaysIso(b.done, AFTER_DAYS)) : most
}

/**
 * Every bracket window: a ticked knock-out's calendar window from 7 days before its start to 3
 * days after its end, and every bracket started by hand. Never the Premier League.
 */
export function bracketWindows(p: Predict, windows: readonly Window[]): BracketWindow[] {
  const out: BracketWindow[] = []
  const seen = new Set<string>()
  for (const w of windows) {
    if (!isKnockout(w.code) || !p.tick.includes(w.code)) continue
    const id = bracketId(w.code, w.start)
    if (seen.has(id)) continue
    seen.add(id)
    out.push({ id, code: w.code, start: w.start, end: w.end, from: addDaysIso(w.start, -BEFORE_DAYS), until: addDaysIso(w.end, AFTER_DAYS), hand: false })
  }
  for (const b of p.open) {
    const id = idOf(b)
    if (seen.has(id)) continue
    if (b.hand) out.push({ id, code: b.code, start: b.start, from: addDaysIso(b.start, -BEFORE_DAYS), until: handUntil(b), hand: true })
    // a calendar bracket whose window left the calendar: by the window it was made for
    else if (p.tick.includes(b.code) && b.end) out.push({ id, code: b.code, start: b.start, end: b.end, from: addDaysIso(b.start, -BEFORE_DAYS), until: addDaysIso(b.end, AFTER_DAYS), hand: false })
    seen.add(id)
  }
  return out
}

/** The bracket window on today (one tab at most): one started by hand first, else the earliest. */
export function bracketOn(p: Predict, windows: readonly Window[], today: string): BracketWindow | null {
  const on = bracketWindows(p, windows)
    .filter((w) => w.from <= today && today <= w.until)
    .sort((a, b) => Number(b.hand) - Number(a.hand) || a.start.localeCompare(b.start))
  return on[0] ?? null
}

export const bracketOf = (p: Predict, w: Pick<BracketWindow, 'id'>) => p.open.find((b) => idOf(b) === w.id)

/** The tab's name: "Worlds bracket". */
export const bracketLabel = (code: string) => `${tournamentOf(code)?.short ?? 'Darts'} bracket`

/** A bracket put in (or replaced in) the open list. */
export function withBracket(p: Predict, b: Bracket): Predict {
  const open = p.open.filter((x) => idOf(x) !== idOf(b))
  return { ...p, open: [...open, b].slice(-MAX_OPEN) }
}

// ---------------------------------------------------------------- afterwards

/** The last-16 part (the whole draw when it is smaller) and the score line; the rest is cleared. */
export function archive(b: Bracket, nick: string): KeptBracket {
  const size = Math.min(16, b.size)
  const r0 = roundCount(b.size) - roundCount(size)
  // the slots that reached the kept part, in bracket order
  const slots = Array.from({ length: size }, (_, i) => (r0 === 0 ? (b.names[i] ? i : NONE) : (b.res[matchAt(b.size, r0 - 1, i)] ?? NONE)))
  const place = new Map(slots.flatMap((s, i) => (s >= 0 ? [[s, i] as const] : [])))
  const map = (s: number | undefined) => (s !== undefined && s >= 0 ? (place.get(s) ?? NONE) : NONE)
  const original = (m: number) => {
    const { r, i } = roundOf(size, m)
    return matchAt(b.size, r0 + r, i)
  }
  const res = Array.from({ length: size - 1 }, (_, m) => map(b.res[original(m)]))
  const picks = [0, ...b.people.map((_, i) => i + 1)].map((p) => Array.from({ length: size - 1 }, (_, m) => map(b.picks[p]?.[original(m)])))
  const score = scores(b, nick)
  const kept: KeptBracket = { code: b.code, start: b.start, size, names: slots.map((s) => (s >= 0 ? b.names[s] : '')), res, picks, score }
  if (wins(b, score)) kept.won = 1
  return kept
}

/** She won or shared the win: the final is in, someone else played, and she leads. */
const wins = (b: Pick<Bracket, 'size' | 'res' | 'people'>, score: readonly ScoreLine[]) => b.people.length > 0 && finished(b) && leaders(score).includes(0)

/** Two years after its start a kept bracket keeps only its score line. */
export function trimKept(k: KeptBracket, today: string): KeptBracket {
  if (!k.names || k.start >= `${Number(today.slice(0, 4)) - FULL_YEARS}${today.slice(4)}`) return k
  const { names: _n, res: _r, picks: _p, ...rest } = k
  return rest
}

/**
 * Brackets whose window has passed (the tab gone) are archived; one where nothing was typed is
 * dropped. Kept brackets older than two years keep only their score line. The same object back
 * when nothing changed.
 */
export function tidyPredict(p: Predict, windows: readonly Window[], today: string, nick: string): Predict {
  const all = bracketWindows(p, windows)
  const open: Bracket[] = []
  const kept = [...p.kept]
  let changed = false
  for (const b of p.open) {
    const w = all.find((x) => x.id === idOf(b))
    const until = w ? w.until : b.hand ? handUntil(b) : addDaysIso(b.end ?? b.start, AFTER_DAYS)
    if (today <= until) {
      // a calendar window that grew: the bracket remembers its new end
      if (w?.end && !b.hand && w.end !== b.end) {
        open.push({ ...b, end: w.end })
        changed = true
      } else open.push(b)
      continue
    }
    changed = true
    if (b.names.some(Boolean)) kept.push(archive(b, nick))
  }
  const trimmed = kept.map((k) => trimKept(k, today))
  if (trimmed.some((k, i) => k !== kept[i])) changed = true
  if (!changed) return p
  trimmed.sort((a, b) => a.start.localeCompare(b.start))
  return { ...p, open, kept: trimmed.slice(-MAX_KEPT) }
}

/** A cabinet cup for every bracket she won or shared, newest first: `bk-<code>-<start>`. */
export function bracketTrophies(p: Predict, nick: string): CabinetTrophy[] {
  const won = [
    ...p.kept.filter((k) => k.won).map((k) => ({ code: k.code, start: k.start, end: k.start })),
    ...p.open.filter((b) => wins(b, scores(b, nick))).map((b) => ({ code: b.code, start: b.start, end: b.done ?? b.start })),
  ]
  return won
    .sort((a, b) => b.start.localeCompare(a.start))
    .map((w) => ({ shelf: 'tournament' as const, id: `bk-${w.code}-${w.start}`, match: 0, her: 1, worm: 0, start: w.start, end: w.end }))
}

/** Names typed before, for suggestions while typing: this draw and every kept bracket. */
export function knownNames(p: Predict): string[] {
  const all = [...p.open.flatMap((b) => b.names), ...p.kept.flatMap((k) => k.names ?? [])].filter(Boolean)
  return [...new Set(all)].sort((a, b) => a.localeCompare(b))
}

// ---------------------------------------------------------------- the cleaner

const byteSize = (x: unknown) => new TextEncoder().encode(JSON.stringify(x)).length
const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`))
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const slotList = (raw: unknown, length: number, size: number) =>
  Array.from({ length }, (_, i) => {
    const v = Array.isArray(raw) ? raw[i] : NONE
    return Number.isInteger(v) && v >= 0 && v < size ? (v as number) : NONE
  })
const nameList = (raw: unknown, length: number) => Array.from({ length }, (_, i) => (Array.isArray(raw) ? (cleanName(raw[i]) ?? '') : ''))
const peopleList = (raw: unknown) => (Array.isArray(raw) ? raw.map((x) => cleanName(x)).filter((x): x is string => !!x).slice(0, MAX_PEOPLE) : [])

/** Results that fit the draw: each one a player of its match (in match order, so later ones follow earlier ones). */
function validResults(b: Pick<Bracket, 'size' | 'names'>, raw: number[]): number[] {
  const res = Array(b.size - 1).fill(NONE)
  for (let m = 0; m < b.size - 1; m++) if (raw[m] >= 0 && known({ ...b, res }, m) && playersOf({ ...b, res }, m).includes(raw[m])) res[m] = raw[m]
  return res
}

function cleanBracket(raw: unknown): Bracket | null {
  if (!isObj(raw) || !isKnockout(raw.code) || !isDay(raw.start)) return null
  const size = (SIZES as readonly number[]).includes(raw.size as number) ? (raw.size as number) : null
  if (!size) return null
  const names = nameList(raw.names, size)
  const people = peopleList(raw.people)
  const res = validResults({ size, names }, slotList(raw.res, size - 1, size))
  const picks = Array.from({ length: people.length + 1 }, (_, p) => slotList(Array.isArray(raw.picks) ? raw.picks[p] : null, size - 1, size))
  const b: Bracket = { code: raw.code, start: raw.start, size, names, people, res, picks }
  if (isDay(raw.end) && raw.end >= raw.start) b.end = raw.end
  if (raw.hand === 1) b.hand = 1
  if (raw.go === 1) b.go = 1
  if (isDay(raw.done) && finished(b)) b.done = raw.done
  if (typeof raw.days === 'string' && raw.days.length === 4 * (size - 1) && /^\d+$/.test(raw.days) && !/^0+$/.test(raw.days)) b.days = raw.days
  if (isObj(raw.seeds)) {
    const seeds: Record<string, number> = {}
    const used = new Set<number>()
    for (const [k, v] of Object.entries(raw.seeds)) {
      const slot = Number(k)
      if (!Number.isInteger(slot) || slot < 0 || slot >= size || !Number.isInteger(v) || (v as number) < 0 || (v as number) > size || ((v as number) > 0 && used.has(v as number))) continue
      used.add(v as number)
      seeds[String(slot)] = v as number
    }
    if (Object.keys(seeds).length) b.seeds = seeds
  }
  if (Array.isArray(raw.last)) {
    const last = [...new Set(raw.last.filter((k): k is number => Number.isInteger(k) && k >= 0 && k < size - 1 && res[k] >= 0))].slice(-LAST_RESULTS)
    if (last.length) b.last = last
  }
  return b
}

/** A top 32: a day and exactly 32 different names, each with a known country; else none. */
export function cleanTop(raw: unknown): TopList | null {
  if (!isObj(raw) || !isDay(raw.updated) || !Array.isArray(raw.players) || raw.players.length !== TOP_SIZE) return null
  const players: [string, string][] = []
  const seen = new Set<string>()
  for (const x of raw.players) {
    const name = Array.isArray(x) ? cleanName(x[0]) : undefined
    const code: unknown = Array.isArray(x) ? x[1] : undefined
    if (!name || !isCountry(code) || seen.has(plainName(name))) return null
    seen.add(plainName(name))
    players.push([name, code])
  }
  return { updated: raw.updated, players }
}

const cleanCount = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 100_000 ? (v as number) : 0)

function cleanKept(raw: unknown): KeptBracket | null {
  if (!isObj(raw) || !isKnockout(raw.code) || !isDay(raw.start) || !Array.isArray(raw.score)) return null
  const score = raw.score
    .filter(isObj)
    .slice(0, MAX_PEOPLE + 1)
    .map((s) => ({ n: cleanName(s.n) ?? '?', pt: cleanCount(s.pt), ok: cleanCount(s.ok), of: cleanCount(s.of) }))
  if (!score.length) return null
  const k: KeptBracket = { code: raw.code, start: raw.start, size: raw.size === 8 ? 8 : 16, score }
  if (Array.isArray(raw.names)) {
    k.names = nameList(raw.names, k.size)
    k.res = validResults({ size: k.size, names: k.names }, slotList(raw.res, k.size - 1, k.size))
    k.picks = score.map((_, p) => slotList(Array.isArray(raw.picks) ? raw.picks[p] : null, k.size - 1, k.size))
  }
  if (raw.won === 1) k.won = 1
  return k
}

/**
 * The saved value made safe: only known keys, each by its rule; at most 4 open and 60 kept
 * brackets; under 24 kB, the oldest kept brackets losing their tree first, then going.
 */
export function cleanPredict(raw: unknown): Predict {
  if (!isObj(raw)) return { ...EMPTY_PREDICT }
  const at = typeof raw.at === 'number' && Number.isFinite(raw.at) && raw.at > 0 ? Math.floor(raw.at) : 0
  const tick = Array.isArray(raw.tick) ? [...new Set(raw.tick.filter(isKnockout))] : []
  const open: Bracket[] = []
  for (const x of Array.isArray(raw.open) ? raw.open : []) {
    const b = cleanBracket(x)
    if (b && !open.some((o) => idOf(o) === idOf(b))) open.push(b)
  }
  const kept = (Array.isArray(raw.kept) ? raw.kept : [])
    .map(cleanKept)
    .filter((k): k is KeptBracket => !!k)
    .sort((a, b) => a.start.localeCompare(b.start))
  const out: Predict = { at, tick, open: open.slice(-MAX_OPEN), kept: kept.slice(-MAX_KEPT) }
  if (isObj(raw.flags)) {
    const flags: Record<string, string> = {}
    for (const [k, v] of Object.entries(raw.flags)) {
      const n = cleanName(k)
      if (n && isCountry(v)) flags[n] = v
    }
    const keys = Object.keys(flags).slice(-MAX_FLAGS)
    if (keys.length) out.flags = Object.fromEntries(keys.map((k) => [k, flags[k]]))
  }
  const top = cleanTop(raw.top)
  if (top) out.top = top
  while (byteSize(out) > PREDICT_BUDGET) {
    const i = out.kept.findIndex((k) => k.names)
    if (i >= 0) {
      const { names: _n, res: _r, picks: _p, ...rest } = out.kept[i]
      out.kept = out.kept.map((k, j) => (j === i ? rest : k))
    } else if (out.kept.length) out.kept = out.kept.slice(1)
    else if (out.open.length) out.open = out.open.slice(1)
    else break
  }
  return out
}

export const predictBytes = byteSize

// ---------------------------------------------------------------- device and server

/**
 * The device's copy and the server's: the newer by `at` wins (the server's when equal); a newer
 * device copy is sent up.
 */
export function mergePredict(device: Predict | null, server: Predict | null): { value: Predict; up: boolean } {
  if (!server) return { value: device ?? { ...EMPTY_PREDICT }, up: !!device && device.at > 0 }
  if (!device || device.at <= server.at) return { value: server, up: false }
  return { value: device, up: true }
}
