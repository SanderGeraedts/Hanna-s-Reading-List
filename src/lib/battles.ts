import type { Book } from './library'
import { addDays, isDay } from './creatures/days'
import { seriesFinishDays } from './creatures/seriesEggs'
import { mondayOf } from './yourWeek'
import { byteSize } from './extras'

/**
 * ⚔️ Bookish Battles (Hanna, 14-15 December 2026, T-0228): a calm turn-based game. Her felt
 * reader-hero meets one mischievous creature a week; reading earns the skill points that make the
 * hero stronger. No timers and nothing random: the same moves always give the same fight, so she
 * can learn each creature's trick. A loss only rests the hero until tomorrow; nothing is lost.
 *
 * Saved in the `games` field under `bb` (D-0136) with the room's other games, or on this device
 * only while the server doesn't keep that field. At most BATTLES_BUDGET bytes.
 */

/** the welcome gift for her past reading: enough for two or three upgrades (grill, 15 Dec 2026) */
export const GIFT = 9
export const POINTS = { day: 1, finish: 3, series: 10 } as const
export const SEASON = 20
export const MAX_LEVEL = 5
/** a fight's three lines at their most (emoji: 4 bytes) included: 1,187 bytes at most on 17 Dec 2026 */
export const BATTLES_BUDGET = 1280

export const BRANCHES = [
  { id: 'atk', name: 'Bookmark sword', what: 'Attack', icon: '🔖' },
  { id: 'def', name: 'Hardcover shield', what: 'Defence', icon: '📕' },
  { id: 'mag', name: 'Quill wand', what: 'Magic', icon: '🪶' },
  { id: 'heal', name: 'Teapot', what: 'Healing', icon: '🫖' },
] as const

export const OUTFITS = [
  { id: 'cloak', name: 'Knitted cloak', blurb: '+6 health', cost: 8 },
  { id: 'glasses', name: 'Reading-glasses helmet', blurb: '+1 defence', cost: 8 },
  { id: 'slippers', name: 'Slipper boots', blurb: '+4 health', cost: 8 },
] as const

/** the outfit piece each boss leaves behind when befriended (+3 health each) */
export const BOSS_PIECES = ['Paper crown', 'Moth-wing cape', 'Bookend scarf', 'Kraken ribbon'] as const

/** what a level costs: 3 for the first, 6 for the second ... 15 for the fifth */
export const levelCost = (level: number) => 3 * level

export type Trick = 'sneeze' | 'blind' | 'nibble' | 'slam'
export type Shape = 'bunny' | 'goblin' | 'moth' | 'golem' | 'critter'

export interface Foe {
  name: string
  shape: Shape
  colour: string
  trick: Trick
  /** a boss's trick from halfway (two phases) */
  trick2?: Trick
  boss?: boolean
  line: string
}

/** Season one: twenty creatures, a boss every fifth. Her 20 creature friends stay friends; these are wild ones. */
export const FOES: readonly Foe[] = [
  { name: 'Dust bunny', shape: 'bunny', colour: '#b9ad9c', trick: 'sneeze', line: 'Achoo-proof? We shall see!' },
  { name: 'Ink goblin', shape: 'goblin', colour: '#6c7a8c', trick: 'blind', line: 'Splotch! I love a clean page.' },
  { name: 'Page-eating moth', shape: 'moth', colour: '#c2a98a', trick: 'nibble', line: 'Your spells smell delicious.' },
  { name: 'Grumpy bookend golem', shape: 'golem', colour: '#8f8378', trick: 'slam', line: 'Hmph. Books belong in rows.' },
  { name: 'Grand Dust Dragon', shape: 'bunny', colour: '#a49886', trick: 'sneeze', trick2: 'slam', boss: true, line: 'Nobody has dusted this attic in years.' },
  { name: 'Dog-ear gremlin', shape: 'goblin', colour: '#9a8a6e', trick: 'blind', line: 'Every corner folded, just for you.' },
  { name: 'Paperclip crab', shape: 'critter', colour: '#9aa3a8', trick: 'slam', line: 'Clack clack, pages stuck together!' },
  { name: 'Spine-cracker beetle', shape: 'critter', colour: '#6f6a5a', trick: 'nibble', line: 'Crack! Hear that lovely sound?' },
  { name: 'Overdue owl', shape: 'moth', colour: '#a08770', trick: 'sneeze', line: 'Hoo! That book was due last Tuesday.' },
  { name: 'Moth Queen', shape: 'moth', colour: '#b49a9e', trick: 'nibble', trick2: 'blind', boss: true, line: 'My children are hungry for stories.' },
  { name: 'Typo sprite', shape: 'goblin', colour: '#8c9a7e', trick: 'blind', line: 'Teh end. Hee hee.' },
  { name: 'Dust-jacket ghost', shape: 'bunny', colour: '#c9c2b6', trick: 'sneeze', line: 'Ooooh, so many naked books.' },
  { name: 'Bookworm', shape: 'critter', colour: '#a5b08a', trick: 'nibble', line: 'Just one more chapter. To eat.' },
  { name: 'Glue slug', shape: 'critter', colour: '#9fae9a', trick: 'slam', line: 'Sticky hugs for everyone!' },
  { name: 'Bookend Colossus', shape: 'golem', colour: '#7d7268', trick: 'slam', trick2: 'sneeze', boss: true, line: 'I hold up the whole library.' },
  { name: 'Spoiler magpie', shape: 'moth', colour: '#7c8794', trick: 'nibble', line: 'Shall I tell you how it ends?' },
  { name: 'Damp-page toad', shape: 'critter', colour: '#8a9a78', trick: 'blind', line: 'Ribbit. Everything is wavy now.' },
  { name: 'Cobweb spider', shape: 'goblin', colour: '#857c86', trick: 'sneeze', line: 'I decorated the top shelf.' },
  { name: 'Footnote fox', shape: 'bunny', colour: '#b98a68', trick: 'slam', line: 'See page 412, small print.' },
  { name: 'Ink Kraken', shape: 'golem', colour: '#5f6e80', trick: 'blind', trick2: 'nibble', boss: true, line: 'The last chapter is mine.' },
]

export interface FoeStats extends Foe {
  index: number
  hp: number
  atk: number
}

export function foeAt(index: number): FoeStats {
  const f = FOES[Math.max(0, Math.min(FOES.length - 1, index))]
  const i = FOES.indexOf(f)
  const hp = Math.round((28 + 5 * i) * (f.boss ? 1.3 : 1))
  const atk = 4 + i + (f.boss ? 1 : 0)
  return { ...f, index: i, hp, atk }
}

/* ---- the saved state ------------------------------------------------------------------------- */

/** effects in a fight, as bits */
export const FX = {
  /** the hero sneezes through her next turn */
  sneezed: 1,
  /** her next attack misses */
  blind: 2,
  /** her next spell fizzles */
  nibbled: 4,
  /** the creature's next action goes wrong */
  confused: 8,
  /** the creature skips its next action */
  stunned: 16,
  /** the creature will use its trick next */
  warn: 32,
  /** Plot twist needs a turn to recharge */
  twisted: 64,
  /** a boss has reached its second phase */
  phase2: 128,
} as const

/** used once per fight, as bits */
export const USED = { tea: 1, helper: 2, cliff: 4 } as const

export interface Fight {
  /** hero's health */
  h: number
  /** creature's health */
  c: number
  /** creature actions so far */
  t: number
  e: number
  u: number
  /** the last lines of the fight, newest last */
  l: string[]
}

export interface Battles {
  /** ms of the last change: the newest copy wins */
  at: number
  /** the day she began: reading from then on earns points */
  st: string
  /** her hero's look: hair, skin, favourite colour */
  h: [number, number, number]
  /** levels of sword, shield, quill, teapot */
  lv: [number, number, number, number]
  /** outfits bought, as bits (OUTFITS order) */
  o: number
  /** the Monday of the week she last reset the tree for free */
  rs?: string
  /** creatures befriended */
  n: number
  /** the day the current creature arrived (or arrives) */
  w: string
  /** a loss on this day: the hero rests until the next */
  r?: string
  f?: Fight
  /** the day each creature was befriended (calendar stamps) */
  wd: string[]
  /** she has seen the hint that defending blows a trick away */
  hi?: 1
}

export const HAIRS = ['Short', 'Bob', 'Long', 'Bun', 'Curls'] as const
export const SKINS = ['#f1d3bd', '#e2b594', '#c98f69', '#a36c4a', '#7a4f36', '#5a3a28'] as const
export const COLOURS = ['#b97c86', '#8e9fb5', '#8fa27c', '#c9a65e', '#a28bb8', '#c48a5e', '#6f8f8c', '#9c6f6a'] as const

export function newBattles(today: string, look: [number, number, number], at = Date.now()): Battles {
  return { at, st: today, h: look, lv: [0, 0, 0, 0], o: 0, n: 0, w: today, wd: [] }
}

const isInt = (x: unknown, min: number, max: number): x is number => Number.isInteger(x) && (x as number) >= min && (x as number) <= max
const MAX_LINE = 120

function cleanFight(raw: unknown): Fight | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const f = raw as Record<string, unknown>
  if (!isInt(f.h, 1, 999) || !isInt(f.c, 1, 9999) || !isInt(f.t, 0, 999) || !isInt(f.e, 0, 255) || !isInt(f.u, 0, 7)) return undefined
  const l = Array.isArray(f.l) ? f.l.filter((x): x is string => typeof x === 'string').map((x) => x.slice(0, MAX_LINE)).slice(-3) : []
  return { h: f.h, c: f.c, t: f.t, e: f.e, u: f.u, l }
}

/** A saved copy made safe, or undefined. */
export function cleanBattles(raw: unknown): Battles | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const b = raw as Record<string, unknown>
  if (!isInt(b.at, 0, Number.MAX_SAFE_INTEGER) || !isDay(b.st) || !isDay(b.w) || !isInt(b.n, 0, SEASON)) return undefined
  const h = Array.isArray(b.h) ? b.h : []
  const look: [number, number, number] = [isInt(h[0], 0, HAIRS.length - 1) ? h[0] : 0, isInt(h[1], 0, SKINS.length - 1) ? h[1] : 0, isInt(h[2], 0, COLOURS.length - 1) ? h[2] : 0]
  const lvRaw = Array.isArray(b.lv) ? b.lv : []
  const lv = [0, 1, 2, 3].map((i) => (isInt(lvRaw[i], 0, MAX_LEVEL) ? lvRaw[i] : 0)) as Battles['lv']
  const out: Battles = { at: b.at, st: b.st, h: look, lv, o: isInt(b.o, 0, 7) ? b.o : 0, n: b.n, w: b.w, wd: Array.isArray(b.wd) ? b.wd.filter(isDay).slice(0, SEASON) : [] }
  if (isDay(b.rs)) out.rs = b.rs
  if (isDay(b.r)) out.r = b.r
  const f = b.n < SEASON ? cleanFight(b.f) : undefined
  if (f) out.f = f
  if (b.hi === 1) out.hi = 1
  return out
}

/** The newer copy wins as a whole (a fight is one thing; never two halves of two fights). At a tie the first. */
export function mergeBattles(a: Battles | undefined, b: Battles | undefined): Battles | undefined {
  if (!a) return b
  if (!b) return a
  return b.at > a.at ? b : a
}

export const battlesBytes = (b: Battles | undefined) => (b ? byteSize(b) : 0)

/* ---- points ---------------------------------------------------------------------------------- */

/** Points earned: the gift, plus reading days, finished books and finished series from her start day on. */
export function pointsEarned(books: readonly Book[], days: Iterable<string>, start: string): number {
  let p = GIFT
  for (const d of days) if (d >= start) p += POINTS.day
  for (const b of books) for (const d of b.finished ?? []) if (d >= start) p += POINTS.finish
  for (const d of seriesFinishDays(books as Book[])) if (d >= start) p += POINTS.series
  return p
}

export function pointsSpent(b: Pick<Battles, 'lv' | 'o'>): number {
  let p = 0
  for (const l of b.lv) for (let k = 1; k <= l; k++) p += levelCost(k)
  OUTFITS.forEach((o, i) => {
    if (b.o & (1 << i)) p += o.cost
  })
  return p
}

export const has = (b: Pick<Battles, 'o'>, outfit: (typeof OUTFITS)[number]['id']) => !!(b.o & (1 << OUTFITS.findIndex((o) => o.id === outfit)))

/** One level more on a branch, if the points allow it (and not during a fight). */
export function levelUp(b: Battles, branch: number, earned: number, at = Date.now()): Battles {
  if (b.f || b.lv[branch] >= MAX_LEVEL) return b
  if (pointsSpent(b) + levelCost(b.lv[branch] + 1) > earned) return b
  const lv = [...b.lv] as Battles['lv']
  lv[branch]++
  return { ...b, lv, at }
}

export function buyOutfit(b: Battles, i: number, earned: number, at = Date.now()): Battles {
  if (b.f || b.o & (1 << i) || !OUTFITS[i]) return b
  if (pointsSpent(b) + OUTFITS[i].cost > earned) return b
  return { ...b, o: b.o | (1 << i), at }
}

/** The free reset: once a week, every point back (not during a fight). */
export const canReset = (b: Battles, today: string) => !b.f && b.rs !== mondayOf(today) && pointsSpent(b) > 0

export function resetTree(b: Battles, today: string, at = Date.now()): Battles {
  if (!canReset(b, today)) return b
  return { ...b, lv: [0, 0, 0, 0], o: 0, rs: mondayOf(today), at }
}

/* ---- the hero -------------------------------------------------------------------------------- */

export interface Hero {
  hp: number
  atk: number
  def: number
  spell: number
  tea: number
  helper: number
  twist: boolean
  cliff: boolean
  pieces: number
}

/** boss pieces she has: one per befriended boss */
export const piecesOf = (n: number) => FOES.slice(0, n).filter((f) => f.boss).length

export function heroOf(b: Pick<Battles, 'lv' | 'o' | 'n'>): Hero {
  const [a, d, m, h] = b.lv
  const pieces = piecesOf(b.n)
  return {
    hp: 30 + (b.o & 1 ? 6 : 0) + (b.o & 4 ? 4 : 0) + 3 * pieces + 2 * d,
    atk: 5 + 3 * a,
    def: 2 * d + (b.o & 2 ? 1 : 0),
    spell: 3 + 3 * m,
    tea: h >= 1 ? 8 + 4 * h : 0,
    helper: h >= 2 ? 6 + 2 * h : 0,
    twist: m >= 1,
    cliff: m >= 3,
    pieces,
  }
}

/* ---- pace -------------------------------------------------------------------------------------- */

/** When the next creature comes after one is befriended: at once after its own week ended, else on Monday. */
export function nextArrival(arrived: string, beaten: string): string {
  const nextMonday = addDays(mondayOf(arrived), 7)
  return beaten >= nextMonday ? beaten : nextMonday
}

export type Phase = 'fight' | 'ready' | 'resting' | 'waiting' | 'season'

export function phaseOf(b: Battles, today: string): Phase {
  if (b.n >= SEASON) return 'season'
  if (b.f) return 'fight'
  if (b.r && today <= b.r) return 'resting'
  if (today < b.w) return 'waiting'
  return 'ready'
}

/* ---- the fight ------------------------------------------------------------------------------- */

export type Move = 'attack' | 'defend' | 'twist' | 'cliff' | 'tea' | 'helper'

const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
const the = (f: Foe) => (f.boss ? `the ${f.name}` : `the ${lc(f.name)}`)
const The = (f: Foe) => (f.boss ? `The ${f.name}` : `The ${lc(f.name)}`)

const WARN_LINE: Record<Trick, string> = {
  sneeze: 'is fluffing up a cloud of dust…',
  blind: 'is filling its cheeks with ink…',
  nibble: 'is eyeing your quill hungrily…',
  slam: 'is winding up a big slam…',
}

export function startFight(b: Battles, today: string, at = Date.now()): Battles {
  if (phaseOf(b, today) !== 'ready') return b
  const foe = foeAt(b.n)
  return { ...b, f: { h: heroOf(b).hp, c: foe.hp, t: 0, e: 0, u: 0, l: [`${The(foe)} appears. “${foe.line}”`] }, at }
}

/** Why a move can't be used now, or null. */
export function blocked(b: Battles, move: Move): string | null {
  const f = b.f
  if (!f) return 'no fight'
  const hero = heroOf(b)
  if (move === 'twist') {
    if (!hero.twist) return 'Quill level 1'
    if (f.e & FX.twisted) return 'recharging'
  }
  if (move === 'cliff') {
    if (!hero.cliff) return 'Quill level 3'
    if (f.u & USED.cliff) return 'once per fight'
  }
  if (move === 'tea') {
    if (!hero.tea) return 'Teapot level 1'
    if (f.u & USED.tea) return 'once per fight'
  }
  if (move === 'helper') {
    if (!hero.helper) return 'Teapot level 2'
    if (f.u & USED.helper) return 'once per fight'
  }
  return null
}

export interface TurnResult {
  b: Battles
  /** what happened, in order */
  lines: string[]
  outcome?: 'won' | 'lost'
}

/** One turn: her move, then the creature's answer. Nothing random. */
export function playTurn(b: Battles, move: Move, today: string, at = Date.now()): TurnResult {
  if (!b.f || (blocked(b, move) && !(b.f.e & FX.sneezed))) return { b, lines: [] }
  const foe = foeAt(b.n)
  const hero = heroOf(b)
  let { h, c, t, e, u } = b.f
  const lines: string[] = []
  let defending = false
  const wasTwisted = e & FX.twisted
  e &= ~FX.twisted

  // her move
  if (e & FX.sneezed) {
    e &= ~FX.sneezed
    lines.push('Achoo! You sneeze and your turn passes.')
  } else if (move === 'attack') {
    if (e & FX.blind) {
      e &= ~FX.blind
      lines.push('Ink in your eyes: your sword swishes past.')
    } else {
      c -= hero.atk
      lines.push(`Your bookmark sword hits for ${hero.atk}.`)
    }
  } else if (move === 'defend') {
    defending = true
    lines.push('You raise your hardcover shield.')
  } else if (move === 'twist' || move === 'cliff') {
    if (move === 'cliff') u |= USED.cliff
    if (move === 'twist' && !wasTwisted) e |= FX.twisted
    if (e & FX.nibbled) {
      e &= ~FX.nibbled
      lines.push('Your spell was nibbled away: only crumbs come out.')
    } else if (move === 'twist') {
      c -= hero.spell
      e |= FX.confused
      lines.push(`Plot twist! ${hero.spell} damage, and ${the(foe)} is confused.`)
    } else {
      c -= hero.spell + 2
      e |= FX.stunned
      lines.push(`Cliffhanger! ${hero.spell + 2} damage, and ${the(foe)} is left hanging.`)
    }
  } else if (move === 'tea') {
    u |= USED.tea
    const was = h
    h = Math.min(hero.hp, h + hero.tea)
    lines.push(`Tea and biscuits: you feel ${h - was} better.`)
  } else if (move === 'helper') {
    u |= USED.helper
    c -= hero.helper
    e |= FX.stunned
    lines.push(`Your dog bounds in: ${hero.helper} damage, and ${the(foe)} is busy being sniffed.`)
  }

  if (c <= 0) return won(b, foe, lines, today, at)

  // a boss's second phase
  if (foe.trick2 && !(e & FX.phase2) && c <= foe.hp / 2) {
    e |= FX.phase2
    lines.push(`${The(foe)} shakes itself: “Now I'm cross!” Its trick has changed.`)
  }
  const trick = foe.trick2 && e & FX.phase2 ? foe.trick2 : foe.trick
  const hit = (k: number) => {
    const d = Math.max(1, k * foe.atk - hero.def)
    return defending ? Math.ceil(d / 2) : d
  }

  // the creature's answer
  if (e & FX.stunned) {
    e &= ~FX.stunned
    lines.push(`${The(foe)} skips its turn.`)
  } else if (e & FX.confused) {
    e &= ~(FX.confused | FX.warn)
    lines.push(`${The(foe)} is so confused it argues with its own shadow.`)
    t++
  } else if (e & FX.warn) {
    e &= ~FX.warn
    if (defending) lines.push(`${The(foe)} tries its trick, but your shield blows it away.`)
    else if (trick === 'slam') {
      const d = hit(2)
      h -= d
      lines.push(`SLAM! ${The(foe)} hits for ${d}.`)
    } else {
      const d = trick === 'sneeze' ? 0 : hit(1)
      h -= d
      if (trick === 'sneeze') e |= FX.sneezed
      if (trick === 'blind') e |= FX.blind
      if (trick === 'nibble') e |= FX.nibbled
      const what = { sneeze: 'A cloud of dust: you will sneeze through your next turn.', blind: `A splash of ink (${d}): your next attack will miss.`, nibble: `A nibble (${d}): your next spell will fizzle.` }[trick]
      lines.push(what)
    }
    t++
  } else {
    const d = hit(1)
    h -= d
    lines.push(`${The(foe)} ${defending ? 'bumps your shield' : 'hits'} for ${d}.`)
    t++
    if (t % 3 === 2) {
      e |= FX.warn
      lines.push(`${The(foe)} ${WARN_LINE[trick]}`)
    }
  }

  if (h <= 0) {
    const { f: _f, ...rest } = b
    return { b: { ...rest, r: today, at }, lines: [...lines, 'You are worn out and go home for a rest. Try again tomorrow: nothing is lost.'], outcome: 'lost' }
  }
  const l = [...b.f.l, ...lines].slice(-3).map((x) => x.slice(0, MAX_LINE))
  return { b: { ...b, f: { h, c, t, e, u, l }, at }, lines }
}

function won(b: Battles, foe: FoeStats, lines: string[], today: string, at: number): TurnResult {
  const { f: _f, r: _r, ...rest } = b
  const n = b.n + 1
  const line = foe.boss ? `${The(foe)} gives in and becomes your friend. It leaves you a ${BOSS_PIECES[piecesOf(n) - 1]}!` : `${The(foe)} gives in and becomes your friend!`
  return { b: { ...rest, n, w: nextArrival(b.w, today), wd: [...b.wd, today].slice(0, SEASON), at }, lines: [...lines, line], outcome: 'won' }
}

/** her name for a creature in a sentence */
export const foeName = (f: Foe) => the(f)
export const FoeName = (f: Foe) => The(f)
