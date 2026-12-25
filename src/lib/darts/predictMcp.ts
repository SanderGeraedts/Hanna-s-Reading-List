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
  bankCards,
  cardsKept,
  flagOf,
  idOf,
  newBracket,
  known,
  matchAt,
  matchCount,
  matchDay,
  matchesIn,
  pickClosed,
  NICKS_CHARS,
  cleanNick,
  nicknameOf,
  setNickname,
  closesAt,
  dutchClock,
  pathMatch,
  pathOptions,
  sessionOf,
  sessionSet,
  setMatchSession,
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
  RECORD_MAX,
  STAT_KINDS,
  avgTenths,
  avgText,
  isEdition,
  isKnockout,
  recordsOf,
  setRecord,
  setStat,
  statMax,
  statMin,
  LEG_COUNT_MAX,
  LEG_DARTS_MIN,
  addLegDarts,
  addBigFish,
  addNineDarter,
  legPlace,
  roundLegs,
  addDoubles,
  doubleBit,
  doubleLabel,
  DOUBLES,
  DOUBLE_MAX,
  doublesOf,
  statsOf,
} from './predict'
import type { Bracket, Predict, Sized, StatKind } from './predict'
import { cleanName } from './store'
import { tournamentOf } from './tournaments'
import { ET, PC, SERIES_NAME, addEvents, cleanEvent, eventsOf, fillEvent, foldBracket, isBye, isByeSlot, isTourCode, parseRace, setRace } from './tour'
import type { RaceRow, SeriesCode, Tour, TourEvent } from './tour'
import { BYE, GROUPS, SLAM, lostTwo, STATS_FROM, UK, byeOf, drawEntry, drawOptions, drawable, entrantSlots, groupIndex, groupLabel, groupSlots, groupTied, groupWinner, isRounds, pickTied, pickedGroupWinner, setDrawEntry, setGroupPick, setGroupWinner, statsRound } from './rounds'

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
/** at most this many items per call: the biggest draw, the UK Open, has 160 slots (T-0217) */
export const MAX_ITEMS = 160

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
export function roundIndex(size: Sized, round: unknown): number {
  const labels = roundLabels(size)
  if (typeof round === 'number' && Number.isInteger(round) && round >= 1 && round <= labels.length) return round - 1
  if (typeof round === 'string') {
    const s = round.trim().toLowerCase()
    if (/^\d+$/.test(s)) return roundIndex(size, Number(s))
    const i = labels.findIndex((l) => l.toLowerCase() === s)
    if (i >= 0) return i
    // a bracket of rounds (T-0217): "Round 4" for "Round 4 · last 64"
    const j = labels.findIndex((l) => l.toLowerCase().split(' · ')[0] === s)
    if (j >= 0) return j
    const r = /^r(\d+)$/.exec(s)
    if (r) return roundIndex(size, Number(r[1]))
  }
  throw new McpInputError(`No such round: use 1 to ${labels.length} or one of ${labels.join(', ')}.`)
}

/** The Dutch time of `now` when it is on `today` (picks close at 11:59 / 17:59 Dutch time, T-0219); else none (the whole day closes). */
export function clockOn(today: string, now: number): string | undefined {
  const c = dutchClock(new Date(now))
  return c.day === today ? c.time : undefined
}

/** The first round with a match that can still be picked (both players known, picks open), or -1. */
export function currentRound(b: Bracket, today: string): number {
  for (let m = 0; m < matchCount(b); m++) if (known(b, m) && !pickClosed(b, m, today)) return roundOf(b, m).r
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
      tournament: isTourCode(b.code) ? `${SERIES_NAME[b.code]} ${eventsOf(p.tour?.[b.code]).find((e) => e.start === b.start)?.name ?? ''}`.trim() : (tournamentOf(b.code)?.full ?? b.code),
      start: b.start,
      size: b.size,
      rounds: roundLabels(b),
      people: ['Hanna', ...b.people],
      claude_plays: playerIndex(b) > 0,
      room_for_claude: playerIndex(b) > 0 || b.people.length < MAX_PEOPLE,
      current_round: r < 0 ? null : { number: r + 1, label: roundLabels(b)[r] },
      empty_slots: emptySlots(b),
      finished: b.res[matchCount(b) - 1] >= 0,
      code: b.code,
      records: describeRecords(recordsOf(p, b.code)),
      doubles: describeDoubles(b),
      legs: describeLegs(b),
      // a bracket of rounds (T-0217, D-0142): every round's draw, typed by her or filled with set_round_draw; the Grand Slam's groups
      ...(isRounds(b) && describeShape(p, b)),
    }
  })
}

/** For list_brackets: how a bracket of rounds is drawn, and the Grand Slam's groups. */
function describeShape(p: Predict, b: Bracket) {
  const labels = roundLabels(b)
  const rounds = labels.map((label, r) => {
    let drawn = 0
    for (let k = 0; k < matchesIn(b, r); k++) {
      const m = matchAt(b, r, k)
      if (known(b, m) || byeOf(b, m) >= 0) drawn++
    }
    return { number: r + 1, label, matches: matchesIn(b, r), drawn, set_round_draw: drawable(b, r), ...(b.code === UK && entrantSlots(UK, r).length > 0 && { joining_slots: [entrantSlots(UK, r)[0], entrantSlots(UK, r).at(-1)] }) }
  })
  const out: Record<string, unknown> = {
    shape: 'rounds',
    stats_from_round: { number: STATS_FROM[b.code] + 1, label: labels[STATS_FROM[b.code]] },
    rounds_drawn: rounds,
  }
  if (b.code === SLAM)
    out.groups = Array.from({ length: GROUPS }, (_, g) => ({
      group: groupLabel(g).slice(-1),
      players: groupSlots(g).map((s) => player(p, b, s)),
      winner: nameOf(b, groupWinner(b, g)),
      ...(groupTied(b, g) && groupWinner(b, g) < 0 && { tied: true }),
      claude_group_winner: playerIndex(b) > 0 ? nameOf(b, pickedGroupWinner(b, playerIndex(b), g)) : null,
    }))
  return out
}

export function describeRound(p: Predict, i: number, r: number, today: string, now = Date.now()) {
  const b = p.open[i]
  const me = playerIndex(b)
  const matches = Array.from({ length: matchesIn(b, r) }, (_, k) => {
    const m = matchAt(b, r, k)
    const [a, c] = playersOf(b, m)
    const pick = me > 0 ? (b.picks[me]?.[m] ?? NONE) : NONE
    return {
      match: m,
      // round 1: the draw slots, an empty one with name null, so it can be filled with set_draw
      players: r === 0 && !(isRounds(b) && b.code === SLAM) ? [player(p, b, 2 * k), player(p, b, 2 * k + 1)] : [player(p, b, a), player(p, b, c)],
      // the European Tour's byes (T-0218): never played, the seed waits in the last 32
      ...((isBye(b, m) || byeOf(b, m) >= 0) && { bye: true }),
      ...(r === 0 && !(isRounds(b) && b.code === SLAM) && { slots: [2 * k, 2 * k + 1] }),
      // the Grand Slam's group games (T-0217)
      ...(isRounds(b) && b.code === SLAM && r === 0 && { group: groupLabel(Math.floor(k / 3)).slice(-1) }),
      // a round still to be drawn (T-0217): set_round_draw fills it
      ...(isRounds(b) && drawable(b, r) && !known(b, m) && byeOf(b, m) < 0 && { drawn: false }),
      day: matchDay(b, m),
      // the session and when picks close, Dutch time (T-0219)
      session: sessionOf(b, m) === 'e' ? 'evening' : 'afternoon',
      picks_close: closesAt(b, m),
      picks_closed: pickClosed(b, m, today, clockOn(today, now)),
      ...(pathMatch(b, m) && { path_pick: true }),
      winner: nameOf(b, b.res[m]),
      claude_pick: pick >= 0 && ([a, c].includes(pick) || pathMatch(b, m)) ? nameOf(b, pick) : null,
      // once the result is in: the stats so far, null where still empty (set_stats fills those)
      ...(b.res[m] >= 0 && { stats: describeStats(b, m) }),
    }
  })
  return { bracket: idOf(b), round: { number: r + 1, label: roundLabels(b)[r] }, rounds: roundCount(b), today, matches }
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
  // the trading cards banked from closed brackets stay (T-0261)
  if (!cardsKept(before, after)) return 'the banked trading cards'
  for (const [k, v] of Object.entries(before.flags ?? {})) if (after.flags?.[k] !== v) return 'a remembered country'
  // by id (T-0218): Claude may add a European Tour or PC bracket, and a PC bracket may go once folded into its short line
  for (const b of after.open) if (!before.open.some((a) => idOf(a) === idOf(b)) && !isTourCode(b.code)) return 'the open brackets'
  for (const a of before.open) if (!after.open.some((b) => idOf(a) === idOf(b)) && a.code !== PC) return 'the open brackets'
  const pairs = before.open.flatMap((a) => after.open.filter((b) => idOf(a) === idOf(b)).map((b) => [a, b] as const))
  const lostTour = tourLost(before.tour, after.tour)
  if (lostTour) return lostTour
  for (const [a, b] of pairs) {
    if (idOf(a) !== idOf(b) || a.size !== b.size || a.end !== b.end || a.hand !== b.hand || a.go !== b.go) return 'a bracket'
    if (a.done && a.done !== b.done) return 'a finished bracket'
    if (a.names.some((n, s) => n && n !== b.names[s])) return 'a name in the draw'
    if (!same(a.seeds ?? {}, b.seeds ?? {})) return 'the seeds'
    if (a.res.some((w, m) => w >= 0 && b.res[m] !== w)) return 'a result'
    for (let m = 0; m < matchCount(a); m++) if (pickClosed(a, m, today) && matchDay(a, m) !== matchDay(b, m)) return 'a closed match day'
    for (let m = 0; m < matchCount(a); m++) if (sessionSet(a, m) && sessionSet(a, m) !== sessionSet(b, m)) return 'a match session'
    if (!same(a.people, b.people.slice(0, a.people.length))) return 'the people'
    const added = b.people.slice(a.people.length)
    if (added.length > 1 || (added.length === 1 && added[0] !== PLAYER)) return 'the people'
    const me = playerIndex(b)
    for (let p = 0; p <= a.people.length; p++) if (p !== me && !same(a.picks[p], b.picks[p])) return 'someone else’s picks'
    // a bracket of rounds (T-0217): her draw entries, group winners and tied-group choices stay
    if ((a.rd ?? []).some((row, r) => row.some((e, k) => e !== NONE && (b.rd?.[r]?.[k] ?? NONE) !== e))) return 'the draw of a round'
    if ((a.gw ?? []).some((w, g) => w >= 0 && (b.gw?.[g] ?? NONE) !== w)) return 'a group winner'
    for (let p = 0; p <= a.people.length; p++) if (p !== me && (a.gt?.[p] ?? []).some((x, g) => x >= 0 && (b.gt?.[p]?.[g] ?? NONE) !== x)) return 'someone else’s group picks'
    for (let m = 0; m < matchCount(a); m++) {
      const x = statsOf(a, m)
      const y = statsOf(b, m)
      if (STAT_KINDS.some((k) => x[k].some((v, side) => v !== null && y[k][side] !== v))) return 'a match stat'
    }
  }
  for (const [a, c] of pairs) {
    for (let r = 0; r < roundCount(a); r++) {
      const x = doublesOf(a, r)
      const y = doublesOf(c, r)
      if (x.counts.some((n, j) => y.counts[j] < n) || y.matches < x.matches) return 'the doubles used'
    }
    for (let r = 0; r < roundCount(a); r++) if (roundLegs(a, r).some((n, k) => roundLegs(c, r)[k] < n)) return 'the darts per leg'
    if ((a.nine ?? []).some((n) => !(c.nine ?? []).some((m) => same(m, n)))) return 'a 9-darter'
    if ((a.fish ?? []).some((n) => !(c.fish ?? []).some((m) => same(m, n)))) return 'a big fish'
    for (let s = 0; s < a.size; s++) if (nicknameOf(a, s) && nicknameOf(a, s) !== nicknameOf(c, s)) return 'a nickname'
  }
  for (const [code, r] of Object.entries(before.records ?? {})) {
    const now = recordsOf(after, code)
    if ((r.t && !same(r.t, now.t)) || (r.f && !same(r.f, now.f)) || (r.n && !same(r.n, now.n))) return 'a record'
  }
  return null
}

/** A season's filled fields gone or changed, or an older race over a newer one (T-0218): the reason, or null. */
function tourLost(before: Tour | undefined, after: Tour | undefined): string | null {
  for (const code of [ET, PC] as const) {
    const a = before?.[code]
    const b = after?.[code]
    if (!a) continue
    if (!b || b.y < a.y) return 'a season of the year view'
    if (b.y > a.y) continue
    const now = new Map(eventsOf(b).map((e) => [e.n, e]))
    for (const e of eventsOf(a)) {
      const x = now.get(e.n)
      if (!x || !Object.entries(e).every(([k, v]) => same(v, x[k as keyof TourEvent]))) return 'an event of the year view'
    }
    if (a.race && (!b.race || (a.ru && (!b.ru || b.ru < a.ru)))) return 'the prize-money race'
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

const matchNumber = (b: Bracket, raw: unknown): number | null => (Number.isInteger(raw) && (raw as number) >= 0 && (raw as number) < matchCount(b) ? (raw as number) : null)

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
    const m = x.group !== undefined ? 0 : matchNumber(b, x.match)
    if (m === null) {
      refused.push({ reason: 'no such match' })
      continue
    }
    // the Grand Slam (T-0217): Claude's group winner on a 1-1-1 tie of its own game picks
    if (x.group !== undefined) {
      const g = groupIndex(x.group)
      const slot = g === null ? null : drawSlot(b, x.player)
      const why = g === null ? 'no such group: A to P' : !isRounds(b) || b.code !== SLAM ? 'only the Grand Slam has groups' : !pickTied(b, me, g) ? 'only when your three game picks of the group tie 1-1-1' : slot === null || !groupSlots(g).includes(slot) ? 'that player is not in the group' : groupWinner(b, g) >= 0 ? 'the group winner is known' : null
      const next = why ? b : setGroupPick(b, me, g!, slot!, today, clockOn(today, now))
      if (why || next === b) refused.push({ reason: `group ${String(x.group)}: ${why ?? 'picks closed'}` })
      else {
        b = next
        set.push({ group: groupLabel(g!).slice(-1), winner: b.names[slot!] })
      }
      continue
    }
    const path = !known(b, m) && pathMatch(b, m)
    const why = b.res[m] >= 0 ? 'its real result is in' : !known(b, m) && !path ? 'both players are not known yet' : pickClosed(b, m, today, clockOn(today, now)) ? 'picks closed: its session has started' : null
    if (why) {
      refused.push({ match: m, reason: why })
      continue
    }
    // a path pick (T-0219): one of the players Claude has coming through to this match
    const slot = path ? (pathOptions(b, me, m).find((s) => s === drawSlot(b, x.player)) ?? 'not on your path: pick one of your own winners of the matches before') : resolvePlayer(b, m, x.player)
    if (typeof slot === 'string') {
      refused.push({ match: m, reason: slot })
      continue
    }
    b = setPick(b, me, m, slot, today, clockOn(today, now))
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
    const why = isByeSlot(b, slot) ? 'a bye slot of the European Tour draw stays empty (seeds in slots 0, 4, 8 …)' : b.names[slot] ? 'that slot already has a name' : !name ? 'not a name' : b.names.includes(name) ? 'that name is already in the draw' : null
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
    if (pickClosed(p.open[i], m, today, clockOn(today, now))) {
      refused.push({ match: m, reason: 'picks closed: its session has started' })
      continue
    }
    // the session (T-0219), optional: only where none is set
    if (given(x.session)) {
      const s = x.session === 'afternoon' ? 'a' : x.session === 'evening' ? 'e' : null
      const had = sessionSet(b, m)
      if (!s) refused.push({ match: m, reason: 'session: "afternoon" or "evening"' })
      else if (had && had !== s) refused.push({ match: m, reason: `session: already ${had === 'e' ? 'evening' : 'afternoon'}, kept` })
      else if (!had) {
        b = setMatchSession(b, m, s)
        set.push({ match: m, session: x.session })
      }
      if (x.day === undefined || x.day === matchDay(b, m)) continue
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
    const line: Record<string, unknown> = { match: m, winner: b.names[slot] }
    // optional stats with the result (T-0209)
    if (STAT_FIELDS.some((f) => given(x[f.key]))) {
      const filled = fillMatchStats(b, m, x)
      b = filled.b
      if (filled.stats.length) line.stats = filled.stats
      if (filled.kept.length) line.stats_refused = filled.kept
    }
    set.push(line)
  }
  return done(p, withOpen(p, i, b), set, refused, today, now)
}

// ---------------------------------------------------------------- match stats and records (T-0209)

/** The stat arguments, for the match's winner and loser (the result must be in). */
export const STAT_FIELDS: readonly { key: string; kind: StatKind; winner: boolean }[] = [
  { key: 'winner_average', kind: 'avg', winner: true },
  { key: 'loser_average', kind: 'avg', winner: false },
  { key: 'winner_180s', kind: 't', winner: true },
  { key: 'loser_180s', kind: 't', winner: false },
  { key: 'winner_big_fishes', kind: 'f', winner: true },
  { key: 'loser_big_fishes', kind: 'f', winner: false },
  { key: 'winner_checkout_pct', kind: 'co', winner: true },
  { key: 'loser_checkout_pct', kind: 'co', winner: false },
  { key: 'winner_checkouts', kind: 'ch', winner: true },
  { key: 'loser_checkouts', kind: 'ch', winner: false },
  // the leaderboards (T-0212)
  { key: 'winner_points', kind: 'pt', winner: true },
  { key: 'loser_points', kind: 'pt', winner: false },
  { key: 'winner_darts', kind: 'd', winner: true },
  { key: 'loser_darts', kind: 'd', winner: false },
  { key: 'winner_checkout_tries', kind: 'tr', winner: true },
  { key: 'loser_checkout_tries', kind: 'tr', winner: false },
  { key: 'winner_quickest_leg', kind: 'q', winner: true },
  { key: 'loser_quickest_leg', kind: 'q', winner: false },
  { key: 'winner_legs_12_or_fewer', kind: 'q12', winner: true },
  { key: 'loser_legs_12_or_fewer', kind: 'q12', winner: false },
  // highest checkouts, the first 9 and comebacks (T-0216)
  { key: 'winner_highest_checkout', kind: 'hc', winner: true },
  { key: 'loser_highest_checkout', kind: 'hc', winner: false },
  { key: 'winner_first9_points', kind: 'f9', winner: true },
  { key: 'loser_first9_points', kind: 'f9', winner: false },
  { key: 'winner_first9_darts', kind: 'f9d', winner: true },
  { key: 'loser_first9_darts', kind: 'f9d', winner: false },
  { key: 'winner_sets', kind: 'ss', winner: true },
  { key: 'loser_sets', kind: 'ss', winner: false },
  { key: 'winner_sets_when_most_behind', kind: 'cbs', winner: true },
  { key: 'loser_sets_when_most_behind', kind: 'cbs', winner: false },
  { key: 'winner_deciding_set_legs_when_most_behind', kind: 'cbl', winner: true },
  { key: 'loser_deciding_set_legs_when_most_behind', kind: 'cbl', winner: false },
]

const given = (v: unknown) => v !== undefined && v !== null && v !== ''
const shown = (kind: StatKind, v: number | null) => (v === null ? null : kind === 'avg' || kind === 'co' ? Number(avgText(v)) : v)

/** A played match's stats for get_round: per winner and loser, null where still empty. */
export function describeStats(b: Bracket, m: number) {
  const st = statsOf(b, m)
  const side = (won: boolean) => (playersOf(b, m)[0] === b.res[m]) === won ? 0 : 1
  const of = (won: boolean) => ({ average: shown('avg', st.avg[side(won)]), one_eighties: shown('t', st.t[side(won)]), big_fishes: shown('f', st.f[side(won)]),
    checkout_pct: shown('co', st.co[side(won)]),
    checkouts: shown('ch', st.ch[side(won)]),
    points: shown('pt', st.pt[side(won)]),
    darts: shown('d', st.d[side(won)]),
    checkout_tries: shown('tr', st.tr[side(won)]),
    quickest_leg: shown('q', st.q[side(won)]),
    legs_12_or_fewer: shown('q12', st.q12[side(won)]),
    highest_checkout: shown('hc', st.hc[side(won)]),
    first9_points: shown('f9', st.f9[side(won)]),
    first9_darts: shown('f9d', st.f9d[side(won)]),
    sets: shown('ss', st.ss[side(won)]),
    sets_when_most_behind: shown('cbs', st.cbs[side(won)]),
    deciding_set_legs_when_most_behind: shown('cbl', st.cbl[side(won)]),
  })
  return { winner: of(true), loser: of(false) }
}

export const describeRecords = (r: { t?: [number, string]; f?: [number, string]; n?: [number, string] }) => ({
  most_nine_darters: r.n ? { count: r.n[0], edition: r.n[1] } : null,
  most_180s: r.t ? { count: r.t[0], edition: r.t[1] } : null,
  most_big_fishes: r.f ? { count: r.f[0], edition: r.f[1] } : null,
})

/** Fills a played match's EMPTY stats from the given fields; a value already there (hers or earlier) is never changed. */
function fillMatchStats(b: Bracket, m: number, x: Record<string, unknown>): { b: Bracket; stats: string[]; kept: Refused[] } {
  const stats: string[] = []
  const kept: Refused[] = []
  const [first] = playersOf(b, m)
  // a bracket of rounds keeps stats only from the last 32 on (T-0217, D-0139's budget)
  if (!statsRound(b, roundOf(b, m).r)) return { b, stats, kept: STAT_FIELDS.some((f) => given(x[f.key])) ? [{ match: m, reason: `stats are kept from the ${roundLabels(b)[STATS_FROM[b.code]]} on` }] : [] }
  for (const f of STAT_FIELDS) {
    const raw = x[f.key]
    if (!given(raw)) continue
    const value = f.kind === 'avg' || f.kind === 'co' ? avgTenths(raw, statMax(f.kind)) : Number.isInteger(raw) && (raw as number) >= statMin(f.kind) && (raw as number) <= statMax(f.kind) ? (raw as number) : null
    if (value === null) {
      kept.push({ match: m, reason: `${f.key}: ${f.kind === 'avg' ? 'give an average from 0 to 180 (one decimal)' : f.kind === 'co' ? 'give a percentage from 0 to 100 (one decimal)' : `give a whole number from ${statMin(f.kind)} to ${statMax(f.kind)}`}` })
      continue
    }
    const side: 0 | 1 = (b.res[m] === first) === f.winner ? 0 : 1
    const now = statsOf(b, m)[f.kind][side]
    if (now === value) continue
    if (now !== null) {
      kept.push({ match: m, reason: `${f.key}: already ${shown(f.kind, now)}, kept` })
      continue
    }
    b = setStat(b, m, f.kind, side, value)
    stats.push(f.key)
  }
  return { b, stats, kept }
}

/** Stats for matches whose result is in: only the values still empty. */
export function fillStats(p: Predict, ref: unknown, raw: unknown, today: string, now = Date.now()): Change {
  const i = findBracket(p, ref)
  const list = items(raw, 'stats')
  let b = p.open[i]
  const set: Change['done'] = []
  const refused: Refused[] = []
  for (const x of list) {
    const m = matchNumber(b, x.match)
    if (m === null) {
      refused.push({ reason: 'no such match' })
      continue
    }
    if (b.res[m] < 0) {
      refused.push({ match: m, reason: 'no result yet: enter it with set_results (stats can go along)' })
      continue
    }
    if (!STAT_FIELDS.some((f) => given(x[f.key]))) {
      refused.push({ match: m, reason: `give at least one of ${STAT_FIELDS.map((f) => f.key).join(', ')}` })
      continue
    }
    const filled = fillMatchStats(b, m, x)
    b = filled.b
    refused.push(...filled.kept)
    if (filled.stats.length) set.push({ match: m, set: filled.stats })
  }
  return done(p, withOpen(p, i, b), set, refused, today, now)
}

/** A tournament by its code ("w") or a bracket id ("w:2026-12-11"). */
function tournamentCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const code = raw.trim().split(':')[0].toLowerCase()
  return isKnockout(code) ? code : null
}

/**
 * Records per tournament code: most 180s and most big fishes in one edition, with the edition
 * ("2024/25"). Only a record not set yet is filled; she corrects them in the app.
 */
export function fillRecords(p: Predict, raw: unknown, today: string, now = Date.now()): Change {
  const list = items(raw, 'records')
  let next = p
  const set: Change['done'] = []
  const refused: Refused[] = []
  for (const x of list) {
    const code = tournamentCode(x.tournament)
    if (!code) {
      refused.push({ reason: 'give the tournament as its code from list_brackets (like "w")' })
      continue
    }
    const kind = x.stat === '180s' ? 't' : x.stat === 'big_fishes' ? 'f' : x.stat === 'nine_darters' ? 'n' : null
    if (!kind) {
      refused.push({ reason: `${code}: stat is "180s", "big_fishes" or "nine_darters"` })
      continue
    }
    if (!Number.isInteger(x.count) || (x.count as number) < 0 || (x.count as number) > RECORD_MAX || !isEdition(x.edition)) {
      refused.push({ reason: `${code} ${x.stat}: give count as a whole number and edition like "2024/25"` })
      continue
    }
    const had = recordsOf(next, code)[kind]
    if (had) {
      if (had[0] !== x.count || had[1] !== x.edition) refused.push({ reason: `${code} ${x.stat}: already ${had[0]} (${had[1]}), kept` })
      continue
    }
    next = setRecord(next, code, kind, [x.count as number, x.edition])
    set.push({ tournament: code, stat: x.stat, count: x.count, edition: x.edition })
  }
  return done(p, next, set, refused, today, now)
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

// ---------------------------------------------------------------- doubles used (T-0210)

const doubleCounts = (d: ReturnType<typeof doublesOf>) => Object.fromEntries(d.used.map((i) => [doubleLabel(i), d.counts[i]]))

/** The legs won per double, for list_brackets: per round (only rounds with data) and the whole tournament. */
export function describeDoubles(b: Bracket) {
  const labels = roundLabels(b)
  const all = doublesOf(b)
  const per: Record<string, { counts: Record<string, number>; matches_with_data: number }> = {}
  for (let r = 0; r < roundCount(b); r++) {
    const d = doublesOf(b, r)
    if (d.legs || d.matches) per[labels[r]] = { counts: doubleCounts(d), matches_with_data: d.matches }
  }
  return { per_round: per, counts: doubleCounts(all), legs: all.legs, matches_with_data: all.matches, matches_played: b.res.filter((x) => x >= 0).length }
}

/**
 * The legs won per double in one round (Hanna, 13 Dec 2026): the counts given are the round's TOTALS so
 * far. Each double keeps the larger of its count and the given one, the same for the round's
 * matches_with_data; nothing is ever lowered or cleared.
 */
export function fillDoubles(p: Predict, ref: unknown, round: unknown, rawCounts: unknown, matchesWithData: unknown, today: string, now = Date.now()): Change {
  const i = findBracket(p, ref)
  const b = p.open[i]
  const r = statsRoundIndex(b, round)
  if (!rawCounts || typeof rawCounts !== 'object' || Array.isArray(rawCounts)) throw new McpInputError('Give counts as an object like {"D20": 51, "D16": 30, "BULL": 2}.')
  const given = matchesWithData !== undefined && matchesWithData !== null
  if (given && !(Number.isInteger(matchesWithData) && (matchesWithData as number) >= 0)) throw new McpInputError('Give matches_with_data as a whole number.')
  const before = doublesOf(b, r)
  const counts: (number | null)[] = Array(DOUBLES).fill(null)
  const refused: Refused[] = []
  for (const [k, v] of Object.entries(rawCounts as Record<string, unknown>)) {
    const at = doubleBit(k)
    if (at === null) refused.push({ reason: `not a double: ${k} (use D1 to D20 or BULL)` })
    else if (!Number.isInteger(v) || (v as number) < 0 || (v as number) > DOUBLE_MAX) refused.push({ reason: `${k}: give the legs won on it as a whole number` })
    else if ((v as number) < before.counts[at]) refused.push({ reason: `${doubleLabel(at)}: already ${before.counts[at]}, kept (counts only go up)` })
    else counts[at] = Math.max(counts[at] ?? 0, v as number)
  }
  if (given && (matchesWithData as number) < before.matches) refused.push({ reason: `matches_with_data: already ${before.matches}, kept (it only goes up)` })
  const next = addDoubles(b, r, counts, given ? (matchesWithData as number) : null)
  const after = doublesOf(next, r)
  const raised = after.counts.flatMap((c, j) => (c !== before.counts[j] ? [`${doubleLabel(j)} ${before.counts[j]} → ${c}`] : []))
  const set: Change['done'] = next === b ? [] : [{ round: roundLabels(b)[r], raised, legs: after.legs, matches_with_data: after.matches }]
  return done(p, withOpen(p, i, next), set, refused, today, now)
}

// ---------------------------------------------------------------- legs (T-0211)

/** Darts per leg per round ({ "R1": { "11": 8, … } }, only rounds with legs) and the 9-darters, for list_brackets. */
export function describeLegs(b: Bracket) {
  const labels = roundLabels(b)
  const per: Record<string, Record<string, number>> = {}
  for (let r = 0; r < roundCount(b); r++) {
    const row = Object.fromEntries(roundLegs(b, r).flatMap((c, k) => (c ? [[String(LEG_DARTS_MIN + k), c]] : [])))
    if (Object.keys(row).length) per[labels[r]] = row
  }
  const who = ([p, o, r]: number[]) => ({ player: b.names[p], opponent: b.names[o], round: labels[r] })
  return { darts_per_leg: per, nine_darters: (b.nine ?? []).map(who), big_fishes: (b.fish ?? []).map(who) }
}

/**
 * Darts per leg won in one round (Hanna, 13 Dec 2026): counts are the round's TOTALS ({"11": 8, "12":
 * 12}; 40 and over together under "40"); each keeps the larger of what it had and what is given.
 */
export function fillLegDarts(p: Predict, ref: unknown, round: unknown, rawCounts: unknown, today: string, now = Date.now()): Change {
  const i = findBracket(p, ref)
  const b = p.open[i]
  const r = statsRoundIndex(b, round)
  if (!rawCounts || typeof rawCounts !== 'object' || Array.isArray(rawCounts)) throw new McpInputError('Give counts as an object like {"11": 8, "12": 12}.')
  const before = roundLegs(b, r)
  const counts: (number | null)[] = before.map(() => null)
  const refused: Refused[] = []
  for (const [k, v] of Object.entries(rawCounts as Record<string, unknown>)) {
    const at = /^\d+$/.test(k.trim()) ? legPlace(Number(k)) : null
    if (at === null) refused.push({ reason: `${k}: not a number of darts (9 or more)` })
    else if (!Number.isInteger(v) || (v as number) < 0 || (v as number) > LEG_COUNT_MAX) refused.push({ reason: `${k}: give the legs as a whole number up to ${LEG_COUNT_MAX}` })
    else if ((v as number) < before[at]) refused.push({ reason: `${k} darts: already ${before[at]}, kept (counts only go up)` })
    else counts[at] = Math.max(counts[at] ?? 0, v as number)
  }
  const next = addLegDarts(b, r, counts)
  const after = roundLegs(next, r)
  const raised = after.flatMap((c, k) => (c !== before[k] ? [`${LEG_DARTS_MIN + k} darts ${before[k]} → ${c}`] : []))
  const set: Change['done'] = next === b ? [] : [{ round: roundLabels(b)[r], raised }]
  return done(p, withOpen(p, i, next), set, refused, today, now)
}

/** A round for doubles, darts per leg, 9-darters and big fishes: a bracket of rounds keeps them only from the last 32 on (T-0217). */
function statsRoundIndex(b: Bracket, round: unknown): number {
  const r = roundIndex(b, round)
  if (!statsRound(b, r)) throw new McpInputError(`This bracket keeps these only from the ${roundLabels(b)[STATS_FROM[b.code]]} on (round ${STATS_FROM[b.code] + 1}).`)
  return r
}

// ---------------------------------------------------------------- a bracket of rounds (T-0217, D-0142)

/** A side of a pair: a player by name (or slot), or "bye". */
const isByeWord = (raw: unknown) => typeof raw === 'string' && raw.trim().toLowerCase() === 'bye'

/**
 * A round's draw (the UK Open's rounds 2 to the semi-finals, the Grand Slam's last 16), add-only:
 * the pairs fill the round's matches that have no draw yet, in order. A player is a real winner of
 * the round before (or had a bye there) or, the UK Open, one joining in this round: a name not in
 * the draw yet goes into an empty slot of those joining. Never over anything she typed.
 */
export function fillRoundDraw(p: Predict, ref: unknown, round: unknown, raw: unknown, today: string, now = Date.now()): Change {
  const i = findBracket(p, ref)
  let b = p.open[i]
  if (!isRounds(b)) throw new McpInputError('This bracket is a tree: its draw is round 1 (set_draw), later rounds follow from the results.')
  const r = roundIndex(b, round)
  if (b.code !== UK) throw new McpInputError('The Grand Slam\'s last 16 follows from the group winners in the official order (set_group fills the groups); she can change it in the app.')
  if (!drawable(b, r)) throw new McpInputError(r === 0 ? 'Round 1 is the draw itself: use set_draw.' : 'The final needs no draw: the semi-final winners meet.')
  if (!Array.isArray(raw) || !raw.length) throw new McpInputError('Give pairs as a list like [["Luke Littler", "Gerwyn Price"], ["Luke Humphries", "bye"]].')
  if (raw.length > matchesIn(b, r)) throw new McpInputError(`This round has ${matchesIn(b, r)} matches.`)
  const set: Change['done'] = []
  const refused: Refused[] = []
  const free = () => Array.from({ length: matchesIn(b, r) }, (_, k) => k).filter((k) => drawEntry(b, r, k, 0) === NONE && drawEntry(b, r, k, 1) === NONE)
  for (const pair of raw) {
    const sides = Array.isArray(pair) ? pair.slice(0, 2) : []
    const label = sides.map((x) => String(x)).join(' v ')
    if (sides.length !== 2) {
      refused.push({ reason: `give each pair as two players: ${JSON.stringify(pair)}` })
      continue
    }
    const k = free()[0]
    if (k === undefined) {
      refused.push({ reason: `${label}: the round's draw is full` })
      continue
    }
    let next = b
    let why: string | null = null
    for (const side of [0, 1] as const) {
      const x = sides[side]
      let e: number | null = isByeWord(x) ? BYE : null
      if (e === null) {
        const name = cleanName(x)
        e = drawSlot(next, x)
        // a UK Open player joining in this round, not in the draw yet: into an empty slot of those joining
        if (e === null && name && b.code === UK && !next.names.includes(name)) {
          const slot = entrantSlots(UK, r).find((s) => !next.names[s])
          if (slot !== undefined) {
            next = setName(next, slot, name)
            e = slot
          }
        }
      }
      if (e === null) {
        why = `${String(x)}: not in the draw (and no empty slot for players joining in this round)`
        break
      }
      // only real players: a winner of the round before, a bye there, or one joining now (never "the winner of match …")
      if (e !== BYE && !drawOptions(next, r).includes(e)) {
        why = `${String(x)}: not a winner of the round before${b.code === UK ? ' or a player joining in this round' : ' (a group winner)'}, or already drawn`
        break
      }
      const tried = setDrawEntry(next, r, k, side, e)
      if (tried === next) {
        why = `${String(x)}: can not go there`
        break
      }
      next = tried
    }
    if (why) {
      refused.push({ reason: why })
      continue
    }
    b = next
    const [a, c] = playersOf(b, matchAt(b, r, k))
    set.push({ match: matchAt(b, r, k), players: [nameOf(b, a) ?? 'bye', nameOf(b, c) ?? 'bye'] })
  }
  return done(p, withOpen(p, i, b), set, refused, today, now)
}

/**
 * A Grand Slam group (T-0217), add-only: its players into its empty slots (a name already there must
 * be the same) and, optionally, its winner when none is known yet (a 1-1-1 tie, or known before the
 * results are in) and the results don't say otherwise.
 */
export function fillGroup(p: Predict, ref: unknown, group: unknown, players: unknown, winner: unknown, today: string, now = Date.now()): Change {
  const i = findBracket(p, ref)
  let b = p.open[i]
  if (!isRounds(b) || b.code !== SLAM) throw new McpInputError('Only a Grand Slam bracket has groups.')
  const g = groupIndex(group)
  if (g === null) throw new McpInputError('Give the group as a letter, A to P.')
  const slots = groupSlots(g)
  const set: Change['done'] = []
  const refused: Refused[] = []
  let next = p
  if (players !== undefined && players !== null) {
    if (!Array.isArray(players) || players.length !== 3) throw new McpInputError('Give the group\'s three players, in the group\'s order.')
    players.forEach((x, k) => {
      const o: Record<string, unknown> = x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : { name: x }
      const name = cleanName(o.name)
      const slot = slots[k]
      if (!name) refused.push({ slot, reason: 'not a name' })
      else if (b.names[slot]) {
        if (b.names[slot] !== name) refused.push({ slot, reason: `already ${b.names[slot]}, kept` })
      } else if (b.names.includes(name)) refused.push({ slot, reason: `${name} is already in another group` })
      else {
        b = setName(b, slot, name)
        const line: Record<string, unknown> = { slot, name }
        const code = typeof o.country === 'string' ? o.country.trim().toLowerCase() : ''
        if (code && isCountry(code) && !flagOf(next, name) && Object.keys(next.flags ?? {}).length < MAX_FLAGS) {
          next = setFlag(next, name, code)
          line.country = countryName(code)
        }
        set.push(line)
      }
    })
  }
  if (winner !== undefined && winner !== null && winner !== '') {
    const slot = drawSlot(b, winner)
    const now2 = groupWinner(b, g)
    if (slot === null || !slots.includes(slot)) refused.push({ reason: `${String(winner)} is not in ${groupLabel(g)}` })
    else if (lostTwo(b, g, slot)) refused.push({ reason: `${groupLabel(g)}: ${b.names[slot]} lost two games, so can not win it` })
    else if (now2 >= 0) {
      if (now2 !== slot) refused.push({ reason: `${groupLabel(g)}: the winner is ${b.names[now2]}, kept` })
    } else {
      b = setGroupWinner(b, g, slot)
      set.push({ group: groupLabel(g).slice(-1), winner: b.names[slot] })
    }
  }
  return done(p, withOpen(next, i, b), set, refused, today, now)
}

/** A player in the draw by name (full or short, any case) or slot. */
function drawSlot(b: Bracket, raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isInteger(raw) && raw >= 0 && raw < b.size && b.names[raw] ? raw : null
  if (typeof raw !== 'string' || !raw.trim()) return null
  const want = raw.trim().toLowerCase()
  const hit = b.names.flatMap((n, s) => (n && (n.toLowerCase() === want || shortName(n).toLowerCase() === want) ? [s] : []))
  return hit.length === 1 ? hit[0] : null
}

/** A 9-darter: the player, the opponent and the round; the same one again is ignored. */
export function addNine(p: Predict, ref: unknown, player: unknown, opponent: unknown, round: unknown, today: string, now = Date.now()): Change {
  return addOneThrow('nine', p, ref, player, opponent, round, today, now)
}

/** A big fish (T-0214): the player who checked out 170, the opponent and the round; the same one again is ignored. */
export function addFish(p: Predict, ref: unknown, player: unknown, opponent: unknown, round: unknown, today: string, now = Date.now()): Change {
  return addOneThrow('fish', p, ref, player, opponent, round, today, now)
}

function addOneThrow(key: 'nine' | 'fish', p: Predict, ref: unknown, player: unknown, opponent: unknown, round: unknown, today: string, now: number): Change {
  const i = findBracket(p, ref)
  const b = p.open[i]
  const r = statsRoundIndex(b, round)
  const a = drawSlot(b, player)
  const o = drawSlot(b, opponent)
  if (a === null) throw new McpInputError('No such player in the draw: give the name as shown or the slot.')
  if (o === null || o === a) throw new McpInputError('No such opponent in the draw: give the name as shown or the slot.')
  const next = key === 'nine' ? addNineDarter(b, a, o, r) : addBigFish(b, a, o, r)
  const line = { player: b.names[a], opponent: b.names[o], round: roundLabels(b)[r] }
  if (next === b) {
    const why = (b[key] ?? []).some(([x, y, z]) => x === a && y === o && z === r) ? 'already there' : 'the list is full'
    return { predict: p, changed: false, done: [], refused: [{ reason: `${line.player} v ${line.opponent}, ${line.round}: ${why}` }] }
  }
  return done(p, withOpen(p, i, next), [line], [], today, now)
}

// ---------------------------------------------------------------- nicknames (T-0220)

/** Darts nicknames by player name ({"Luke Littler": "The Nuke"}): only for players in the draw without one yet. */
export function fillNicknames(p: Predict, ref: unknown, raw: unknown, today: string, now = Date.now()): Change {
  const i = findBracket(p, ref)
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new McpInputError('Give nicknames as an object like {"Luke Littler": "The Nuke"}.')
  let b = p.open[i]
  const set: Change['done'] = []
  const refused: Refused[] = []
  for (const [name, value] of Object.entries(raw as Record<string, unknown>)) {
    const slot = drawSlot(b, name)
    const nick = cleanNick(value)
    if (slot === null) refused.push({ reason: `${name}: not in the draw` })
    else if (!nick) refused.push({ reason: `${name}: give the nickname as text` })
    else if (nicknameOf(b, slot)) {
      if (nicknameOf(b, slot) !== nick) refused.push({ reason: `${name}: already "${nicknameOf(b, slot)}", kept` })
    } else {
      const next = setNickname(b, slot, nick)
      if (next === b) refused.push({ reason: `${name}: no room left (${NICKS_CHARS} characters in all)` })
      else {
        b = next
        set.push({ player: b.names[slot], nickname: nick })
      }
    }
  }
  return done(p, withOpen(p, i, b), set, refused, today, now)
}

// ---------------------------------------------------------------- the European Tour and the Players Championships (T-0218)

/** "european_tour" / "players_championship" (or "x" / "y", "et" / "pc") to its code. */
export function seriesCode(raw: unknown): SeriesCode {
  const s = typeof raw === 'string' ? raw.trim().toLowerCase().replace(/[\s-]+/g, '_') : ''
  if (['european_tour', 'et', ET].includes(s)) return ET
  if (['players_championship', 'players_championships', 'pc', PC].includes(s)) return PC
  throw new McpInputError('Give series as "european_tour" or "players_championship".')
}

const seasonYear = (raw: unknown, today: string): number => {
  const y = Number(raw)
  if (!Number.isInteger(y) || y < 2020 || y > Number(today.slice(0, 4)) + 1) throw new McpInputError('Give year as the season, like 2026.')
  return y
}

/** The seasons for list_brackets: per series its events (with what is still empty), the race's day and size. */
export function describeTour(p: Predict) {
  return Object.fromEntries(
    ([ET, PC] as const).flatMap((code) => {
      const s = p.tour?.[code]
      if (!s) return []
      const key = code === ET ? 'european_tour' : 'players_championship'
      const open = p.open.filter((b) => b.code === code).map((b) => idOf(b))
      return [
        [
          key,
          {
            year: s.y,
            events: eventsOf(s).map((e) => ({ number: e.n, name: e.name, start: e.start, end: e.end, bracket: open.find((id) => id === `${code}:${e.start}`) ?? null, ...(e.winner ? { winner: e.winner } : {}) })),
            race: s.race ? { updated: s.ru ?? null, players: parseRace(s).length } : null,
          },
        ],
      ]
    }),
  )
}

/** The season's events (add-only): a new number is added, a known one keeps its name and days. */
export function fillTourEvents(p: Predict, series: unknown, year: unknown, raw: unknown, today: string, now = Date.now()): Change {
  const code = seriesCode(series)
  const y = seasonYear(year, today)
  const list = items(raw, 'events')
  const had = new Map(eventsOf(p.tour?.[code]?.y === y ? p.tour[code] : undefined).map((e) => [e.n, e]))
  const add: TourEvent[] = []
  const set: Change['done'] = []
  const refused: Refused[] = []
  for (const x of list) {
    const e = cleanEvent({ n: x.number, name: x.name, start: x.start, end: x.end ?? x.start })
    if (!e || !e.start.startsWith(String(y))) {
      refused.push({ reason: `event ${String(x.number)}: give number (1 …), name, start and end (yyyy-mm-dd, in ${y})` })
      continue
    }
    if (had.has(e.n)) {
      refused.push({ reason: `event ${e.n}: already there, kept` })
      continue
    }
    add.push(e)
    set.push({ number: e.n, name: e.name, start: e.start, end: e.end })
  }
  if (p.tour?.[code] && p.tour[code]!.y > y) throw new McpInputError(`A newer season (${p.tour[code]!.y}) is there already.`)
  return done(p, { ...p, tour: addEvents(p.tour, code, y, add) }, set, refused, today, now)
}

/** A played event's short line (add-only): the winner, the final, the top numbers; only empty fields are filled. */
export function fillTourResults(p: Predict, series: unknown, year: unknown, raw: unknown, today: string, now = Date.now()): Change {
  const code = seriesCode(series)
  const y = seasonYear(year, today)
  const list = items(raw, 'events')
  const events = new Map(eventsOf(p.tour?.[code]?.y === y ? p.tour[code] : undefined).map((e) => [e.n, e]))
  const set: Change['done'] = []
  const refused: Refused[] = []
  const filled: TourEvent[] = []
  for (const x of list) {
    const old = events.get(Number(x.number))
    if (!old) {
      refused.push({ reason: `event ${String(x.number)}: not in the season yet (set_tour_events first)` })
      continue
    }
    if (old.start > today) {
      refused.push({ reason: `event ${old.n}: not played yet` })
      continue
    }
    const score = typeof x.final_score === 'string' && /^\d+-\d+$/.test(x.final_score.trim()) ? x.final_score.trim().split('-').map(Number) : x.final_score
    const avg = typeof x.best_average === 'number' ? Math.round(x.best_average * 10) : undefined
    const e = cleanEvent({ ...old, winner: x.winner, runnerUp: x.runner_up, score, hc: [x.highest_checkout, x.highest_checkout_by], t: x.one_eighties, avg: [avg, x.best_average_by], nine: x.nine_darters_by })
    if (!e) continue
    const next = fillEvent(old, e)
    const added = Object.keys(next).filter((k) => !(k in old))
    if (!added.length) {
      refused.push({ reason: `event ${old.n}: nothing new (filled fields are kept)` })
      continue
    }
    filled.push(next)
    set.push({ number: old.n, filled: added })
  }
  return done(p, { ...p, tour: addEvents(p.tour, code, y, filled) }, set, refused, today, now)
}

/** The prize-money race on a day: a newer (or the same day's) list replaces it, place 1 first. */
export function setTourRace(p: Predict, series: unknown, year: unknown, updated: unknown, raw: unknown, today: string, now = Date.now()): Change {
  const code = seriesCode(series)
  const y = seasonYear(year, today)
  if (!isDay(updated) || updated > today) throw new McpInputError('Give updated as the race day (yyyy-mm-dd), not after today.')
  const had = p.tour?.[code]
  if (had && (had.y > y || (had.y === y && had.ru && had.ru > updated))) throw new McpInputError(`The race saved is newer (${had.ru}).`)
  const list = items(raw, 'players')
  const rows: RaceRow[] = []
  for (const x of list) {
    const name = cleanName(typeof x.name === 'string' ? x.name.replace(/[|~,]/g, ' ') : x.name)
    const money = Number.isInteger(x.prize_money) && (x.prize_money as number) >= 0 && (x.prize_money as number) <= 9_999_999 ? (x.prize_money as number) : null
    if (!name || money === null) throw new McpInputError(`Player ${rows.length + 1}: give name and prize_money in whole pounds.`)
    rows.push({ name, money, titles: Number.isInteger(x.titles) && (x.titles as number) >= 0 ? Math.min(99, x.titles as number) : 0 })
  }
  return done(p, { ...p, tour: setRace(p.tour, code, y, updated, rows) }, [{ race: updated, players: rows.length }], [], today, now)
}

/**
 * The bracket for an event of the season (a 48 draw for the European Tour in a 64, a 128 draw for a
 * PC), so set_draw, set_results, set_stats and the others can fill it. A PC bracket before it is
 * folded into its short line first (one full event at a time, D-0139).
 */
export function startTourEvent(p: Predict, series: unknown, year: unknown, number: unknown, today: string, now = Date.now()): Change {
  const code = seriesCode(series)
  const y = seasonYear(year, today)
  const e = eventsOf(p.tour?.[code]?.y === y ? p.tour[code] : undefined).find((x) => x.n === Number(number))
  if (!e) throw new McpInputError('No such event in the season: set_tour_events first.')
  const id = `${code}:${e.start}`
  if (p.open.some((b) => idOf(b) === id)) return { predict: p, changed: false, done: [], refused: [{ reason: `already open as ${id}` }] }
  let tour = p.tour
  let cards = p.cards
  for (const b of p.open)
    if (b.code === PC && code === PC) {
      tour = foldBracket(tour, b)
      // its cards banked first (T-0261)
      cards = bankCards(cards, b)
    }
  const open = p.open.filter((b) => !(b.code === PC && code === PC))
  const b = newBracket(code, e.start, { end: e.end })
  return done(p, { ...p, tour, ...(cards && { cards }), open: [...open, code === PC ? { ...b, go: 1 as const } : b] }, [{ bracket: id, size: b.size }], [], today, now)
}
