import type { Book } from './library'
import { isDark, lampShare } from './daylight'
import type { WindowView } from './weather'
import { DECOR, SHELF, SHOP_DECOR, crownHeight, footprint, rowFloorY } from './shelfLayout'
import { BOOKEND } from './shelfLife'
import type { ShelfLayout } from './shelfLayout'

/**
 * The cosy book room (D-0111): when the fire burns, what is in the mug, which book the mug
 * stands by and which favourite covers hang in frames. The clock comes from the one place
 * that reads it (D-0045, `useRoomClock`); nothing here or in the 3D scene reads it itself.
 */

// ---------------------------------------------------------------------------
// The fireplace (D-0111 §5)
// ---------------------------------------------------------------------------

/** Below this her town counts as cold enough for a fire. */
export const FIRE_BELOW_C = 8

/** September to February: the autumn and winter of D-0045's seasonal decorations. */
const fireMonth = (now: Date) => {
  const m = now.getMonth() + 1
  return m >= 9 || m <= 2
}

/**
 * Whether the fire burns: on September–February evenings, from just before dark to daylight (D-0168), or at any hour when
 * the weather window is on and shows her town's fresh weather below 8 °C.
 */
export function fireLit(o: { now: Date; weatherWindow: boolean; view: WindowView }): boolean {
  if (lampShare(o.now) > 0 && fireMonth(o.now)) return true
  return o.weatherWindow && o.view.live && o.view.tempC !== undefined && o.view.tempC < FIRE_BELOW_C
}

// ---------------------------------------------------------------------------
// The mug (D-0111 §3)
// ---------------------------------------------------------------------------

export type Drink = 'tea' | 'chocolate'

/** Tea by day; hot chocolate on winter evenings (December–February); steam every evening, coming with the lamps over the ten minutes before dark (0 to 1). */
export function mugState(now: Date): { drink: Drink; steam: number } {
  const night = isDark(now)
  const m = now.getMonth() + 1
  const winter = m === 12 || m <= 2
  return { drink: night && winter ? 'chocolate' : 'tea', steam: lampShare(now) }
}

/** The last day she started it (yyyy-mm-dd), or '' when it was never noted. */
const lastStarted = (b: Book) => [...(b.started ?? [])].sort().at(-1) ?? ''

/**
 * Her current book: of the books she is reading, the one she started most recently (then the
 * one added last). A sleep read is never her current book (Hanna, 3 December 2026): it is only on
 * the Sleep shelf. None when she reads nothing else.
 */
export function currentBook(books: readonly Book[], sleep: ReadonlySet<string> = new Set()): Book | undefined {
  const awake = books.filter((b) => b.status === 'reading' && !b.wish && !sleep.has(b.id))
  return [...awake].sort((a, b) => lastStarted(b).localeCompare(lastStarted(a)) || b.addedAt - a.addedAt)[0]
}

/** The mug's own size, in metres: about a quarter of a book's height. */
export const MUG = { radius: 0.03, height: 0.055, reach: 0.085 }
const MUG_GAP = 0.012
/** Room kept clear on each side of a decoration: the koala's arms and the cat's tail reach past their footprint. */
export const DECOR_ROOM = 0.05

/**
 * Where the mug stands (T-0144 Design):
 * - `shelf`: on her current book's shelf, in the free space at the end of that row closest to
 *   the book;
 *   (or, when that row is full, in the nearest row with room: never behind a decoration or in front
 *   of a spine, T-0144 review);
 * - `top`: no free space on any shelf: on top of the case, in the middle;
 * - `fallback`: no current book on the shelf: by the reading chair, or at the end of the top
 *   shelf's free space (the scene decides which, since only it knows whether the chair shows).
 * `x` and `y` are the centre of its foot and the board it stands on; `z` how far forward.
 */
export interface MugSpot {
  kind: 'shelf' | 'top' | 'fallback'
  x: number
  y: number
  z: number
}

/** What stands in a row, as [left, right] spans along the shelf, sorted. */
function rowSpans(layout: ShelfLayout, row: number): Array<[number, number]> {
  const out: Array<[number, number]> = []
  // the middle post of the computer's case (D-0161)
  if (layout.post) out.push([-layout.post / 2, layout.post / 2])
  for (const [id, s] of layout.slots) {
    if (s.row !== row) continue
    const d = layout.dims.get(id)
    if (!d) continue
    const along = footprint(d, s.pose).along
    out.push([s.x - along / 2, s.x + along / 2])
  }
  for (const n of layout.nooks) if (n.row === row) out.push([n.x - 0.06, n.x + 0.06])
  for (const n of layout.dividers) if (n.row === row) out.push([n.x - 0.03, n.x + 0.03])
  // life on the shelf (BOOKS B): the bookends and the slim CD cases leaning next to paper books
  for (const b of layout.bookends ?? []) if (b.row === row) out.push([b.x - BOOKEND.w / 2, b.x + BOOKEND.w / 2])
  for (const c of layout.companions ?? []) if (c.row === row) out.push([c.x - 0.02, c.x + 0.02])
  // decorations by their footprint, with a little more room: the koala's arms reach past it
  for (const d of layout.decor) if (d.row === row) {
    const w = (DECOR.find((x) => x.kind === d.kind) ?? SHOP_DECOR.find((x) => x.kind === d.kind))?.width ?? 0.18
    out.push([d.x - w / 2 - DECOR_ROOM, d.x + w / 2 + DECOR_ROOM])
  }
  return out.sort((a, b) => a[0] - b[0])
}

/** A wreath's room along a shelf: its ring and candles, and a finger's width each side. */
export const WREATH_SHELF_ROOM = 0.2

/**
 * Where the Advent wreath lies on an upright phone, where the fireplace is out of view (Hanna,
 * 29 November): in a free space on a shelf, top shelf first, never in front of a spine or a
 * decoration, and never where the mug stands. Null when no shelf has room: then it stays on top.
 */
export function wreathShelfSpot(layout: ShelfLayout, mug: { x: number; y: number } | null = null): { x: number; y: number; z: number } | null {
  const half = layout.innerWidth / 2
  for (let row = 0; row < layout.rows; row++) {
    const y = rowFloorY(row, layout.rows)
    const taken = rowSpans(layout, row)
    if (mug && Math.abs(mug.y - y) < 1e-6) taken.push([mug.x - MUG.reach / 2 - MUG_GAP, mug.x + MUG.reach / 2 + MUG_GAP])
    taken.sort((a, b) => a[0] - b[0])
    let at = -half
    for (const [l, r] of [...taken, [half, half] as [number, number]]) {
      if (l - at >= WREATH_SHELF_ROOM) return { x: at + WREATH_SHELF_ROOM / 2, y, z: SHELF.depth / 2 - 0.1 }
      at = Math.max(at, r)
    }
  }
  return null
}

/**
 * Where the mug stands. `stack`: the Now-reading stack's edges on the crown when it shows (T-0138);
 * a mug on the case top then stands left of the stack, or right of it when the crown has no room
 * there (T-0153), never in it. `builtIn`: the computer's case, whose crown is higher (D-0161).
 */
export function mugSpot(layout: ShelfLayout, bookId: string | undefined, stack: { left: number; right: number } | null = null, builtIn = false): MugSpot {
  const slot = bookId ? layout.slots.get(bookId) : undefined
  const dims = bookId ? layout.dims.get(bookId) : undefined
  const half = layout.innerWidth / 2
  const front = SHELF.depth / 2
  const rowFloor = (row: number) => rowFloorY(row, layout.rows)
  const spans = (row: number) => rowSpans(layout, row)
  // the free gaps in a row, wide enough for the mug, nearest to `x` first
  const gaps = (row: number, x: number) => {
    const list: Array<{ from: number; to: number }> = []
    let at = -half
    for (const [l, r] of spans(row)) {
      if (l - at >= MUG.reach + MUG_GAP * 2) list.push({ from: at, to: l })
      at = Math.max(at, r)
    }
    if (half - at >= MUG.reach + MUG_GAP * 2) list.push({ from: at, to: half })
    const dist = (g: { from: number; to: number }) => (x < g.from ? g.from - x : x > g.to ? x - g.to : 0)
    return list.sort((a, b) => dist(a) - dist(b))
  }
  // in a gap, the mug stands at the end nearest to `x`, a finger's width from what stands there
  const inGap = (g: { from: number; to: number }, x: number) =>
    x <= g.from ? g.from + MUG_GAP + MUG.reach / 2 : g.to - MUG_GAP - MUG.reach / 2

  // the nearest free space: in the row itself, else the next row up or down with room, so the
  // mug never hides behind a decoration or stands in front of a spine (T-0144 review)
  // a bookcase with no free space anywhere: on top of the case, in the middle, between the
  // weather window (right) and the frame (left), never in front of a spine
  const topX = () => {
    if (!stack || stack.right < -MUG.reach / 2 - MUG_GAP || stack.left > MUG.reach / 2 + MUG_GAP) return 0
    const crownLeft = -half - SHELF.side
    if (stack.left - crownLeft >= MUG.reach + MUG_GAP * 2) return stack.left - MUG_GAP - MUG.reach / 2
    return stack.right + MUG_GAP + MUG.reach / 2
  }
  const onTop: MugSpot = { kind: 'top', x: topX(), y: layout.caseHeight + crownHeight(builtIn), z: 0.04 }
  const nearest = (row: number, x: number) => {
    const rows = Array.from({ length: layout.rows }, (_, r) => r).sort((a, b) => Math.abs(a - row) - Math.abs(b - row) || a - b)
    for (const r of rows) {
      const g = gaps(r, x)[0]
      if (g) return { x: inGap(g, x), y: rowFloor(r) }
    }
    return null
  }

  if (slot && dims) {
    const near = nearest(slot.row, slot.x)
    if (near) return { kind: 'shelf', ...near, z: front - 0.07 }
    return onTop
  }
  // no current book: the top shelf's free space just after its books, else the nearest row with room
  const near = nearest(0, -half)
  return near ? { kind: 'fallback', ...near, z: front - 0.07 } : { ...onTop, kind: 'fallback' }
}

// ---------------------------------------------------------------------------
// Favourite covers in frames (D-0111 §4)
// ---------------------------------------------------------------------------

export const MAX_FRAMES = 3

/** The device's own date, yyyy-mm-dd. */
const dayKey = (now: Date) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

/** A small seeded random number generator, so the same day always gives the same picks. */
function seeded(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

function shuffled<T>(list: T[], rnd: () => number): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * The favourite covers on the wall today: up to `max` of the books rated 4½ or 5 stars, or, when
 * there are fewer than three of those, 4 stars and up. Picked once a day from the device's date,
 * so the wall stays the same through a day and changes now and then. Books with a cover first.
 */
export function framedFavourites(books: readonly Book[], now: Date, max = MAX_FRAMES): Book[] {
  const shelf = books.filter((b) => !b.wish && typeof b.rating === 'number')
  let top = shelf.filter((b) => b.rating! >= 4.5)
  if (top.length < MAX_FRAMES) top = shelf.filter((b) => b.rating! >= 4)
  // a stable order first, so the picks never depend on the order the books came in
  top.sort((a, b) => a.id.localeCompare(b.id))
  const rnd = seeded(dayKey(now))
  const withCover = shuffled(top.filter((b) => b.coverUrl), rnd)
  const without = shuffled(top.filter((b) => !b.coverUrl), rnd)
  return [...withCover, ...without].slice(0, Math.max(0, max))
}
