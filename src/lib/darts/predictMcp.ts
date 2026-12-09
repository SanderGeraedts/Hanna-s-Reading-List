import { countryName, isCountry } from './countries'
import {
  MAX_FLAGS,
  MAX_PEOPLE,
  NONE,
  PREDICT_BUDGET,
  TOP_SIZE,
  activeTop,
  cleanTop,
  topSource,
  cleanPredict,
  flagOf,
  idOf,
  known,
  matchAt,
  matchCount,
  matchDay,
  matchesIn,
  pickClosed,
  playersOf,
  predictBytes,
  roundCount,
  roundLabels,
  roundOf,
  seedOf,
  setFlag,
  setMatchDay,
  setName,
  setPeople,
  setPick,
  setResult,
  shortName,
} from './predict'
import type { Bracket, Predict } from './predict'
import { cleanName } from './store'
import { tournamentOf } from './tournaments'

/**
 * Claude plays along (T-0172, D-0137): what the bracket MCP server may read and change in Hanna's
 * running prediction brackets. Pure; `src/server/bracketMcp.ts` reads and writes the value.
 *
 * Claude is one of the bracket's people, named "Claude", and sets only its own picks. It may also
 * fill what is still empty: draw names in empty slots (with a country only for a name without
 * one), match days of matches whose picks are still open, and real results not entered yet. Every
 * change goes through the functions in `predict.ts`, then `cleanPredict`; `keepsHerData` then
 * checks that nothing she entered changed, and the change is refused when it did.
 */

export const PLAYER = 'Claude'
/** at most this many items per call: the biggest draw has 128 slots */
export const MAX_ITEMS = 128

export class McpInputError extends Error {}

export interface Refused {
  match?: number
  slot?: number
  reason: string
}

export interface Change {
  predict: Predict
  /** something changed: the value must be saved */
  changed: boolean
  done: Record<string, unknown>[]
  refused: Refused[]
}

// ---------------------------------------------------------------- finding things

const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`))

/** The bracket's place in the open list, by its id ("w:2026-12-11", from list_brackets) or its place. */
export function findBracket(p: Predict, ref: unknown): number {
  if (typeof ref === 'number' && Number.isInteger(ref) && ref >= 0 && ref < p.open.length) return ref
  if (typeof ref === 'string') {
    const i = p.open.findIndex((b) => idOf(b) === ref.trim())
    if (i >= 0) return i
    if (/^\d+$/.test(ref.trim())) return findBracket(p, Number(ref.trim()))
  }
  throw new McpInputError('No such bracket: use an id from list_brackets.')
}

/** Claude's person number in the bracket (1 … 3), or -1. */
export const playerIndex = (b: Pick<Bracket, 'people'>) => {
  const i = b.people.findIndex((n) => n.trim().toLowerCase() === PLAYER.toLowerCase())
  return i < 0 ? NONE : i + 1
}

/** A round given as a number (1 = the first) or its label ("Last 16", "Final", "R1"); 0-based. */
export function roundIndex(size: number, round: unknown): number {
  const labels = roundLabels(size)
  if (typeof round === 'number' && Number.isInteger(round) && round >= 1 && round <= labels.length) return round - 1
  if (typeof round === 'string') {
    const s = round.trim().toLowerCase()
    if (/^\d+$/.test(s)) return roundIndex(size, Number(s))
    const i = labels.findIndex((l) => l.toLowerCase() === s)
    if (i >= 0) return i
    const r = /^r(\d+)$/.exec(s)
    if (r) return roundIndex(size, Number(r[1]))
  }
  throw new McpInputError(`No such round: use 1 to ${labels.length} or one of ${labels.join(', ')}.`)
}

/** The first round with a match that can still be picked (both players known, picks open), or -1. */
export function currentRound(b: Bracket, today: string): number {
  for (let m = 0; m < matchCount(b.size); m++) if (known(b, m) && !pickClosed(b, m, today)) return roundOf(b.size, m).r
  return NONE
}

export const emptySlots = (b: Pick<Bracket, 'names'>) => b.names.flatMap((n, i) => (n ? [] : [i]))

function player(p: Predict, b: Bracket, slot: number) {
  if (slot < 0) return null
  const name = b.names[slot] || null
  const flag = name ? flagOf(p, name) : null
  return { slot, name, seed: seedOf(b, slot, activeTop(p)), country: flag ? countryName(flag) || null : null }
}

const nameOf = (b: Bracket, slot: number) => (slot >= 0 ? b.names[slot] || null : null)

// ---------------------------------------------------------------- reading

export function describeBrackets(p: Predict, today: string) {
  return p.open.map((b, i) => {
    const r = currentRound(b, today)
    return {
      id: idOf(b),
      index: i,
      tournament: tournamentOf(b.code)?.full ?? b.code,
      start: b.start,
      size: b.size,
      rounds: roundLabels(b.size),
      people: ['Hanna', ...b.people],
      claude_plays: playerIndex(b) > 0,
      room_for_claude: playerIndex(b) > 0 || b.people.length < MAX_PEOPLE,
      current_round: r < 0 ? null : { number: r + 1, label: roundLabels(b.size)[r] },
      empty_slots: emptySlots(b),
      finished: b.res[matchCount(b.size) - 1] >= 0,
    }
  })
}

export function describeRound(p: Predict, i: number, r: number, today: string) {
  const b = p.open[i]
  const me = playerIndex(b)
  const matches = Array.from({ length: matchesIn(b.size, r) }, (_, k) => {
    const m = matchAt(b.size, r, k)
    const [a, c] = playersOf(b, m)
    const pick = me > 0 ? (b.picks[me]?.[m] ?? NONE) : NONE
    return {
      match: m,
      // round 1: the draw slots, an empty one with name null, so it can be filled with set_draw
      players: r === 0 ? [player(p, b, 2 * k), player(p, b, 2 * k + 1)] : [player(p, b, a), player(p, b, c)],
      ...(r === 0 && { slots: [2 * k, 2 * k + 1] }),
      day: matchDay(b, m),
      picks_closed: pickClosed(b, m, today),
      winner: nameOf(b, b.res[m]),
      claude_pick: [a, c].includes(pick) ? nameOf(b, pick) : null,
    }
  })
  return { bracket: idOf(b), round: { number: r + 1, label: roundLabels(b.size)[r] }, rounds: roundCount(b.size), today, matches }
}

// ---------------------------------------------------------------- the guarantee

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * What she entered is still there: the ticks, the kept brackets, every remembered country, and per
 * open bracket its tournament, size, names typed, seeds, results, the days of closed matches, the
 * people (Claude may only be added at the end) and every pick row but Claude's. The reason, or null.
 */
export function keepsHerData(before: Predict, after: Predict, today: string): string | null {
  if (!same(before.tick, after.tick)) return 'the ticked tournaments'
  if (!same(before.kept, after.kept)) return 'the kept brackets'
  for (const [k, v] of Object.entries(before.flags ?? {})) if (after.flags?.[k] !== v) return 'a remembered country'
  if (before.open.length !== after.open.length) return 'the open brackets'
  for (let i = 0; i < before.open.length; i++) {
    const a = before.open[i]
    const b = after.open[i]
    if (idOf(a) !== idOf(b) || a.size !== b.size || a.end !== b.end || a.hand !== b.hand || a.go !== b.go) return 'a bracket'
    if (a.done && a.done !== b.done) return 'a finished bracket'
    if (a.names.some((n, s) => n && n !== b.names[s])) return 'a name in the draw'
    if (!same(a.seeds ?? {}, b.seeds ?? {})) return 'the seeds'
    if (a.res.some((w, m) => w >= 0 && b.res[m] !== w)) return 'a result'
    for (let m = 0; m < matchCount(a.size); m++) if (pickClosed(a, m, today) && matchDay(a, m) !== matchDay(b, m)) return 'a closed match day'
    if (!same(a.people, b.people.slice(0, a.people.length))) return 'the people'
    const added = b.people.slice(a.people.length)
    if (added.length > 1 || (added.length === 1 && added[0] !== PLAYER)) return 'the people'
    const me = playerIndex(b)
    for (let p = 0; p <= a.people.length; p++) if (p !== me && !same(a.picks[p], b.picks[p])) return 'someone else’s picks'
  }
  return null
}

/** The changed value cleaned, stamped newer than before, and checked; throws when it would lose anything of hers. */
export function commit(before: Predict, next: Predict, today: string, now: number): Predict {
  const clean = cleanPredict({ ...next, at: Math.max(now, before.at + 1) })
  if (predictBytes(clean) > PREDICT_BUDGET) throw new McpInputError('That would not fit in the saved brackets.')
  const lost = keepsHerData(before, clean, today)
  if (lost) throw new McpInputError(`Refused: it would change ${lost}.`)
  return clean
}

// ---------------------------------------------------------------- changing

function items(raw: unknown, what: string): Record<string, unknown>[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new McpInputError(`Give ${what} as a non-empty list.`)
  if (raw.length > MAX_ITEMS) throw new McpInputError(`At most ${MAX_ITEMS} ${what} per call.`)
  return raw.map((x) => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {}))
}

const matchNumber = (b: Bracket, raw: unknown): number | null => (Number.isInteger(raw) && (raw as number) >= 0 && (raw as number) < matchCount(b.size) ? (raw as number) : null)

/** One of the match's two players, by slot or by (short) name, ignoring case. */
function resolvePlayer(b: Bracket, m: number, raw: unknown): number | string {
  const players = playersOf(b, m)
  if (typeof raw === 'number') return players.includes(raw) ? raw : 'that slot does not play this match'
  if (typeof raw !== 'string' || !raw.trim()) return 'give the player as a name or a slot'
  const want = raw.trim().toLowerCase()
  const hit = players.filter((s) => s >= 0 && (b.names[s].toLowerCase() === want || shortName(b.names[s]).toLowerCase() === want))
  return hit.length === 1 ? hit[0] : `"${raw.trim()}" does not play this match`
}

function withOpen(p: Predict, i: number, b: Bracket): Predict {
  return { ...p, open: p.open.map((x, j) => (j === i ? b : x)) }
}

function done(before: Predict, next: Predict, list: Change['done'], refused: Refused[], today: string, now: number): Change {
  if (!list.length) return { predict: before, changed: false, done: list, refused }
  return { predict: commit(before, next, today, now), changed: true, done: list, refused }
}

/** Claude's own picks; Claude joins the bracket when there is room and something is picked. */
export function setPlayerPicks(p: Predict, ref: unknown, raw: unknown, today: string, now = Date.now()): Change {
  const i = findBracket(p, ref)
  const list = items(raw, 'picks')
  let b = p.open[i]
  let me = playerIndex(b)
  if (me < 0) {
    if (b.people.length >= MAX_PEOPLE) throw new McpInputError(`This bracket already has ${MAX_PEOPLE} other people, so there is no room for Claude.`)
    b = setPeople(b, [...b.people, PLAYER])
    me = b.people.length
  }
  const set: Change['done'] = []
  const refused: Refused[] = []
  for (const x of list) {
    const m = matchNumber(b, x.match)
    if (m === null) {
      refused.push({ reason: 'no such match' })
      continue
    }
    const why = b.res[m] >= 0 ? 'its real result is in' : !known(b, m) ? 'both players are not known yet' : pickClosed(b, m, today) ? 'picks closed: its day has started' : null
    if (why) {
      refused.push({ match: m, reason: why })
      continue
    }
    const slot = resolvePlayer(b, m, x.player)
    if (typeof slot === 'string') {
      refused.push({ match: m, reason: slot })
      continue
    }
    b = setPick(b, me, m, slot, today)
    set.push({ match: m, player: b.names[slot] })
  }
  return done(p, withOpen(p, i, b), set, refused, today, now)
}

/** Names in empty draw slots only; a country only for a name that has none yet. */
export function fillDraw(p: Predict, ref: unknown, raw: unknown, today: string, now = Date.now()): Change {
  const i = findBracket(p, ref)
  const list = items(raw, 'names')
  let b = p.open[i]
  let next = p
  const set: Change['done'] = []
  const refused: Refused[] = []
  for (const x of list) {
    const slot = Number.isInteger(x.slot) && (x.slot as number) >= 0 && (x.slot as number) < b.size ? (x.slot as number) : null
    if (slot === null) {
      refused.push({ reason: `no such slot: use 0 to ${b.size - 1}` })
      continue
    }
    const name = cleanName(x.name)
    const why = b.names[slot] ? 'that slot already has a name' : !name ? 'not a name' : b.names.includes(name) ? 'that name is already in the draw' : null
    if (why || !name) {
      refused.push({ slot, reason: why ?? 'not a name' })
      continue
    }
    b = setName(b, slot, name)
    const line: Record<string, unknown> = { slot, name }
    if (x.country !== undefined && x.country !== null && x.country !== '') {
      const code = typeof x.country === 'string' ? x.country.trim().toLowerCase() : ''
      if (!isCountry(code)) line.country = 'not set: unknown country code'
      else if (flagOf(next, name)) line.country = 'kept: this name already has a country'
      else if (Object.keys(next.flags ?? {}).length >= MAX_FLAGS) line.country = 'not set: the country list is full'
      else {
        next = setFlag(next, name, code)
        line.country = countryName(code)
      }
    }
    set.push(line)
  }
  return done(p, withOpen(next, i, b), set, refused, today, now)
}

/** Match days, only for matches whose picks are still open (no result, day not started). */
export function fillMatchDays(p: Predict, ref: unknown, raw: unknown, today: string, now = Date.now()): Change {
  const i = findBracket(p, ref)
  const list = items(raw, 'days')
  let b = p.open[i]
  const set: Change['done'] = []
  const refused: Refused[] = []
  for (const x of list) {
    const m = matchNumber(b, x.match)
    if (m === null) {
      refused.push({ reason: 'no such match' })
      continue
    }
    if (b.res[m] >= 0) {
      refused.push({ match: m, reason: 'its real result is in' })
      continue
    }
    if (pickClosed(p.open[i], m, today)) {
      refused.push({ match: m, reason: 'picks closed: its day has started' })
      continue
    }
    if (!isDay(x.day)) {
      refused.push({ match: m, reason: 'give the day as yyyy-mm-dd' })
      continue
    }
    const tried = setMatchDay(b, m, x.day)
    if (matchDay(tried, m) !== x.day) {
      refused.push({ match: m, reason: 'that day does not fit the tournament' })
      continue
    }
    b = tried
    set.push({ match: m, day: x.day })
  }
  return done(p, withOpen(p, i, b), set, refused, today, now)
}

/** Real winners, only for matches without a result, both players known and played (day today or earlier). */
export function fillResults(p: Predict, ref: unknown, raw: unknown, today: string, now = Date.now()): Change {
  const i = findBracket(p, ref)
  const list = items(raw, 'results')
  let b = p.open[i]
  const set: Change['done'] = []
  const refused: Refused[] = []
  // in match order, so a later round can follow from an earlier one in the same call
  const sorted = list.map((x) => ({ x, m: matchNumber(b, x.match) })).sort((a, c) => (a.m ?? -1) - (c.m ?? -1))
  for (const { x, m } of sorted) {
    if (m === null) {
      refused.push({ reason: 'no such match' })
      continue
    }
    const day = matchDay(b, m)
    const why = b.res[m] >= 0 ? 'it already has a result' : !known(b, m) ? 'both players are not known yet' : day && day > today ? `not played yet: its day is ${day}` : null
    if (why) {
      refused.push({ match: m, reason: why })
      continue
    }
    const slot = resolvePlayer(b, m, x.winner)
    if (typeof slot === 'string') {
      refused.push({ match: m, reason: slot })
      continue
    }
    b = setResult(b, m, slot, today)
    set.push({ match: m, winner: b.names[slot] })
  }
  return done(p, withOpen(p, i, b), set, refused, today, now)
}

// ---------------------------------------------------------------- the top 32

/** The top 32 in use and where it comes from: the built-in list, or a newer one saved with the brackets. */
export function describeTop(p: Predict) {
  const top = activeTop(p)
  return { source: topSource(p), updated: top.updated, players: top.players.map(([name, c], i) => ({ seed: i + 1, name, country: countryName(c) || c })) }
}

/**
 * A new PDC top 32 (D-0137): exactly 32 different names in seed order, each with a country code
 * from `countries.ts`, as new as the built-in list or newer and not after today. Her typed seeds
 * and remembered countries still win over it.
 */
export function setTopList(p: Predict, raw: unknown, today: string, now = Date.now()): Change {
  const args = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const updated = args.updated
  if (!isDay(updated)) throw new McpInputError('Give updated as yyyy-mm-dd.')
  if (updated > today) throw new McpInputError('updated can not be after today.')
  const builtIn = activeTop(null).updated
  if (updated < builtIn) throw new McpInputError(`The built-in list is from ${builtIn}: give a list as new or newer.`)
  const list = Array.isArray(args.players) ? args.players : []
  if (list.length !== TOP_SIZE) throw new McpInputError(`Give exactly ${TOP_SIZE} players, seed 1 first.`)
  const players = list.map((x, i) => {
    const o = x && typeof x === 'object' ? (x as Record<string, unknown>) : {}
    const name = cleanName(o.name)
    const code = typeof o.country === 'string' ? o.country.trim().toLowerCase() : ''
    if (!name) throw new McpInputError(`Player ${i + 1} has no name.`)
    if (!isCountry(code)) throw new McpInputError(`Player ${i + 1} has an unknown country code.`)
    return [name, code]
  })
  const top = cleanTop({ updated, players })
  if (!top) throw new McpInputError('Every name must be different.')
  const next = commit(p, { ...p, top }, today, now)
  return { predict: next, changed: true, done: [{ top32: top.updated, players: TOP_SIZE }], refused: [] }
}
