import { NONE, avgText, bracketRoundLabels, matchCount, matchDay, nicknameOf, playersOf, roundLabels, roundOf, shortName, statsOf } from './predict'
import type { Bracket, KeptBracket, MatchStats, Predict, ScoreLine } from './predict'
import { TOP32, top32Seed } from './top32'
import type { TopList } from './top32'
import { GROUPS, ROUND_MATCHES, SLAM, UK, groupLabel, groupSettled, groupSlots, isRounds, joinsIn, pickedGroupWinner } from './rounds'
import { tournamentOf } from './tournaments'
import { CLAUDE } from './bracketSeason'

/**
 * Darts player pages (T-0246, Hanna's grill of 18 Dec 2026): one player across her brackets, by the
 * full name with capitals and extra spaces ignored. Their form (won/lost, and the match stats of the
 * brackets still on), her picks and Claude's for and against them, how they did per tournament and
 * their matches. Pure; read only from the bracket data the app already keeps: open brackets whole,
 * past ones their last 16 (no stats: D-0139's budget), past UK Opens and Grand Slams no names.
 */

/**
 * A placeholder for a player not known yet ("Qualifier 12", "Q. 93"): no page of its own, and never
 * the same player as a placeholder of the same name in another bracket (the tester, 19 Dec 2026).
 */
export const isPlaceholder = (name: string) => /^\s*(qualifier|q\.?)\s*\d+\s*$/i.test(name)

/** A player's key: the name without capitals or extra spaces ("luke littler"). */
export const playerKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase()

/** The last word of a name: "Littler" (the page's short surname); the whole name when that word is no name. */
export function surnameOf(name: string): string {
  const last = name.trim().split(/\s+/).at(-1) ?? ''
  // "Qualifier 110": a number alone isn't a name
  return /\p{L}/u.test(last) ? last : name.trim()
}

const short = (code: string) => tournamentOf(code)?.short ?? 'Darts'

/** Claude's place among a bracket's people (person 1 …), or -1. */
const claudeOf = (people: readonly string[]) => {
  const i = people.findIndex((n) => n === CLAUDE)
  return i >= 0 ? i + 1 : NONE
}
/** Claude's place in a past bracket's score lines (its picks follow the same order). */
const claudeInScore = (score: readonly ScoreLine[]) => score.findIndex((l, i) => i > 0 && l.n === CLAUDE)

/** One match of one of her brackets, the way the player pages read it. */
export interface PlayedMatch {
  /** `code:start` */
  id: string
  code: string
  start: string
  /** an open bracket (still on) */
  on: boolean
  /** the match's number in its bracket, for the order (later rounds come later) */
  m: number
  /** "Last 32", "Round 4 · last 64", "Group B · game 2" */
  label: string
  names: [string, string]
  /** the winner's side, null without a result */
  win: 0 | 1 | null
  /** her pick's side, null without a pick */
  her: 0 | 1 | null
  /** Claude's pick's side; null without a pick or when Claude didn't play */
  claude: 0 | 1 | null
  /** Claude played this bracket */
  claudeIn: boolean
  /** the match's day, yyyy-mm-dd */
  day: string | null
  /** its stats (open brackets only) */
  stats: MatchStats | null
}

/** A Grand Slam group whose winner counts as one pick (T-0217). */
export interface GroupPick {
  id: string
  code: string
  start: string
  /** "Group B" */
  label: string
  names: string[]
  /** the settled winner, null while not settled */
  real: string | null
  her: string | null
  claude: string | null
  claudeIn: boolean
}

const side = (players: readonly number[], slot: number | undefined): 0 | 1 | null => {
  if (slot === undefined || slot < 0) return null
  const i = players.indexOf(slot)
  return i === 0 || i === 1 ? i : null
}

/** A label for a match of an open bracket: its round, or the Grand Slam's "Group B · game 2". */
function labelOf(b: Bracket, m: number): string {
  if (isRounds(b) && b.code === SLAM && roundOf(b, m).r === 0) return `${groupLabel(Math.floor(m / 3))} · game ${(m % 3) + 1}`
  return bracketRoundLabels(b)[roundOf(b, m).r] ?? ''
}

/** Every match of her brackets with both players known: the open ones whole, the past ones' last 16. */
export function allMatches(p: Predict): PlayedMatch[] {
  const out: PlayedMatch[] = []
  for (const b of p.open) {
    const c = claudeOf(b.people)
    for (let m = 0; m < matchCount(b); m++) {
      const pl = playersOf(b, m)
      if (pl[0] < 0 || pl[1] < 0 || !b.names[pl[0]] || !b.names[pl[1]]) continue
      const st = statsOf(b, m)
      out.push({
        id: `${b.code}:${b.start}`,
        code: b.code,
        start: b.start,
        on: true,
        m,
        label: labelOf(b, m),
        names: [b.names[pl[0]], b.names[pl[1]]],
        win: side(pl, b.res[m]),
        her: side(pl, b.picks[0]?.[m]),
        claude: c > 0 ? side(pl, b.picks[c]?.[m]) : null,
        claudeIn: c > 0,
        day: matchDay(b, m),
        stats: st,
      })
    }
  }
  for (const k of p.kept) out.push(...keptMatches(k))
  return out
}

function keptMatches(k: KeptBracket): PlayedMatch[] {
  if (!k.names || !k.res) return []
  const names = k.names
  const res = k.res
  const tree = { size: k.size, names, res }
  const labels = roundLabels(k.size)
  const c = claudeInScore(k.score)
  const out: PlayedMatch[] = []
  for (let m = 0; m < k.size - 1; m++) {
    const pl = playersOf(tree, m)
    if (pl[0] < 0 || pl[1] < 0 || !names[pl[0]] || !names[pl[1]]) continue
    out.push({
      id: `${k.code}:${k.start}`,
      code: k.code,
      start: k.start,
      on: false,
      m,
      label: labels[roundOf(k.size, m).r] ?? '',
      names: [names[pl[0]], names[pl[1]]],
      win: side(pl, res[m]),
      her: side(pl, k.picks?.[0]?.[m]),
      claude: c > 0 ? side(pl, k.picks?.[c]?.[m]) : null,
      claudeIn: c > 0,
      day: null,
      stats: null,
    })
  }
  return out
}

/** The Grand Slam groups of her open brackets: each a pick for its winner. */
export function allGroups(p: Predict): GroupPick[] {
  const out: GroupPick[] = []
  for (const b of p.open) {
    if (!isRounds(b) || b.code !== SLAM) continue
    const c = claudeOf(b.people)
    const name = (s: number) => (s >= 0 && b.names[s] ? b.names[s] : null)
    for (let g = 0; g < GROUPS; g++) {
      const names = groupSlots(g).map((s) => b.names[s] ?? '').filter(Boolean)
      if (!names.length) continue
      out.push({
        id: `${b.code}:${b.start}`,
        code: b.code,
        start: b.start,
        label: groupLabel(g),
        names,
        real: name(groupSettled(b, g)),
        her: name(pickedGroupWinner(b, 0, g)),
        claude: c > 0 ? name(pickedGroupWinner(b, c, g)) : null,
        claudeIn: c > 0,
      })
    }
  }
  return out
}

// ---------------------------------------------------------------- one player's sums

export interface PickTally {
  /** picked to win (with or without a result) */
  for: number
  forRight: number
  forWrong: number
  /** picked their opponent */
  against: number
  againstRight: number
  againstWrong: number
}

const emptyTally = (): PickTally => ({ for: 0, forRight: 0, forWrong: 0, against: 0, againstRight: 0, againstWrong: 0 })

export interface StatBest {
  /** tenths for an average, else the count or checkout */
  value: number
  opp: string
  /** "Worlds Last 32" */
  where: string
}

export interface PlayerForm {
  won: number
  lost: number
  /** the mean of the typed match averages, in tenths, over `n` matches; the best one */
  avg: { mean: number; n: number; best: StatBest } | null
  /** the mean of the typed checkout percentages, in tenths */
  co: { mean: number; n: number } | null
  /** the highest checkout */
  hc: StatBest | null
  /** 180s summed over the matches they were typed for */
  t: { sum: number; n: number } | null
  /** the tournaments of each 9-darter and big fish (170), one entry each */
  nine: string[]
  fish: string[]
}

export interface BracketLine {
  id: string
  code: string
  start: string
  on: boolean
  /** "Worlds 2026 · still in, Last 16 next" */
  text: string
  /** the player won the tournament */
  won: boolean
}

export interface PlayerRecord {
  key: string
  name: string
  /** the darts nickname from an open bracket */
  nick: string | null
  /** Order of Merit place, 1–32 */
  seed: number | null
  form: PlayerForm
  her: PickTally
  /** null when Claude played none of the brackets the player is in */
  claude: PickTally | null
  brackets: BracketLine[]
  /** the matches, open ones first (soonest first), then played ones newest first */
  matches: PlayedMatch[]
}

const isPlayer = (key: string) => (n: string | null | undefined) => !!n && playerKey(n) === key

/** The player's side of a match, or null when they don't play in it. */
export const sideOf = (m: Pick<PlayedMatch, 'names'>, key: string): 0 | 1 | null => (playerKey(m.names[0]) === key ? 0 : playerKey(m.names[1]) === key ? 1 : null)

/** Adds one pick of a match the player plays to a tally (`s` the player's side). */
function count(t: PickTally, pick: 0 | 1 | null, s: 0 | 1, win: 0 | 1 | null) {
  if (pick === null) return
  if (pick === s) {
    t.for++
    if (win === s) t.forRight++
    else if (win !== null) t.forWrong++
  } else {
    t.against++
    if (win === pick) t.againstRight++
    else if (win !== null) t.againstWrong++
  }
}

/** The spelling shown: the Order of Merit's, else the one in the newest bracket. */
function displayName(p: Predict, key: string, top: TopList): string | null {
  const fromTop = top.players.find(([n]) => playerKey(n) === key)?.[0]
  if (fromTop) return fromTop
  const newest = [...p.open, ...p.kept].sort((a, b) => b.start.localeCompare(a.start))
  for (const b of newest) {
    const n = (b.names ?? []).find(isPlayer(key))
    if (n) return n.trim().replace(/\s+/g, ' ')
  }
  return null
}

/** A tournament's name with its year: "Worlds 2026". */
const edition = (code: string, start: string) => `${short(code)} ${start.slice(0, 4)}`

/** How the player did in an open bracket: "still in, Last 16 next", "out in Round 4 to Q. 93", "won Group B · out in the quarter-finals". */
function openLine(b: Bracket, key: string): { text: string; won: boolean } | null {
  const slots = b.names.flatMap((n, s) => (n && playerKey(n) === key ? [s] : []))
  if (!slots.length) return null
  const slot = slots[0]
  const labels = bracketRoundLabels(b)
  const lower = (l: string) => (/^(Last|Round)/.test(l) ? l : `the ${l.toLowerCase()}`)
  const parts: string[] = []
  let from = 0
  if (isRounds(b) && b.code === SLAM) {
    const g = Math.floor(slot / 3)
    const real = groupSettled(b, g)
    // the knock-out starts after the group games
    from = ROUND_MATCHES[SLAM][0]
    if (real < 0) return { text: `still in, ${groupLabel(g)}`, won: false }
    if (real !== slot) return { text: `out in the groups (${groupLabel(g)})`, won: false }
    parts.push(`won ${groupLabel(g)}`)
  }
  let next: number | null = null
  for (let m = from; m < matchCount(b); m++) {
    const pl = playersOf(b, m)
    const s = pl.indexOf(slot)
    if (s < 0) continue
    const w = b.res[m]
    if (w < 0) {
      if (next === null) next = m
      continue
    }
    if (w !== slot) {
      const opp = pl[1 - s]
      parts.push(`out in ${lower(labels[roundOf(b, m).r])}${opp >= 0 && b.names[opp] ? ` to ${shortName(b.names[opp])}` : ''}`)
      return { text: parts.join(' · '), won: false }
    }
    if (m === matchCount(b) - 1) {
      parts.push('won it')
      return { text: parts.join(' · '), won: true }
    }
  }
  if (next !== null) parts.push(`still in, ${labels[roundOf(b, next).r]} next`)
  else if (b.code === UK && isRounds(b) && joinsIn(slot) > 0 && !playersOfAny(b, slot)) parts.push(`still in, joins in ${labels[joinsIn(slot)]}`)
  else parts.push('still in')
  return { text: parts.join(' · '), won: false }
}

const playersOfAny = (b: Bracket, slot: number) => {
  for (let m = 0; m < matchCount(b); m++) if (playersOf(b, m).includes(slot)) return true
  return false
}

/** How the player did in a past bracket's last 16: "reached the semi-finals", "won it"; null when they didn't reach it. */
function keptLine(k: KeptBracket, key: string): { text: string; won: boolean } | null {
  if (!k.names || !k.res) return null
  const slot = k.names.findIndex((n) => n && playerKey(n) === key)
  if (slot < 0) return null
  const tree = { size: k.size, names: k.names, res: k.res }
  const labels = roundLabels(k.size)
  let reached = 0
  for (let m = 0; m < k.size - 1; m++) {
    if (!playersOf(tree, m).includes(slot)) continue
    const r = roundOf(k.size, m).r
    reached = r
    if (m === k.size - 2 && k.res[m] === slot) return { text: 'won it', won: true }
  }
  const l = labels[reached]
  return { text: `reached the ${/^Last/.test(l) ? l : l.toLowerCase()}`, won: false }
}

/** Everything a player's page shows; null when the name is in none of her brackets. */
export function playerRecord(p: Predict, name: string, top: TopList = TOP32): PlayerRecord | null {
  if (isPlaceholder(name)) return null
  const key = playerKey(name)
  const shown = displayName(p, key, top)
  if (!key || !shown) return null
  const matches = allMatches(p).flatMap((m) => {
    const s = sideOf(m, key)
    return s === null ? [] : [{ m, s }]
  })
  const inBrackets = new Set<string>([...p.open.filter((b) => b.names.some(isPlayer(key))).map((b) => `${b.code}:${b.start}`), ...p.kept.filter((k) => (k.names ?? []).some(isPlayer(key))).map((k) => `${k.code}:${k.start}`)])
  if (!inBrackets.size) return null

  const form: PlayerForm = { won: 0, lost: 0, avg: null, co: null, hc: null, t: null, nine: [], fish: [] }
  const her = emptyTally()
  const claude = emptyTally()
  let claudeIn = false
  let avgSum = 0
  let coSum = 0
  for (const { m, s } of matches) {
    if (m.win !== null) {
      if (m.win === s) form.won++
      else form.lost++
    }
    count(her, m.her, s, m.win)
    if (m.claudeIn) {
      claudeIn = true
      count(claude, m.claude, s, m.win)
    }
    if (!m.stats) continue
    const opp = shortName(m.names[1 - s])
    const where = `${short(m.code)} ${m.label}`
    const avg = m.stats.avg[s]
    if (avg !== null) {
      avgSum += avg
      const n = (form.avg?.n ?? 0) + 1
      const best = !form.avg || avg > form.avg.best.value ? { value: avg, opp, where } : form.avg.best
      form.avg = { mean: 0, n, best }
    }
    const co = m.stats.co[s]
    if (co !== null) {
      coSum += co
      form.co = { mean: 0, n: (form.co?.n ?? 0) + 1 }
    }
    const hc = m.stats.hc[s]
    if (hc !== null && (!form.hc || hc > form.hc.value)) form.hc = { value: hc, opp, where: short(m.code) }
    const t = m.stats.t[s]
    if (t !== null) form.t = { sum: (form.t?.sum ?? 0) + t, n: (form.t?.n ?? 0) + 1 }
  }
  if (form.avg) form.avg.mean = Math.round(avgSum / form.avg.n)
  if (form.co) form.co.mean = Math.round(coSum / form.co.n)

  // the Grand Slam's group winners: each a pick for the one picked
  for (const g of allGroups(p)) {
    if (!g.names.some(isPlayer(key))) continue
    const add = (t: PickTally, pick: string | null) => {
      if (!pick || playerKey(pick) !== key) return
      t.for++
      if (g.real) {
        if (playerKey(g.real) === key) t.forRight++
        else t.forWrong++
      }
    }
    add(her, g.her)
    if (g.claudeIn) {
      claudeIn = true
      add(claude, g.claude)
    }
  }

  // 9-darters and big fishes (open brackets, from the last 32 on in the UK Open and the Grand Slam)
  let nick: string | null = null
  for (const b of [...p.open].sort((a, c) => c.start.localeCompare(a.start))) {
    const slot = b.names.findIndex((n) => n && playerKey(n) === key)
    if (slot < 0) continue
    nick ??= nicknameOf(b, slot)
    for (const x of b.nine ?? []) if (x[0] === slot) form.nine.push(short(b.code))
    for (const x of b.fish ?? []) if (x[0] === slot) form.fish.push(short(b.code))
  }

  const brackets: BracketLine[] = [
    ...p.open.flatMap((b) => {
      const l = openLine(b, key)
      return l ? [{ id: `${b.code}:${b.start}`, code: b.code, start: b.start, on: true, text: `${edition(b.code, b.start)} · ${l.text}`, won: l.won }] : []
    }),
    ...p.kept.flatMap((k) => {
      const l = keptLine(k, key)
      return l ? [{ id: `${k.code}:${k.start}`, code: k.code, start: k.start, on: false, text: `${edition(k.code, k.start)} · ${l.text}`, won: l.won }] : []
    }),
  ].sort((a, b) => b.start.localeCompare(a.start))

  const open = matches.filter(({ m }) => m.win === null).map(({ m }) => m)
  const played = matches.filter(({ m }) => m.win !== null).map(({ m }) => m)
  open.sort((a, b) => (a.day ?? '9999').localeCompare(b.day ?? '9999') || a.start.localeCompare(b.start) || a.m - b.m)
  played.sort((a, b) => b.start.localeCompare(a.start) || b.m - a.m)

  return {
    key,
    name: shown,
    nick,
    seed: top32Seed(shown, top),
    form,
    her,
    claude: claudeIn ? claude : null,
    brackets,
    matches: [...open, ...played],
  }
}

// ---------------------------------------------------------------- everyone, for the Players tab

export interface PlayerRow {
  key: string
  name: string
  seed: number | null
  /** her brackets the player is in */
  tournaments: number
  /** her picks for the player, and the right ones */
  picked: number
  right: number
}

/** Everyone in her brackets, A–Z, one row per player (capitals and spaces ignored). */
export function everyone(p: Predict, top: TopList = TOP32): PlayerRow[] {
  const rows = new Map<string, PlayerRow & { ids: Set<string> }>()
  const row = (n: string) => {
    const key = playerKey(n)
    let r = rows.get(key)
    if (!r) {
      r = { key, name: n.trim().replace(/\s+/g, ' '), seed: null, tournaments: 0, picked: 0, right: 0, ids: new Set() }
      rows.set(key, r)
    }
    return r
  }
  const newest = [...p.open, ...p.kept].sort((a, b) => b.start.localeCompare(a.start))
  for (const b of newest) for (const n of b.names ?? []) if (n?.trim() && !isPlaceholder(n)) row(n).ids.add(`${b.code}:${b.start}`)
  for (const m of allMatches(p)) {
    if (m.her === null) continue
    const r = rows.get(playerKey(m.names[m.her]))
    if (!r) continue
    r.picked++
    if (m.win === m.her) r.right++
  }
  for (const g of allGroups(p)) {
    if (!g.her) continue
    const r = rows.get(playerKey(g.her))
    if (!r) continue
    r.picked++
    if (g.real && playerKey(g.real) === r.key) r.right++
  }
  return [...rows.values()]
    .map(({ ids, ...r }) => {
      const fromTop = top.players.find(([n]) => playerKey(n) === r.key)?.[0]
      const name = fromTop ?? r.name
      return { ...r, name, seed: top32Seed(name, top), tournaments: ids.size }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}

// ---------------------------------------------------------------- the texts

const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const matchesWord = (n: number) => `${n} ${n === 1 ? 'match' : 'matches'}`

/** "3 tournaments · you picked them 12 times, 9 right" */
export function rowLine(r: PlayerRow): string {
  const t = `${r.tournaments} ${r.tournaments === 1 ? 'tournament' : 'tournaments'}`
  return r.picked ? `${t} · you picked them ${times(r.picked)}, ${r.right} right` : t
}

/** "Won 9 · lost 2" */
export const wonLostText = (f: PlayerForm) => `Won ${f.won} · lost ${f.lost}`
/** "101.8 over 6 matches" */
export const avgLine = (a: NonNullable<PlayerForm['avg']>) => `${avgText(a.mean)} over ${matchesWord(a.n)}`
/** "best 112.4 v R. Cross · Worlds Last 32" */
export const bestLine = (b: StatBest) => `best ${avgText(b.value)} v ${b.opp} · ${b.where}`
export const coLine = (c: NonNullable<PlayerForm['co']>) => `${avgText(c.mean)}% over ${matchesWord(c.n)}`
export const hcLine = (h: StatBest) => `${h.value} · ${h.where}`
export const tLine = (t: NonNullable<PlayerForm['t']>) => `${t.sum} in ${matchesWord(t.n)}`

/** "1 nine-darter · Worlds", "2 big fishes · UK Open, Worlds" */
export function extrasLine(where: readonly string[], one: string, many: string): string {
  const places = [...new Set(where)].join(', ')
  return `${where.length} ${where.length === 1 ? one : many} · ${places}`
}

/** The player's form has any match stat. */
export const hasFormStats = (f: PlayerForm) => !!(f.avg || f.co || f.hc || f.t || f.nine.length || f.fish.length)

/** "You picked Littler to win 9 times: 7 right · 2 wrong" (with "· 1 to come" for picks without a result yet). */
export function forLine(t: PickTally, surname: string, who = 'You'): string {
  const open = t.for - t.forRight - t.forWrong
  const parts = [`${t.forRight} right`, `${t.forWrong} wrong`, ...(open ? [`${open} to come`] : [])]
  return `${who} picked ${surname} to win ${times(t.for)}: ${parts.join(' · ')}`
}

/** "You picked against Littler 3 times: 1 right · 1 wrong · 1 to come" (the games still to play only as "to come") */
export function againstLine(t: PickTally, surname: string): string {
  const open = t.against - t.againstRight - t.againstWrong
  const parts = [`${t.againstRight} right`, `${t.againstWrong} wrong`, ...(open ? [`${open} to come`] : [])]
  return `You picked against ${surname} ${times(t.against)}: ${parts.join(' · ')}`
}

/** "Claude: picked Littler 8 times, 6 right"; "Claude hasn't picked Littler yet." */
export function claudeLine(t: PickTally, surname: string): string {
  return t.for ? `${CLAUDE}: picked ${surname} ${times(t.for)}, ${t.forRight} right` : `${CLAUDE} hasn't picked ${surname} to win yet.`
}

/** A played match's line: "UK Open · Round 4 · beat Q. 93 · 98.6 avg · you ✓"; an open one: "Sun 20 Dec · Round 5 v M. Smith · your pick: Littler". */
export function matchParts(m: PlayedMatch, key: string): { lead: string; opp: string; verb: string; tail: string; mine: 'right' | 'wrong' | null } {
  const s = sideOf(m, key) ?? 0
  const opp = m.names[1 - s]
  const avg = m.stats?.avg[s] ?? null
  if (m.win === null) {
    const pick = m.her === null ? '' : ` · your pick: ${surnameOf(m.names[m.her])}`
    return { lead: `${short(m.code)} · ${m.label}`, verb: 'v', opp, tail: pick, mine: null }
  }
  const won = m.win === s
  const mine = m.her === null ? null : m.her === m.win ? 'right' : 'wrong'
  return { lead: `${short(m.code)} · ${m.label}`, verb: won ? 'beat' : 'lost to', opp, tail: avg !== null ? ` · ${avgText(avg)} avg` : '', mine }
}
