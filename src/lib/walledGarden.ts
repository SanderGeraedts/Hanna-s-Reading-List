import type { Book } from './library'
import { hash, pickWeighted, seeded } from './seeded'

/**
 * The walled garden (Hanna, grilled 5 December 2026): our own calm merge game on the 🎲 Games
 * page. Every reading day from GARDEN_FROM gives a seed packet of three starter things, every
 * book finished from then a rare golden packet. On a small board (6 × 5) she drags two equal
 * things together and they grow into the next one; the last of a chain can be placed anywhere in
 * the garden picture, and moved later. When the board has no room, packets wait in the basket:
 * none is ever lost. The garden starts empty and has nothing to do with her other gardens.
 *
 * Saved with her shelf in the extras entry (D-0107) as one small `garden` key: a stamp, how many
 * packets are opened, the board as two characters a cell and the placed things with whole-number
 * spots. Two devices: the newest stamp wins as a whole (a packet opened on the other device is
 * simply still waiting here, with the same three things in it).
 *
 * Only a type import from the library, so extras.ts can import the cleaner without a cycle.
 */

/** The day the garden came: reading days and finishes from this day give packets. */
export const GARDEN_FROM = '2026-12-05'
export const COLS = 6
export const ROWS = 5
export const CELLS = COLS * ROWS
/** Things in a packet. */
export const PACKET_SIZE = 3
/** At most this many things placed in the garden picture (room enough; keeps the save small). */
export const MAX_PLACED = 60

export type ChainId = 'f' | 's' | 't' | 'e' | 'b'

export interface Chain {
  id: ChainId
  name: string
  levels: readonly string[]
}

export const CHAINS: readonly Chain[] = [
  { id: 'f', name: 'Flowers', levels: ['seed', 'sprout', 'bud', 'flower', 'bouquet', 'flower arch'] },
  { id: 's', name: 'Stones and water', levels: ['pebble', 'stepping stone', 'path', 'birdbath', 'fountain'] },
  { id: 't', name: 'Trees and fruit', levels: ['acorn', 'sapling', 'little tree', 'apple tree', 'orchard corner'] },
  { id: 'e', name: 'Garden friends', levels: ['egg', 'chick', 'hen'] },
  { id: 'b', name: 'Garden friends', levels: ['bee', 'hive'] },
]

/** A thing on the board: its chain's letter and its level, e.g. 'f3' (a flower). */
export type Code = string

const chainById = (id: string) => CHAINS.find((c) => c.id === id)

export function isCode(x: unknown): x is Code {
  if (typeof x !== 'string' || x.length !== 2) return false
  const c = chainById(x[0])
  const lv = Number(x[1])
  return !!c && Number.isInteger(lv) && lv >= 0 && lv < c.levels.length
}

export const chainOf = (code: Code) => chainById(code[0])!
export const levelOf = (code: Code) => Number(code[1])
export const nameOf = (code: Code) => chainOf(code).levels[levelOf(code)]
/** The last of its chain: it can't grow any more, and goes into the garden. */
export const isTop = (code: Code) => levelOf(code) === chainOf(code).levels.length - 1
/** What two of these grow into, or null for the last of a chain. */
export const nextOf = (code: Code): Code | null => (isTop(code) ? null : `${code[0]}${levelOf(code) + 1}`)
/** Two things grow together when they are the same and not the last of their chain. */
export const mergeOf = (a: Code | null, b: Code | null): Code | null => (a && b && a === b ? nextOf(a) : null)
/** Hens and bees wander about the garden. */
export const isAnimal = (code: Code) => code === 'e2' || code === 'b0' || code === 'b1'

/* ---- packets -------------------------------------------------------------------------------- */

export interface Packet {
  id: string
  day: string
  golden: boolean
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/**
 * Every packet she has earned, oldest first: one per reading day from GARDEN_FROM (`days`, from
 * readingDays), and a golden one per book finished from then (a reread too). On one day the
 * day's packet comes before its golden ones.
 */
export function packetsEarned(days: Iterable<string>, books: readonly Pick<Book, 'finished'>[], from = GARDEN_FROM): Packet[] {
  const out: Packet[] = []
  for (const d of new Set(days)) if (DAY_RE.test(d) && d >= from) out.push({ id: `d${d}`, day: d, golden: false })
  const perDay = new Map<string, number>()
  for (const b of books) for (const d of b.finished ?? []) if (DAY_RE.test(d) && d >= from) perDay.set(d, (perDay.get(d) ?? 0) + 1)
  for (const [d, n] of perDay) for (let i = 0; i < n; i++) out.push({ id: `g${d}-${i}`, day: d, golden: true })
  return out.sort((a, b) => (a.day !== b.day ? (a.day < b.day ? -1 : 1) : a.golden !== b.golden ? (a.golden ? 1 : -1) : a.id < b.id ? -1 : 1))
}

const DAILY: readonly (readonly [Code, number])[] = [
  ['f0', 4],
  ['s0', 3],
  ['t0', 3],
  ['e0', 1],
  ['b0', 1],
]
const GOLDEN: readonly (readonly [Code, number])[] = [
  ['f2', 3],
  ['s2', 3],
  ['t2', 3],
  ['e1', 2],
  ['b0', 1],
]

/** What's in a packet: always the same three things for the same packet. */
export function packetItems(p: Pick<Packet, 'id' | 'golden'>): Code[] {
  const rand = seeded(hash(`garden:${p.id}`))
  return Array.from({ length: PACKET_SIZE }, () => pickWeighted(rand, p.golden ? GOLDEN : DAILY))
}

/* ---- the saved garden ----------------------------------------------------------------------- */

export interface Garden {
  /** the moment of the last change (ms): the newest wins between two devices */
  s: number
  /** packets opened, oldest first */
  o: number
  /** the board, two characters a cell ('--' empty), row by row */
  g: string
  /** placed in the garden: 'f5@12,40' (the thing, then its spot in % of the picture) */
  p: string[]
}

export const EMPTY_GRID = '--'.repeat(CELLS)
export const newGarden = (): Garden => ({ s: 0, o: 0, g: EMPTY_GRID, p: [] })

export function cellsOf(g: Garden | undefined): (Code | null)[] {
  const grid = g?.g ?? EMPTY_GRID
  return Array.from({ length: CELLS }, (_, i) => {
    const c = grid.slice(i * 2, i * 2 + 2)
    return isCode(c) ? c : null
  })
}
const gridOf = (cells: readonly (Code | null)[]) => cells.map((c) => c ?? '--').join('')

export interface Placed {
  code: Code
  x: number
  y: number
}

const PLACED_RE = /^([a-z][0-9])@(\d{1,3}),(\d{1,3})$/
export function readPlaced(s: string): Placed | null {
  const m = PLACED_RE.exec(s)
  if (!m || !isCode(m[1]) || !isTop(m[1])) return null
  const x = Number(m[2])
  const y = Number(m[3])
  return x <= 100 && y <= 100 ? { code: m[1], x, y } : null
}
const clampPct = (n: number) => Math.max(0, Math.min(100, Math.round(n)))
export const placedString = (p: Placed) => `${p.code}@${clampPct(p.x)},${clampPct(p.y)}`

/** A saved `garden` made safe, or undefined while nothing has happened yet. */
export function cleanGarden(raw: unknown): Garden | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const s = typeof r.s === 'number' && Number.isFinite(r.s) && r.s >= 0 ? Math.round(r.s) : 0
  const o = Number.isInteger(r.o) && (r.o as number) >= 0 && (r.o as number) <= 100_000 ? (r.o as number) : 0
  const g = typeof r.g === 'string' && r.g.length === CELLS * 2 ? gridOf(cellsOf({ s, o, g: r.g, p: [] })) : EMPTY_GRID
  const p = Array.isArray(r.p) ? r.p.filter((x): x is string => typeof x === 'string' && readPlaced(x) !== null).slice(0, MAX_PLACED) : []
  if (o === 0 && g === EMPTY_GRID && p.length === 0) return undefined
  return { s, o, g, p }
}

/** Phone and computer: the newest change wins as a whole; at the same moment, the one with more packets opened. */
export function mergeGarden(a: Garden | undefined, b: Garden | undefined): Garden | undefined {
  const x = cleanGarden(a)
  const y = cleanGarden(b)
  if (!x || !y) return x ?? y
  if (x.s !== y.s) return x.s > y.s ? x : y
  return y.o > x.o ? y : x
}

/** What to save back after loading: this device's garden, when it is newer than the server's. */
export function gardenToSaveBack(server: Garden | undefined, here: Garden | undefined): Garden | undefined {
  const merged = mergeGarden(server, here)
  return JSON.stringify(merged ?? null) === JSON.stringify(cleanGarden(server) ?? null) ? undefined : merged
}

/* ---- playing ---------------------------------------------------------------------------------- */

/** Packets still in the basket. */
export const packetsWaiting = (g: Garden | undefined, earned: readonly Packet[]) => Math.max(0, earned.length - (g?.o ?? 0))
export const freeCells = (g: Garden | undefined) => cellsOf(g).filter((c) => c === null).length
/** There's room on the board for the next packet. */
export const canOpen = (g: Garden | undefined, earned: readonly Packet[]) => packetsWaiting(g, earned) > 0 && freeCells(g) >= PACKET_SIZE

const changed = (g: Garden | undefined, cells: readonly (Code | null)[], now: number, more: Partial<Garden> = {}): Garden => ({
  ...(g ?? newGarden()),
  ...more,
  g: gridOf(cells),
  s: Math.max(now, (g?.s ?? 0) + 1),
})

/** Open the next packet: its three things go to the first free cells. Unchanged without room or a packet. */
export function openPacket(g: Garden | undefined, earned: readonly Packet[], now: number): Garden | undefined {
  if (!canOpen(g, earned)) return g
  const o = g?.o ?? 0
  const cells = cellsOf(g)
  for (const code of packetItems(earned[o])) cells[cells.indexOf(null)] = code
  return changed(g, cells, now, { o: o + 1 })
}

/**
 * Move a thing from one cell to another: onto an empty cell it moves, onto its twin they grow into
 * the next one (in the cell it was dropped on), onto anything else they swap places.
 */
export function moveCell(g: Garden | undefined, from: number, to: number, now: number): Garden | undefined {
  const cells = cellsOf(g)
  if (from === to || from < 0 || to < 0 || from >= CELLS || to >= CELLS || !cells[from]) return g
  const grown = mergeOf(cells[from], cells[to])
  if (grown) {
    cells[to] = grown
    cells[from] = null
  } else {
    ;[cells[from], cells[to]] = [cells[to], cells[from]]
  }
  return changed(g, cells, now)
}

/** Place the last of a chain from the board in the garden, at x, y (% of the picture). */
export function plant(g: Garden | undefined, cell: number, x: number, y: number, now: number): Garden | undefined {
  const cells = cellsOf(g)
  const code = cells[cell]
  if (!code || !isTop(code) || (g?.p.length ?? 0) >= MAX_PLACED) return g
  cells[cell] = null
  return changed(g, cells, now, { p: [...(g?.p ?? []), placedString({ code, x, y })] })
}

/** Move something already in the garden to a new spot. */
export function movePlaced(g: Garden | undefined, index: number, x: number, y: number, now: number): Garden | undefined {
  const at = g?.p[index]
  const p = at ? readPlaced(at) : null
  if (!g || !p) return g
  const list = [...g.p]
  list[index] = placedString({ ...p, x, y })
  return { ...g, p: list, s: Math.max(now, g.s + 1) }
}

/** A free-ish spot for "Place it": in turn along a gentle spiral over the picture. */
export function spotFor(n: number): { x: number; y: number } {
  const a = n * 2.399963
  const r = 12 + ((n * 7) % 26)
  return { x: clampPct(50 + Math.cos(a) * r * 1.3), y: clampPct(58 + Math.sin(a) * r * 0.9) }
}
