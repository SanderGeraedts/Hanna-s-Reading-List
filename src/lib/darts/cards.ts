import { CARDS_FROM, NONE, activeTop, bracketRoundLabels, flagOf, herRightPicks, idOf, isSeason, nicknameOf, parseBank, playersOf, roundOf, seasonOf } from './predict'
import type { Bracket, Predict } from './predict'
import { plainName, top32Seed } from './top32'
import type { TopList } from './top32'
import { cleanName } from './store'
import { tournamentOf } from './tournaments'
import { ET } from './tour'
import { byteSize } from '../extras'

/**
 * 🃏 Darts trading cards (T-0261, Hanna's grill and the Design of 24 Dec 2026): a felt name card for
 * every match of her brackets where her pick (person 0) was the real winner; one album per season
 * (1 Dec – 30 Nov) with the top 32 in numbered spots and the others on extra pages; doubles go to a
 * swap pile, 3 of them buy a missing top-32 card. Pure: the cards come from the brackets (open ones,
 * plus the cards banked when one closed, `Predict.cards`); only how many she opened and whom she
 * swapped in are saved, under `tc` in the games room (`gamesRoom.ts`).
 */

/** the top-32 spots and the cards per album page */
export const SPOTS = 32
export const PER_PAGE = 8
/** doubles a swap costs */
export const SWAP_COST = 3
/** swaps kept a season: there are only 32 spots */
export const SWAPS_MAX = 32
/** names in `w` at most this long */
export const SWAP_NAME_MAX = 30
/** seasons kept in `tc`: the current and the one before */
export const TC_SEASONS = 2
/**
 * `tc` at its most: the Design's fallback, since 2 seasons of 32 swap names (about 2.1 kB) took the
 * fullest room over its 8 kB: only the newest season keeps its swaps (32 names of 30 characters,
 * about 1.1 kB); an older album shows its swapped cards as missing.
 */
export const TC_BUDGET = 1150

// ---------------------------------------------------------------- saved: `tc` in the games room

export interface TcSeason {
  /** cards opened */
  n: number
  /** the players picked in swaps, in order */
  w: string[]
}

export interface TradingCards {
  at: number
  s: Record<string, TcSeason>
}

const isMs = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0

/** `tc` made safe: the two newest seasons, `n` a count, `w` (the newest season only) at most 32 different names of 30 characters. */
export function cleanTc(raw: unknown): TradingCards | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  const s = r.s && typeof r.s === 'object' && !Array.isArray(r.s) ? (r.s as Record<string, unknown>) : {}
  const out: TradingCards = { at: isMs(r.at) ? Math.round(r.at) : 1, s: {} }
  const seasons = Object.keys(s).filter(isSeason).sort().slice(-TC_SEASONS)
  for (const k of seasons) {
    const v = s[k] && typeof s[k] === 'object' ? (s[k] as Record<string, unknown>) : {}
    const n = Number.isInteger(v.n) && (v.n as number) >= 0 ? Math.min(v.n as number, 100_000) : 0
    const w: string[] = []
    // only the newest season keeps its swaps (TC_BUDGET)
    for (const x of Array.isArray(v.w) && k === seasons.at(-1) ? v.w : []) {
      const name = typeof x === 'string' ? cleanName(x.slice(0, SWAP_NAME_MAX)) : undefined
      if (name && w.length < SWAPS_MAX && !w.some((y) => plainName(y) === plainName(name))) w.push(name)
    }
    if (n || w.length) out.s[k] = { n, w }
  }
  // over TC_BUDGET (only with long, accented names): the older season's swaps go first, then the newest last swaps
  const keys = Object.keys(out.s).sort()
  for (const k of keys) while (byteSize(out) > TC_BUDGET && out.s[k].w.length) out.s[k].w.pop()
  return Object.keys(out.s).length ? out : undefined
}

/** Two copies: the newer `at` wins as a whole (the first at a tie). */
export function mergeTc(a: TradingCards | undefined, b: TradingCards | undefined): TradingCards | undefined {
  const ca = cleanTc(a)
  const cb = cleanTc(b)
  if (!ca) return cb
  if (!cb) return ca
  return cb.at > ca.at ? cb : ca
}

export const tcBytes = (t: TradingCards | undefined) => (t ? byteSize(t) : 0)

/** The season's saved part, or nothing opened and nothing swapped. */
export const tcSeason = (t: TradingCards | undefined, season: string): TcSeason => t?.s[season] ?? { n: 0, w: [] }

/** A season's part changed, stamped `at`. */
export function setTcSeason(t: TradingCards | undefined, season: string, next: TcSeason, at: number): TradingCards {
  return cleanTc({ at, s: { ...(t?.s ?? {}), [season]: next } }) ?? { at, s: {} }
}

// ---------------------------------------------------------------- the cards of a season

/** Where a card was earned: an open bracket's match (banked cards have none). */
export interface Won {
  bracket: string
  label: string
}

/** One card earned. */
export interface Earned {
  /** the player, the same for "Luke Littler", "luke  littler" and (in the top 32) "Littler" */
  key: string
  name: string
  won?: Won
}

/** The player's key: his top-32 name when he is in it, else his name, both plain. */
export function cardKey(name: string, top: TopList): string {
  const seed = top32Seed(name, top)
  return plainName(seed ? top.players[seed - 1][0] : name)
}

const seasonBrackets = (p: Predict, season: string) =>
  p.open.filter((b) => b.start >= CARDS_FROM && seasonOf(b.start) === season).sort((a, b) => a.start.localeCompare(b.start) || idOf(a).localeCompare(idOf(b)))

function matchLabel(b: Bracket, m: number): string {
  const event = tournamentOf(b.code)?.short ?? (b.code === ET ? 'European Tour' : 'Players Championship')
  const round = bracketRoundLabels(b)[roundOf(b, m).r] ?? ''
  const loser = playersOf(b, m).find((s) => s !== b.res[m] && s !== NONE)
  return [event, round, loser !== undefined && b.names[loser] ? `beat ${b.names[loser]}` : ''].filter(Boolean).join(' · ')
}

/** Her cards of a season in pack order: banked ones first, then the open brackets by start, matches in playing order. */
export function seasonCards(p: Predict, season: string): Earned[] {
  const top = activeTop(p)
  const out: Earned[] = []
  for (const c of parseBank(p.cards?.[season])) for (let i = 0; i < c.count; i++) out.push({ key: cardKey(c.name, top), name: c.name })
  for (const b of seasonBrackets(p, season))
    for (const m of herRightPicks(b)) {
      const name = b.names[b.res[m]]
      out.push({ key: cardKey(name, top), name, won: { bracket: idOf(b), label: matchLabel(b, m) } })
    }
  return out
}

/** The seasons with an album, newest first: the current one always, then any with cards. */
export function seasonsOf(p: Predict, today: string): string[] {
  const now = seasonOf(today < CARDS_FROM ? CARDS_FROM : today)
  const all = new Set([now, ...Object.keys(p.cards ?? {}), ...p.open.filter((b) => b.start >= CARDS_FROM).map((b) => seasonOf(b.start))])
  return [...all].filter((s) => s <= now).sort().reverse()
}

// ---------------------------------------------------------------- the album

export interface Owned {
  key: string
  /** as written in the newest bracket he is in */
  name: string
  nick: string | null
  country: string | null
  /** his top-32 spot, or null on the extra pages */
  seed: number | null
  /** cards of him opened this season */
  earned: number
  /** picked in a swap */
  swapped: boolean
  /** the matches of open brackets his cards came from ("Worlds · Last 64 · beat Ricky Evans") */
  wins: string[]
}

export interface Spot {
  seed: number
  /** the top-32 list's name and country, for an empty spot */
  name: string
  country: string | null
  card: Owned | null
}

export interface Album {
  season: string
  spots: Spot[]
  /** players outside the top 32, by surname */
  extras: Owned[]
  /** the swap pile */
  doubles: number
  /** cards opened (at most all of them) */
  opened: number
  /** the unopened cards, in order */
  pack: Earned[]
  all: Earned[]
}

const surname = (n: string) => plainName(n).split(' ').at(-1) ?? ''

/** Each player's name and nickname as in the newest bracket he is in, else as banked. */
function namesOf(p: Predict, top: TopList): Map<string, { name: string; nick: string | null }> {
  const out = new Map<string, { name: string; nick: string | null }>()
  for (const c of Object.entries(p.cards ?? {}).sort(([a], [b]) => a.localeCompare(b)).flatMap(([, t]) => parseBank(t))) {
    const k = cardKey(c.name, top)
    out.set(k, { name: c.name, nick: c.nick ?? out.get(k)?.nick ?? null })
  }
  for (const b of [...p.open].sort((x, y) => x.start.localeCompare(y.start)))
    b.names.forEach((name, slot) => {
      if (!name) return
      const k = cardKey(name, top)
      out.set(k, { name, nick: nicknameOf(b, slot) ?? out.get(k)?.nick ?? null })
    })
  return out
}

/** The album of a season: her opened cards and swaps in the top-32 spots and on the extra pages, the pile and the pack. */
export function albumOf(p: Predict, season: string, saved: TcSeason): Album {
  const top = activeTop(p)
  const all = seasonCards(p, season)
  const opened = Math.min(saved.n, all.length)
  const names = namesOf(p, top)
  const owned = new Map<string, Owned>()
  const own = (key: string, written: string) => {
    let o = owned.get(key)
    if (!o) {
      const seed = top32Seed(key, top)
      const known = names.get(key)
      const name = seed && !known ? top.players[seed - 1][0] : (known?.name ?? written)
      o = { key, name, nick: known?.nick ?? null, country: flagOf(p, name), seed, earned: 0, swapped: false, wins: [] }
      owned.set(key, o)
    }
    return o
  }
  for (const w of saved.w) own(cardKey(w, top), w).swapped = true
  let extra = 0
  for (const c of all.slice(0, opened)) {
    const o = own(c.key, c.name)
    o.earned++
    if (c.won) o.wins.push(c.won.label)
  }
  // every card past the first of a player is a double; 3 of them paid for each swap; never below 0
  for (const o of owned.values()) extra += o.earned + (o.swapped ? 1 : 0) - 1
  const doubles = Math.max(0, extra - SWAP_COST * saved.w.length)
  const spots: Spot[] = top.players.slice(0, SPOTS).map(([name, country], i) => {
    const card = [...owned.values()].find((o) => o.seed === i + 1) ?? null
    return { seed: i + 1, name, country: flagOf(p, name) ?? country, card }
  })
  const extras = [...owned.values()].filter((o) => !o.seed).sort((a, b) => surname(a.name).localeCompare(surname(b.name)) || plainName(a.name).localeCompare(plainName(b.name)))
  return { season, spots, extras, doubles, opened, pack: all.slice(opened), all }
}

/** "14 of 32 spots · 9 on the extra pages · 4 doubles": parts with 0 left out, the spots always. */
export function albumLine(a: Album): string {
  const filled = a.spots.filter((s) => s.card).length
  return [`${filled} of ${SPOTS} spots`, a.extras.length ? `${a.extras.length} on the extra pages` : '', a.doubles ? `${a.doubles} ${a.doubles === 1 ? 'double' : 'doubles'}` : ''].filter(Boolean).join(' · ')
}

export type Tag = { kind: 'spot'; seed: number } | { kind: 'extra' } | { kind: 'double' }

/** What the next card from the pack (the album's `pack[0]`) turns out to be. */
export function nextTag(p: Predict, a: Album): Tag | null {
  const c = a.pack[0]
  if (!c) return null
  const seeded = a.spots.find((s) => s.card?.key === c.key)
  if (seeded || a.extras.some((o) => o.key === c.key)) return { kind: 'double' }
  const seed = top32Seed(c.key, activeTop(p))
  return seed ? { kind: 'spot', seed } : { kind: 'extra' }
}

export const tagText = (t: Tag) => (t.kind === 'spot' ? `New · spot #${t.seed}` : t.kind === 'extra' ? 'New · extra page' : 'Double · to the swap pile')

/** The empty top-32 spots, in spot order. */
export const missingSpots = (a: Album) => a.spots.filter((s) => !s.card)

/** The swap pile's line, whether a swap is offered, and why not (the Design's lines). */
export function swapLine(a: Album): { can: boolean; pile: string; note: string } {
  if (!a.doubles) return { can: false, pile: 'Swap pile: empty. A second card of the same player lands here.', note: '' }
  const pile = `Swap pile: ${a.doubles} ${a.doubles === 1 ? 'double' : 'doubles'}`
  if (!missingSpots(a).length) return { can: false, pile, note: 'Every top-32 spot is filled. Doubles stay on the pile.' }
  if (a.doubles < SWAP_COST) return { can: false, pile, note: `3 doubles make a swap: ${SWAP_COST - a.doubles} more to go.` }
  return { can: true, pile, note: '' }
}

/** A swap: 3 doubles for the missing top-32 player in `seed`; the same season back when it can't. */
export function swapIn(a: Album, saved: TcSeason, seed: number): TcSeason {
  const spot = a.spots[seed - 1]
  if (!spot || spot.card || a.doubles < SWAP_COST || saved.w.length >= SWAPS_MAX) return saved
  return { ...saved, w: [...saved.w, spot.name.slice(0, SWAP_NAME_MAX)] }
}

/** The details dialog's line: "Earned 3 times this season", "Swapped in", "Swapped in, earned once since". */
export function earnedLine(o: Owned): string {
  const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
  if (o.swapped) return o.earned ? `Swapped in, earned ${times(o.earned)} since` : 'Swapped in'
  return `Earned ${times(o.earned)} this season`
}

// ---------------------------------------------------------------- the card's felt

/** One muted felt per country (the Design); unknown: oat felt. Text is always dark on the cream ribbon. */
export const COUNTRY_FELT: Readonly<Record<string, string>> = {
  nl: '#d9823b',
  eng: '#b5484a',
  wal: '#4f8a5b',
  sco: '#3b4f7a',
  ie: '#3f8a7e',
  nir: '#5a7d9a',
  de: '#4a4a4f',
  be: '#c9a23f',
  pl: '#a33a4f',
  au: '#c08a3e',
  at: '#b25f5f',
  ch: '#b04848',
  fr: '#4b63a0',
  es: '#c46a3a',
  pt: '#5f8a4a',
  it: '#4f8f6a',
  cz: '#4a6aa0',
  hu: '#6e8f52',
  hr: '#5a6fa8',
  lv: '#8a3e45',
  lt: '#a8963e',
  ee: '#4f79a8',
  se: '#4c7ab0',
  dk: '#b5525a',
  no: '#9a4d55',
  fi: '#6f8fb5',
  nz: '#3d4a66',
  ca: '#b85656',
  us: '#4d5f8f',
  za: '#4d8a64',
  jp: '#c06a6a',
  ph: '#4f66a3',
  hk: '#b0505a',
  cn: '#b5503f',
  in: '#c98a45',
  tr: '#b04a4a',
  mo: '#4f8a72',
  ke: '#5a7a4a',
  ar: '#6f9cc4',
}
export const OAT_FELT = '#c8b79a'
export const feltOf = (country: string | null | undefined) => (country && COUNTRY_FELT[country]) || OAT_FELT

/** "Luke" and "Littler"; one word is a surname. */
export function nameParts(name: string): { first: string; last: string } {
  const parts = name.trim().split(/\s+/)
  if (parts.length < 2) return { first: '', last: name.trim() }
  // "Dimitri Van den Bergh", "Gian van Veen": the surname keeps its van / den / de
  const at = parts.findIndex((w, i) => i > 0 && /^(van|von|de|den|der|di|da|du|le|la|o')$/i.test(w))
  const cut = at > 0 ? at : parts.length - 1
  return { first: parts.slice(0, cut).join(' '), last: parts.slice(cut).join(' ') }
}
