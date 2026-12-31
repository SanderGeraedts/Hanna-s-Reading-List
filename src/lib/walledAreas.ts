import { byteSize } from './extras'
import { CELLS, EMPTY_GRID, PACKET_SIZE, cleanGarden, isCode, isTop, mergeOf, nameOf, packetItems, readPlaced } from './walledGarden'
import type { Code, Garden, Packet } from './walledGarden'

/**
 * The walled garden with four areas, and twins that grow further (T-0301, D-0173): what is saved, under `wg` in the
 * account's `games` field, and how two copies come together.
 *
 * Every placed thing is a record of its own with its own stamp, and copies are only ever added up, so a phone, a computer
 * and an older version of the app can't undo each other's work. A thing can appear twice, it never disappears. The old
 * `garden` key (walledGarden.ts, whose rules stand for the older versions) is only ever read: `fromOld`.
 */

export type AreaId = 'w' | 'o' | 'p' | 'm'
/** In the order their gates open. Never give a letter another area. */
export const AREAS: readonly { id: AreaId; name: string; where: string }[] = [
  { id: 'w', name: 'Walled garden', where: 'in the walled garden' },
  { id: 'o', name: 'Orchard', where: 'in the orchard' },
  { id: 'p', name: 'Pond', where: 'at the pond' },
  { id: 'm', name: 'Meadow', where: 'in the meadow' },
]
export const areaOf = (id: AreaId) => AREAS.find((a) => a.id === id)!

/** The next gate opens once this many things stand in the newest area. */
export const GATE = 15
/** At most this many things in an area when she places or moves one. */
export const MAX_AREA = 60
/** No placing above this many bytes; the server refuses a garden above the second. */
export const PLACE_BUDGET = 16_000
export const WALLED_BUDGET = 20_000

/** What two finished things grow into. Never give a code another thing. */
export const GROWN: Readonly<Record<Code, { code: Code; name: string }>> = {
  b1: { code: 'b2', name: 'bee house' },
  e2: { code: 'e3', name: 'chicken coop' },
  s4: { code: 's5', name: 'pond with ducks' },
  t4: { code: 't5', name: 'tree house' },
  f5: { code: 'f6', name: 'rose pergola' },
}
const GROWN_NAMES = new Map(Object.values(GROWN).map((g) => [g.code, g.name]))
export const GROWN_CODES: readonly Code[] = [...GROWN_NAMES.keys()]
export const grownOf = (code: Code) => (Object.hasOwn(GROWN, code) ? GROWN[code] : null)
/** A thing's name, on the board or in the garden. */
export const thingName = (code: Code) => GROWN_NAMES.get(code) ?? nameOf(code)

export interface Board {
  /** 1 once a version with areas changed it, 0 while it is as it came from the old key */
  n: 0 | 1
  /** packets opened, oldest first */
  o: number
  /** the moment of its last change (ms) */
  s: number
  /** two characters a cell, as in the old key */
  g: string
}
export interface Walled {
  /** how many areas are open; only ever goes up */
  a: number
  b: Board
  /** the placed things by id: `<stamp>.<code><area><x><y>`, with `o` before the stamp when it came from the old key */
  t: Record<string, string>
}
export const newWalled = (): Walled => ({ a: 1, b: { n: 0, o: 0, s: 0, g: EMPTY_GRID }, t: {} })

/* ---- a record ------------------------------------------------------------------------------- */

const STAMP = 8
const MAX_STAMP = 36 ** STAMP - 1
/**
 * A stamp is always eight characters (until 2059), so the `o` of the old key can't be taken for the first character of a
 * stamp: from July 2029 those begin with an `o` themselves.
 */
const stampText = (ms: number) => Math.min(MAX_STAMP, Math.max(0, Math.round(ms))).toString(36).padStart(STAMP, '0')
const two = (n: number) => n.toString(36).padStart(2, '0')
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)))

export interface Thing {
  id: string
  code: Code
  area: AreaId
  x: number
  y: number
}
const RECORD = /^(o?)([0-9a-z]{8})\.([a-z][0-9])([wopm])([0-9a-z]{2})([0-9a-z]{2})$/
const record = (stamp: number, t: Omit<Thing, 'id'>, old = false) => `${old ? 'o' : ''}${stampText(stamp)}.${t.code}${t.area}${two(clamp(t.x))}${two(clamp(t.y))}`
/** A record as a thing, or null for one this version doesn't know: that is kept and passed on, but not drawn. */
export function readThing(id: string, r: string): Thing | null {
  const m = RECORD.exec(r)
  if (!m || !((isCode(m[3]) && isTop(m[3])) || GROWN_NAMES.has(m[3]))) return null
  const [x, y] = [parseInt(m[5], 36), parseInt(m[6], 36)]
  return x <= 100 && y <= 100 ? { id, code: m[3], area: m[4] as AreaId, x, y } : null
}
export const thingsOf = (w: Walled): Thing[] => Object.entries(w.t).flatMap(([id, r]) => readThing(id, r) ?? [])
export const thingsIn = (w: Walled, area: AreaId) => thingsOf(w).filter((t) => t.area === area)

/** Of one id: a move in the new version beats one from the old key, then the newest, then the greater text. A form of a later version stays. */
function newer(a: string, b: string): boolean {
  const rank = (r: string) => {
    const m = /^(o?)([0-9a-z]{8})\./.exec(r)
    return m ? [m[1] ? 0 : 1, parseInt(m[2], 36)] : [2, 0]
  }
  const [x, y] = [rank(a), rank(b)]
  return (x[0] - y[0] || x[1] - y[1] || (a > b ? 1 : -1)) > 0
}

/** The two things a grown one was made of: its id says it, so nothing else has to remember what is used up. */
const madeOf = (id: string) => /^g([^+]+)\+([^+]+)$/.exec(id)?.slice(1) ?? []
/** Without what a grown thing used up, and in one order. */
function tidy(t: Record<string, string>): Record<string, string> {
  const used = new Set(Object.keys(t).flatMap(madeOf))
  return Object.fromEntries(
    Object.entries(t)
      .filter(([id]) => !used.has(id))
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  )
}

/* ---- cleaning and merging ------------------------------------------------------------------- */

const ID = /^[0-9A-Za-z+.-]{1,80}$/
const whole = (n: unknown, most: number) => (typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.min(most, Math.round(n)) : 0)

/** A saved `wg` made safe. It never cuts: what this version doesn't know stays in, as text of at most 60 characters. */
export function cleanWalled(raw: unknown): Walled | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const { a, b, t } = raw as Record<string, unknown>
  const board = (b && typeof b === 'object' ? b : {}) as Record<string, unknown>
  const things = t && typeof t === 'object' && !Array.isArray(t) ? Object.entries(t as Record<string, unknown>) : []
  return {
    a: Math.max(1, whole(a, 99)),
    b: {
      n: board.n === 1 ? 1 : 0,
      o: whole(board.o, 100_000),
      s: whole(board.s, Number.MAX_SAFE_INTEGER),
      g: typeof board.g === 'string' && board.g.length >= CELLS * 2 && /^[0-9a-z-]{1,400}$/.test(board.g) ? board.g : EMPTY_GRID,
    },
    t: tidy(Object.fromEntries(things.filter((e): e is [string, string] => ID.test(e[0]) && typeof e[1] === 'string' && e[1].length <= 60))),
  }
}
export const sameWalled = (a: Walled | undefined, b: Walled | undefined) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
export const walledBytes = (w: Walled) => byteSize(w)

/** Two copies added up; the order makes no difference, and twice is the same as once. */
export function mergeWalled(x: Walled, y: Walled): Walled {
  const t = { ...x.t }
  for (const [id, r] of Object.entries(y.t)) if (!Object.hasOwn(t, id) || newer(r, t[id])) t[id] = r
  // the board is one whole: played on in the new version, then the most packets opened, then the newest;
  // while neither was, the newest first, as the old key does
  const rank = (b: Board) => (b.n ? [1, b.o, b.s] : [0, b.s, b.o])
  const [p, q] = [rank(x.b), rank(y.b)]
  const first = p[0] - q[0] || p[1] - q[1] || p[2] - q[2] || (x.b.g >= y.b.g ? 1 : -1)
  return { a: Math.max(x.a, y.a), b: first > 0 ? x.b : y.b, t: tidy(t) }
}

/** The id of a thing from the old key: its place in that list, and what it is. */
export const oldId = (i: number, code: Code) => `${two(i)}${code}`

/** The old `garden` key as a garden with areas: everything in the walled garden, on its own spot. */
export function fromOld(old: Garden | undefined): Walled {
  const g = cleanGarden(old)
  if (!g) return newWalled()
  const t = g.p.map((s, i) => {
    const p = readPlaced(s)!
    return [oldId(i, p.code), record(g.s, { ...p, area: 'w' }, true)]
  })
  return { a: 1, b: { n: 0, o: g.o, s: g.s, g: g.g }, t: tidy(Object.fromEntries(t)) }
}

/** The gates that open now: an open one stays open, also when she then grows or moves things. */
function openGates(w: Walled): Walled {
  let { a } = w
  while (a < AREAS.length && thingsIn(w, AREAS[a - 1].id).length >= GATE) a++
  return a === w.a ? w : { ...w, a }
}

/** This device's copy with the account's and the old key laid into it: the move, on every load and before every change. */
export function layTogether(here: Walled | undefined, old: Garden | undefined, account?: Walled | null): Walled {
  let w = mergeWalled(here ?? newWalled(), fromOld(old))
  if (account) w = mergeWalled(w, account)
  return openGates(w)
}

export const openAreas = (w: Walled) => AREAS.slice(0, w.a)
/** The area whose gate is next, and how many things are still to come before it opens. */
export function nextGate(w: Walled) {
  if (w.a >= AREAS.length) return null
  const newest = AREAS[w.a - 1]
  return { area: AREAS[w.a], newest, more: Math.max(1, GATE - thingsIn(w, newest.id).length) }
}

/* ---- playing -------------------------------------------------------------------------------- */

/** Why nothing was changed: no room in the area, no room in the garden, or the thing isn't there (any more). */
export type Refused = 'full' | 'big' | 'gone'
export type Played = Walled | Refused

/** The cells as they are saved, also with things of a later version; null is empty. */
export const boardCells = (w: Walled): (string | null)[] =>
  Array.from({ length: CELLS }, (_, i) => {
    const c = w.b.g.slice(i * 2, i * 2 + 2)
    return c === '--' ? null : c
  })
const withCells = (w: Walled, cells: readonly (string | null)[], now: number, o = w.b.o): Walled => ({
  ...w,
  b: { n: 1, o, s: Math.max(now, w.b.s + 1), g: cells.map((c) => c ?? '--').join('') + w.b.g.slice(CELLS * 2) },
})

/** Opens packet number `at` (0 is the first), when it is the next one and there is room. */
export function openNext(w: Walled, earned: readonly Packet[], at: number, now: number): Played {
  const cells = boardCells(w)
  if (w.b.o !== at || at >= earned.length || cells.filter((c) => c === null).length < PACKET_SIZE) return 'gone'
  for (const code of packetItems(earned[at])) cells[cells.indexOf(null)] = code
  return withCells(w, cells, now, at + 1)
}

/** On the board: onto an empty cell it moves, onto its twin they grow, onto anything else they swap. `code`: what she took. */
export function moveOnBoard(w: Walled, from: number, to: number, code: Code, now: number): Played {
  const cells = boardCells(w)
  if (from === to || cells[from] !== code || to < 0 || to >= CELLS) return 'gone'
  const grown = mergeOf(code, cells[to])
  ;[cells[from], cells[to]] = grown ? [null, grown] : [cells[to], code]
  return withCells(w, cells, now)
}

/** An id for a thing she places now. */
export const newId = (now: number) => `n${stampText(now)}${Array.from({ length: 3 }, () => Math.floor(Math.random() * 36).toString(36)).join('')}`

/** A finished thing from the board into an area. */
export function placeThing(w: Walled, cell: number, code: Code, area: AreaId, x: number, y: number, now: number, id = newId(now)): Played {
  const cells = boardCells(w)
  if (cells[cell] !== code || !isTop(code)) return 'gone'
  if (thingsIn(w, area).length >= MAX_AREA) return 'full'
  cells[cell] = null
  const next = withCells({ ...w, t: tidy({ ...w.t, [id]: record(now, { code, area, x, y }) }) }, cells, now)
  return walledBytes(next) > PLACE_BUDGET ? 'big' : openGates(next)
}

/** The stamp of a change to a record: always later than what it has. */
const after = (r: string, now: number) => Math.max(now, /^[0-9a-z]{8}\./.test(r) ? parseInt(r.slice(0, STAMP), 36) + 1 : 0)

/** A placed thing to another spot, or into another area. */
export function moveThing(w: Walled, id: string, area: AreaId, x: number, y: number, now: number): Played {
  const t = Object.hasOwn(w.t, id) ? readThing(id, w.t[id]) : null
  if (!t) return 'gone'
  if (t.area !== area && thingsIn(w, area).length >= MAX_AREA) return 'full'
  return openGates({ ...w, t: { ...w.t, [id]: record(after(w.t[id], now), { code: t.code, area, x, y }) } })
}

export const grownId = (a: string, b: string) => `g${[a, b].sort().join('+')}`

/** Two of a kind become one, where the second stands. The first may still lie on the board (`cell`), with `id` as its new id. */
export function growTogether(w: Walled, from: { id: string; cell?: number }, onto: string, now: number): Played {
  const twin = Object.hasOwn(w.t, onto) ? readThing(onto, w.t[onto]) : null
  const grown = twin && grownOf(twin.code)
  if (!grown) return 'gone'
  const cells = boardCells(w)
  const { id, cell } = from
  if (cell !== undefined) {
    if (cells[cell] !== twin.code) return 'gone'
    cells[cell] = null
  } else {
    if (id === onto || !Object.hasOwn(w.t, id) || readThing(id, w.t[id])?.code !== twin.code) return 'gone'
  }
  const next = { ...w, t: tidy({ ...w.t, [grownId(id, onto)]: record(now, { ...twin, code: grown.code }) }) }
  return openGates(cell === undefined ? next : withCells(next, cells, now))
}
