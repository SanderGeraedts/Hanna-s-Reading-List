import type { Book } from './library'
import { JAR_SIZES as JAR_ORDER, finishesIn, jarSize, seedOf, seeded, shade, sweetColour } from './sweetShop'
import type { JarSize } from './sweetShop'
import { sleepReadIds } from './sleepSeries'

/**
 * 🧁 The Macarons page (Hanna, 25 December 2026, T-0266): one tiered vintage cake stand per year, a
 * crocheted toy macaron on it for every book she finished that year. Shells in the book's cover
 * colour, the middle ring a paler, creamier version of it; a sleep read's shells sparkle and wear a
 * tiny moon. Sized by length like the Sweet shop's jars (T-0265), whose year grouping, sizes and
 * colours it reuses. Worked out from her books only, never saved.
 */

export type MacaronSize = JarSize

export interface Macaron {
  book: Book
  /** the day she first finished it that year (yyyy-mm-dd) */
  day: string
  size: MacaronSize
  sleep: boolean
  /** top and bottom shells: the softened cover colour, or a pastel without one */
  shell: string
  /** the middle ring: paler and creamier than the shells */
  filling: string
  /** a darker edge in the shells' own hue, never black */
  edge: string
}

/** A macaron's width on a phone, in stage units (the stage is `STAGE_W` wide, about 1 px each there). */
export const MACARON_W: Record<MacaronSize, number> = { S: 28, M: 34, L: 40, XL: 48 }
/** A macaron's height as a part of its width (seen from the side and a little above). */
export const MACARON_RATIO = 0.75

const CREAM = '#fbf1dc'

/** `a` mixed towards `b` by `t` (0 is `a`, 1 is `b`). */
export function mix(a: string, b: string, t: number): string {
  const ca = parseInt(a.slice(1), 16)
  const cb = parseInt(b.slice(1), 16)
  const ch = (n: number, s: number) => (n >> s) & 255
  return (
    '#' +
    [16, 8, 0]
      .map((s) => Math.round(ch(ca, s) + (ch(cb, s) - ch(ca, s)) * t))
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  )
}

/** The middle ring's colour: the shell colour, paler and creamier. */
export const fillingOf = (shell: string) => mix(shell, CREAM, 0.6)

/** A book's macaron for the day she finished it in the year; `sleep` also covers a book whose whole series is a sleep read. */
export function macaronOf(book: Book, day: string, sleep = !!book.sleepRead): Macaron {
  const shell = sweetColour(book)
  return { book, day, size: jarSize(book), sleep, shell, filling: fillingOf(shell), edge: shade(shell, -0.22) }
}

/** The year's macarons, oldest first: one per book she finished that year (a re-read is one). */
export function macaronsIn(books: readonly Book[], year: number): Macaron[] {
  const sleep = sleepReadIds(books as Book[])
  return finishesIn(books, year).map(({ book, day }) => macaronOf(book, day, sleep.has(book.id)))
}

/* ---------- the cake stand and where each macaron sits on it ---------- */

/** The stage's width in units; the page scales it to the screen. */
export const STAGE_W = 340
const CX = STAGE_W / 2
/** How far apart macarons sit along a plate. */
const SLOT = 38
/** The plates, bottom first: half their width, and how far each sits above the one below. */
const PLATES = [
  { rx: 150, rise: 46 },
  { rx: 110, rise: 80 },
  { rx: 72, rise: 80 },
]
/** The mound on the top plate in a big year: macarons per row, bottom row first. */
const PILE_ROWS = [3, 3, 2, 2, 1]
const PILE_STEP = 15
/** Room above the highest macaron, and the cloth below the stand's foot. */
const TOP_PAD = 14
const CLOTH_MIN = 54

export type Spot = 'tier' | 'pile' | 'cloth'

export interface Placed {
  macaron: Macaron
  /** centre of the macaron's bottom, in stage units from the stage's top left */
  x: number
  y: number
  w: number
  /** turn in degrees */
  tilt: number
  where: Spot
  /** which plate (0 = bottom) for `tier` and `pile` */
  tier?: number
}

export interface Stand {
  placed: Placed[]
  /** the plates, bottom first: centre height and half width */
  plates: { y: number; rx: number }[]
  /** where the stand's foot meets the tablecloth */
  tableY: number
  height: number
}

/** How many macarons a plate holds in its two rows, back row first. */
export function plateSlots(rx: number): number {
  return 2 * Math.max(1, Math.floor((2 * rx - 16) / SLOT))
}

/** How many macarons the stand holds before they heap up on the top plate, and before they spill. */
export const STAND_HOLDS = PLATES.reduce((n, p) => n + plateSlots(p.rx), 0)
export const PILE_HOLDS = PILE_ROWS.reduce((n, r) => n + r, 0)

/**
 * The year's cake stand: macarons fill the bottom plate first (back row, then front) and work up;
 * in a big year they heap high on the top plate, and the newest spill onto the tablecloth around
 * the foot, a row at a time downwards. Every turn and nudge is seeded by the book, so a macaron
 * sits the same way each time.
 */
export function standOf(macarons: readonly Macaron[]): Stand {
  // work upwards from the table at y = 0, then move everything down to start at the top
  const plates: { y: number; rx: number }[] = []
  let y = 0
  for (const p of PLATES) {
    y -= p.rise
    plates.push({ y, rx: p.rx })
  }
  const placed: Placed[] = []
  let i = 0
  const put = (m: Macaron, x: number, by: number, where: Spot, tier: number | undefined, turn: number) => {
    const r = seeded(seedOf(m.book.id))
    const w = MACARON_W[m.size]
    placed.push({ macaron: m, x: x + (r() - 0.5) * 6, y: by + (r() - 0.5) * 3, w, tilt: Math.round((r() - 0.5) * 2 * turn), where, tier })
  }

  // the plates: two rows each, the back row a little higher and shifted half a slot. Within a
  // plate the bigger macarons stand at the back and the smaller in front, so none hides behind a
  // bigger one (UX review, 26 Dec 2026); each row keeps finish order.
  const rank = (m: Macaron) => JAR_ORDER.indexOf(m.size)
  plates.forEach((p, t) => {
    const per = plateSlots(p.rx) / 2
    const here = macarons.slice(i, i + per * 2).map((m, k) => ({ m, k }))
    i += here.length
    const back = [...here].sort((a, b) => rank(b.m) - rank(a.m) || a.k - b.k).slice(0, per)
    const rows = [back, here.filter((x) => !back.includes(x))].map((r) => r.sort((a, b) => a.k - b.k))
    rows.forEach((row, ri) => {
      const span = (per - 1) * SLOT
      row.forEach(({ m }, k) => {
        const shift = ri === 0 ? SLOT * 0.25 : -SLOT * 0.25
        put(m, CX - span / 2 + k * SLOT + shift, p.y + (ri === 0 ? -10 : 4), 'tier', t, 9)
      })
    })
  })

  // a big year: a mound on the top plate
  const top = plates[plates.length - 1]
  PILE_ROWS.forEach((count, row) => {
    const span = (count - 1) * SLOT * 0.85
    for (let k = 0; k < count && i < macarons.length; k++, i++) {
      put(macarons[i], CX - span / 2 + k * SLOT * 0.85, top.y - 14 - row * PILE_STEP, 'pile', plates.length - 1, 14)
    }
  })

  // the newest tumble onto the tablecloth: either side of the foot first, then rows across
  for (let row = 0; i < macarons.length; row++) {
    const xs = row === 0 ? [CX - 62, CX + 62, CX - 104, CX + 104, CX - 146, CX + 146] : [-147, -105, -63, -21, 21, 63, 105, 147].map((d) => CX + d + (row % 2 ? 10 : -10))
    for (const x of xs) {
      if (i >= macarons.length) break
      put(macarons[i++], x, 26 + row * 24, 'cloth', undefined, 24)
    }
  }

  // move it all down so the highest point sits just below the stage's top
  const highest = Math.min(top.y - 70, ...placed.map((p) => p.y - p.w * MACARON_RATIO - 6))
  const down = TOP_PAD - highest
  const lowest = Math.max(CLOTH_MIN, ...placed.map((p) => p.y + 12))
  return {
    placed: placed.map((p) => ({ ...p, y: Math.round((p.y + down) * 10) / 10, x: Math.round(p.x * 10) / 10 })),
    plates: plates.map((p) => ({ y: p.y + down, rx: p.rx })),
    tableY: down,
    height: Math.ceil(down + lowest),
  }
}
