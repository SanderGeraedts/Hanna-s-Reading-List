import { contrast, lightOf, step, yarnColours } from './blanket/yarnColours'
import type { Book } from './library'
import { JAR_SIZES as JAR_ORDER, finishesIn, jarSize, seedOf, seeded } from './sweetShop'
import type { JarSize } from './sweetShop'
import { sleepReadIds } from './sleepSeries'

/**
 * 🧁 The Macarons page (Hanna, 25 December 2026, T-0266): one tiered vintage cake stand per year, a
 * crocheted toy macaron for every book she finished that year: the newest on the stand, the older ones in
 * a gift box per month in front of it (D-0165). In the cover's true colours, with a face that tells about
 * the book (T-0303, D-0164). Sized by length like the Sweet shop's jars (T-0265), whose year grouping and
 * sizes it reuses. Worked out from her books only, never saved.
 */

export type MacaronSize = JarSize

export interface Macaron {
  book: Book
  /** the day she first finished it that year (yyyy-mm-dd) */
  day: string
  size: MacaronSize
  sleep: boolean
  face: MacaronFace
  colours: MacaronColours
}

/** What its face says; the picture of it is in scripts/blanket-art/macaron.js and MacaronPlain.tsx. */
export interface MacaronFace {
  eyes: 'open' | 'happy' | 'closed'
  glasses: boolean
}

/**
 * The face of a book (D-0164; ask Hanna before changing what one means). A sleep read always has closed eyes
 * and a sewn-on moon, whatever its stars or length. Otherwise five stars has happy eyes, and the largest
 * size, 500 pages or as long to listen to, has glasses.
 */
export function faceOf(book: Pick<Book, 'rating'>, size: MacaronSize, sleep: boolean): MacaronFace {
  if (sleep) return { eyes: 'closed', glasses: false }
  return { eyes: book.rating === 5 ? 'happy' : 'open', glasses: size === 'XL' }
}

/** The same in words, for who can't see it; nothing for a plain face. */
export function faceWords({ eyes, glasses }: MacaronFace): string {
  return [eyes === 'closed' ? 'Sleep read.' : eyes === 'happy' ? 'Five stars.' : '', glasses ? 'A long book.' : ''].filter(Boolean).join(' ')
}

export interface MacaronColours {
  /** Both halves: the cover's own colour. */
  shell: string
  /** Always lighter than the halves. */
  middle: string
  /** Eyes and smile, dark or cream. */
  thread: string
  /** The light in open eyes; in cream eyes it is the thread itself. */
  shine: string
  cheek: string
  glasses: string
  moon: string
}

/** A macaron's width on a phone, in stage units (the stage is `STAGE_W` wide, about 1 px each there). */
export const MACARON_W: Record<MacaronSize, number> = { S: 28, M: 34, L: 40, XL: 48 }
/** A macaron's height as a part of its width: enough for a middle that can be seen. */
export const MACARON_RATIO = 0.9

const CREAM = '#fcf3e0'
const [DARK_THREAD, CREAM_THREAD] = ['#3b2a2a', '#f6ecd8']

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

/** Hue in degrees, and saturation. */
function hueOf(hex: string): [number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const top = Math.max(r, g, b)
  const d = top - Math.min(r, g, b)
  if (!d) return [0, 0]
  return [60 * (top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4), d / top]
}

/** How different two colours look (ΔE in Lab). */
export function apart(one: string, two: string): number {
  const lab = (hex: string) => {
    const [r, g, b] = lightOf(hex)
    const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
    const [x, y, z] = [f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), f(0.2126 * r + 0.7152 * g + 0.0722 * b), f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089)]
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
  }
  const [a, b] = [lab(one), lab(two)]
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

/** How much the middle should differ from the halves; cream may be too near a light cover for that. */
const MIDDLE = 2.8
function middleOf(shell: string): string {
  const [hue, saturation] = hueOf(shell)
  if (hue >= 190 && hue <= 310 && saturation >= 0.25) {
    // cream on blue and purple looks grey: a lighter step of its own colour
    let own = shell
    for (let l = 0.02; contrast(own, shell) < MIDDLE && l <= 0.9; l += 0.02) own = step(shell, -0.12, l)
    if (contrast(own, shell) >= 2.2) return own
  }
  const enough = Math.min(MIDDLE, contrast(shell, CREAM) * 0.97)
  let share = 0.6
  while (share < 1 && contrast(shell, mix(shell, CREAM, share)) < enough) share += 0.02
  return mix(shell, CREAM, Math.min(1, share))
}

/** A book's yarn, from its cover (§3 of docs/task-notes/T-0303.md). True colours, as in the blanket. */
export function macaronColours(book: Pick<Book, 'id' | 'color' | 'accent'>): MacaronColours {
  let shell = yarnColours(book).main
  // a white book becomes light sand: its middle can still be lighter
  while (contrast(shell, CREAM) < 1.45) shell = mix(shell, '#5b5148', 0.02)
  const dark = contrast(shell, DARK_THREAD) >= 4.2
  return {
    shell,
    middle: middleOf(shell),
    thread: dark ? DARK_THREAD : CREAM_THREAD,
    shine: dark ? '#fffaf0' : CREAM_THREAD,
    cheek: apart('#f0a3b0', shell) >= 30 ? '#f0a3b0' : '#d9577a',
    glasses: dark ? '#a04a26' : '#e9c46a',
    // gold, cream, and on very light covers night blue
    moon: ['#f1d58c', '#fbf3dc'].find((m) => contrast(m, shell) >= 1.6) ?? '#4d5f95',
  }
}

/** A book's macaron for the day she finished it in the year; `sleep` also covers a book whose whole series is a sleep read. */
export function macaronOf(book: Book, day: string, sleep = !!book.sleepRead): Macaron {
  const size = jarSize(book)
  return { book, day, size, sleep, face: faceOf(book, size, sleep), colours: macaronColours(book) }
}

/** The year's macarons, oldest first: one per book she finished that year (a re-read is one). */
export function macaronsIn(books: readonly Book[], year: number): Macaron[] {
  const sleep = sleepReadIds(books as Book[])
  return finishesIn(books, year).map(({ book, day }) => macaronOf(book, day, sleep.has(book.id)))
}

/* ---------- on the stand, or in the box of its month ---------- */

/** One month's gift box: its macarons that no longer stand on the stand, in finish order. */
export interface MonthBox {
  /** 1 to 12 */
  month: number
  macarons: Macaron[]
  /** how many of the month still stand on the stand */
  onStand: number
}

/**
 * The books she finished last stand on the stand, as many as it holds; every older one lies in the box of
 * the month she finished it (Hanna, 30 December 2026, D-0165). So each macaron is in exactly one place. The
 * same for an earlier year. `macarons` in finish order, as `macaronsIn` gives them.
 */
export function shareOut(macarons: readonly Macaron[]): { stand: Macaron[]; boxes: MonthBox[] } {
  const older = Math.max(0, macarons.length - STAND_HOLDS)
  const stand = macarons.slice(older)
  const monthOf = (m: Macaron) => Number(m.day.slice(5, 7))
  const boxes: MonthBox[] = []
  for (const m of macarons.slice(0, older)) {
    const month = monthOf(m)
    const last = boxes[boxes.length - 1]
    if (last?.month === month) last.macarons.push(m)
    else boxes.push({ month, macarons: [m], onStand: stand.filter((s) => monthOf(s) === month).length })
  }
  return { stand, boxes }
}

/* ---------- the cake stand and where each macaron sits on it ---------- */

/** The stage's width in units; the page scales it to the screen. */
export const STAGE_W = 340
const CX = STAGE_W / 2
/**
 * The plates, bottom first: half their width, how far each sits above the one below, how many macarons stand in
 * the back and in the front row and how far apart, and how far from the plate's middle those rows are: a smaller
 * plate is less deep.
 */
const PLATES = [
  { rx: 150, rise: 46, holds: [5, 5], slot: 49, rows: [-14, 6] },
  { rx: 110, rise: 80, holds: [4, 3], slot: 47, rows: [-11, 7] },
  { rx: 72, rise: 80, holds: [2, 1], slot: 50, rows: [-7, 8] },
]
/** How many macarons the stand holds. */
export const STAND_HOLDS = PLATES.reduce((n, p) => n + p.holds[0] + p.holds[1], 0)
/** Half a plate's depth, in parts of half its width (the page draws them so). */
export const PLATE_DEPTH = 0.17
/** Room above the highest macaron. */
const TOP_PAD = 14
/** The cloth below the stand's foot, and what is left of it when the boxes stand right in front of the foot. */
const CLOTH = 54
const CLOTH_BEFORE_BOXES = 22

export interface Placed {
  macaron: Macaron
  /** centre of the macaron's bottom, in stage units from the stage's top left */
  x: number
  y: number
  w: number
  /** what is drawn over what: the one that stands lower on the page lies in front */
  z: number
  /** turn in degrees */
  tilt: number
  /** which plate it stands on, 0 = the bottom one */
  tier: number
}

export interface Stand {
  placed: Placed[]
  /** the plates, bottom first: centre height and half width */
  plates: { y: number; rx: number }[]
  /** where the stand's foot meets the tablecloth */
  tableY: number
  height: number
}

type Standing = Omit<Placed, 'z'>
type Plate = Stand['plates'][number]

/** Does a macaron's foot at `x`, `y` lie on the plate, a hair inside its rim? */
function liesOn(plate: Plate, x: number, y: number): boolean {
  return Math.hypot((x - CX) / plate.rx, (Math.abs(y - plate.y) + 1.1) / (PLATE_DEPTH * plate.rx)) <= 1
}

/** The nearest spot on the plate for a foot that would hang past its rim: a little off the edge of the row first, which leaves the neighbours their room, then inwards. */
function ontoPlate(plate: Plate, x: number, y: number): { x: number; y: number } {
  for (let k = 0; k < 6 && !liesOn(plate, x, y); k++) y -= Math.sign(y - plate.y) * 0.5
  while (!liesOn(plate, x, y)) x += Math.sign(CX - x) * 0.5
  return { x, y }
}

/** The point it is turned round, so far above its foot (.macaron-toy in styles.css); from there, in parts of its width, its eyes and its outline. */
const PIVOT = 0.07
const EYE = { x: 0.148, y: -0.57, r: 0.055 }
const EYE_SPOTS = [-1, -0.5, 0, 0.5, 1].flatMap((a) => [-1, -0.5, 0, 0.5, 1].map((b) => [a * EYE.r, b * EYE.r])).filter(([a, b]) => Math.hypot(a, b) < EYE.r * 1.05)
const outline = (x: number, y: number) => Math.hypot(x / 0.495, y < -0.51 ? (y + 0.51) / 0.33 : y > -0.25 ? (y + 0.25) / 0.29 : 0) < 1

/** Can both eyes of `p`, at `x`, `y`, be seen for more than half past everyone in front of it? */
function sees(p: Standing, x: number, y: number, front: readonly Standing[]): boolean {
  const near = front.filter((q) => Math.abs(q.x - x) < p.w + q.w && Math.abs(q.y - y) < p.w + q.w)
  if (!near.length) return true
  const a = (p.tilt * Math.PI) / 180
  return [-EYE.x, EYE.x].every((eye) => {
    const free = EYE_SPOTS.filter(([u, v]) => {
      const [ex, ey] = [(eye + u) * p.w, (EYE.y + v) * p.w]
      const [px, py] = [x + ex * Math.cos(a) - ey * Math.sin(a), y - PIVOT * p.w + ex * Math.sin(a) + ey * Math.cos(a)]
      return !near.some((q) => {
        const b = (-q.tilt * Math.PI) / 180
        const [dx, dy] = [px - q.x, py - q.y + PIVOT * q.w]
        return outline((dx * Math.cos(b) - dy * Math.sin(b)) / q.w, (dx * Math.sin(b) + dy * Math.cos(b)) / q.w)
      })
    })
    return free.length > EYE_SPOTS.length * 0.6
  })
}

/** The steps aside to try, the smallest first; up is further back. */
const STEPS = Array.from({ length: 21 }, (_, i) => i * 2 - 20)
  .flatMap((dx) => Array.from({ length: 11 }, (_, i) => ({ dx, dy: -2 * i })))
  .sort((a, b) => Math.hypot(a.dx, a.dy * 1.5) - Math.hypot(b.dx, b.dy * 1.5))

/** Whoever has an eye behind someone else goes a little aside, from the front one to the back, no further than its plate's rim. */
export function lookOver(placed: Standing[], plates: readonly Plate[]) {
  const left = [...placed]
  const front: Standing[] = []
  while (left.length) {
    const p = left.reduce((a, b) => (b.y > a.y ? b : a))
    left.splice(left.indexOf(p), 1)
    const to = STEPS.find(({ dx, dy }) => liesOn(plates[p.tier], p.x + dx, p.y + dy) && sees(p, p.x + dx, p.y + dy, front))
    if (to) {
      p.x += to.dx
      p.y += to.dy
    }
    // further back than one that was waiting: that one is looked at first, and then this one again
    if (to?.dy && left.some((q) => q.y > p.y)) left.push(p)
    else front.push(p)
  }
}

/**
 * The cake stand with these macarons, at most `STAND_HOLDS`: they fill the bottom plate first (back row, then
 * front) and work up. Every turn and nudge is seeded by the book, so a macaron sits the same way each time.
 */
export function standOf(macarons: readonly Macaron[], boxesInFront = false): Stand {
  // work upwards from the table at y = 0, then move everything down to start at the top
  const plates: { y: number; rx: number }[] = []
  let y = 0
  for (const p of PLATES) {
    y -= p.rise
    plates.push({ y, rx: p.rx })
  }
  const placed: Standing[] = []
  // two rows on each plate. The bigger macarons stand at the back and the smaller in front, so none hides
  // behind a bigger one (UX review, 26 Dec 2026); each row keeps finish order
  const rank = (m: Macaron) => JAR_ORDER.indexOf(m.size)
  let i = 0
  plates.forEach((plate, tier) => {
    const { holds, slot, rows } = PLATES[tier]
    const here = macarons.slice(i, i + holds[0] + holds[1]).map((m, k) => ({ m, k }))
    i += here.length
    const back = [...here].sort((a, b) => rank(b.m) - rank(a.m) || a.k - b.k).slice(0, holds[0])
    const both = [back, here.filter((x) => !back.includes(x))].map((r) => r.sort((a, b) => a.k - b.k))
    both.forEach((row, ri) => {
      // with as many in both rows they stand half a place apart
      const shift = holds[0] === holds[1] ? (ri === 0 ? slot / 4 : -slot / 4) : 0
      const left = CX - ((holds[ri] - 1) * slot) / 2 + shift
      row.forEach(({ m }, k) => {
        const r = seeded(seedOf(m.book.id))
        const [x, y] = [left + k * slot + (r() - 0.5) * 6, plate.y + rows[ri] + (r() - 0.5) * 3]
        placed.push({ macaron: m, ...ontoPlate(plate, x, y), w: MACARON_W[m.size], tilt: Math.round((r() - 0.5) * 12), tier })
      })
    })
  })

  // move it all down so the highest point sits just below the stage's top
  const highest = Math.min(plates[plates.length - 1].y - 70, ...placed.map((p) => p.y - p.w * MACARON_RATIO - 6))
  const down = TOP_PAD - highest
  lookOver(placed, plates)
  const inFront = [...placed].sort((a, b) => a.y - b.y)
  return {
    placed: placed.map((p) => ({ ...p, z: inFront.indexOf(p) + 1, y: Math.round((p.y + down) * 10) / 10, x: Math.round(p.x * 10) / 10 })),
    plates: plates.map((p) => ({ y: p.y + down, rx: p.rx })),
    tableY: down,
    height: Math.ceil(down + (boxesInFront ? CLOTH_BEFORE_BOXES : CLOTH)),
  }
}
