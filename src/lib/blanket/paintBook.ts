import type { Season } from '../garden/seasons'
import { hash } from '../seeded'
import { paintUnfinished } from './unfinished'
import type { Shape, SizedArt } from './loadArt'
import type { LightCount } from './paintSquare'
import { TINT_BALL, byteOf, paintOf, paintRows, paintShape, shapeArt, yarnTable } from './paintSquare'
import { paintSparkles, sparklesOf } from './sparkles'
import type { Slice, YarnArt } from './yarnArt'
import { resample } from './yarnArt'
import type { YarnColours } from './yarnColours'
import { BACKING, CREAM, patchColours, yarnColours } from './yarnColours'

/** One square of the blanket: a finish of a book, or a day. */
export interface Square {
  id: string
  color?: string
  accent?: string
  /** None for a finish without a date: then it has no shape. */
  season?: Season
  sleepRead?: boolean
  /** Rows of cream crochet instead of rings: the blanket of a year without books. */
  plain?: boolean
  /** A day with reading: `color` round a cream middle. */
  patch?: boolean
  /** The newest square of a row that isn't full: its free side has its cream edge half done. */
  open?: boolean
}

/** Per season the two colours of its shape, in three versions (§2 of the design). */
export const SHAPE_COLOURS: Record<Season, readonly (readonly [string, string])[]> = {
  winter: [['#fbfbff', '#cfe4f7'], ['#dcebfa', '#ffffff'], ['#f3ecff', '#d6c8f0']],
  spring: [['#f7b9cf', '#ffd75e'], ['#ffffff', '#f6cf5a'], ['#dcc6f2', '#ffd75e']],
  summer: [['#ffd04a', '#f39a2d'], ['#ffe27a', '#f2ae3a'], ['#ffb84d', '#e2762c']],
  autumn: [['#d9772b', '#7b3b1c'], ['#b9472c', '#64240f'], ['#d9a02f', '#865515']],
}
/** The versions that stand turned: these have their own render, so the light stays right. */
const TURNED: readonly Shape[] = ['winter2', 'spring3', 'summer2', 'autumn2', 'autumn3']
const MOON = ['#f3dc93', '#f3dc93'] as const
/** The moon's middle, from the middle of the square, as a share of its side. */
const MOON_AT = 3 / 11.02

/** Which of its season's three versions a book has: the same on every finish in that season. */
export const versionOf = (s: Square) => (s.season ? hash(s.id + s.season) % 3 : 0)

export interface Look {
  colours: YarnColours
  shape?: { name: Shape; colours: readonly [string, string] }
  sleepRead: boolean
  /** Squares with the same key look the same, but for the places of the sparkles. */
  key: string
}

const looks = new WeakMap<Square, Look>()
/** Worked out once per square: "All years" asks for hundreds at a time. */
export function lookOf(s: Square): Look {
  let look = looks.get(s)
  if (!look) looks.set(s, (look = workOut(s)))
  return look
}

function workOut(s: Square): Look {
  if (s.plain) return { colours: { main: CREAM, rings: [CREAM, CREAM, CREAM, CREAM], backing: BACKING }, sleepRead: false, key: 'plain' }
  if (s.patch) {
    const colours = patchColours(s.color ?? '')
    return { colours, sleepRead: false, key: `patch${colours.main}` }
  }
  const v = versionOf(s)
  const shape = s.season && { name: (TURNED.find((t) => t === `${s.season}${v + 1}`) ?? s.season) as Shape, colours: SHAPE_COLOURS[s.season][v] }
  const colours = yarnColours(s, shape?.colours[0])
  return { colours, shape, sleepRead: !!s.sleepRead, key: [...colours.rings, shape?.name ?? '', shape?.colours[0] ?? '', s.sleepRead ? s.id : ''].join('|') }
}

/**
 * Paints a finished square, `art.side` spots wide. A large one is done in pieces, with `pause` in
 * between, so the page never waits for it.
 */
export async function paintBook(art: SizedArt, s: Square, pause?: Slice, sparkles = 10): Promise<ImageData> {
  const n = art.side
  const look = lookOf(s)
  const image = new ImageData(n, n)
  const out = new Uint32Array(image.data.buffer)
  const paint = paintOf(art.square, look.colours)
  const rows = Math.max(8, Math.floor(60_000 / n))
  for (let y = 0; y < n; y += rows) {
    if (y && pause) await pause()
    paintRows(out, art.square, paint, y, Math.min(n, y + rows))
  }
  if (s.plain) rowsOnly(out, n)
  const lay = async (name: Shape, colours: readonly [string, string], dx: number, dy: number) => {
    const shape = await art.shape(name)
    paintShape(out, n, shape, colours, Math.round((n - shape.w) / 2 + dx * n), Math.round((n - shape.h) / 2 + dy * n))
  }
  if (look.sleepRead) {
    if (pause) await pause()
    paintSparkles(out, n, sparklesOf(s.id, look.colours.main, sparkles))
    await lay('moon', MOON, MOON_AT, -MOON_AT)
  }
  if (look.shape) {
    if (pause) await pause()
    await lay(look.shape.name, look.shape.colours, 0, 0)
  }
  return image
}

/** The cream join above and below a square, again and again: plain rows of crochet. */
function rowsOnly(out: Uint32Array, n: number) {
  // no wider than the join itself: the holes begin further in
  const join = Math.max(2, Math.round(n / 14))
  const from = out.slice()
  // a row of joins is what lies on both sides of the seam: the bottom of one square and the top of the next
  for (let y = 0; y < n; y++) {
    const at = y % (2 * join)
    out.set(from.subarray((at < join ? at : n - 2 * join + at) * n, (at < join ? at + 1 : n - 2 * join + at + 1) * n), y * n)
  }
}

export const ballTable = (colour: string, count: LightCount) => yarnTable(colour, count, 1.2, TINT_BALL, 2)
/** Paints a ball of wool in one colour, `side` px wide. */
export async function paintBall(ball: YarnArt, colour: string, side: number): Promise<ImageData> {
  const n = Math.min(side, ball.w)
  const art = shapeArt(n === ball.w ? ball : await resample(ball, { x: 0, y: 0, w: ball.w, h: ball.h }, n, n), new Uint8Array(n * n).fill(255))
  const image = new ImageData(n, n)
  const { linear } = ballTable(colour, art.counts[0])
  for (let p = 0; p < n * n; p++) {
    const i = art.light[p] * 3
    for (let c = 0; c < 3; c++) image.data[p * 4 + c] = byteOf(linear[i + c])
    image.data[p * 4 + 3] = art.cover[p]
  }
  return image
}

/** Paints a square in progress, `parts` of 16, see-through where there is no yarn. */
export async function paintProgress(art: SizedArt, book: { id: string; color?: string; accent?: string }, parts: number, pause?: Slice): Promise<ImageData> {
  const image = new ImageData(art.side, art.side)
  const ends = await art.ends(Math.ceil(parts / 4))
  await paintUnfinished(new Uint32Array(image.data.buffer), art.square, ends, paintOf(art.square, yarnColours(book)), parts, pause)
  return image
}

/** How many of its 16 parts a square in progress has: at least one, and never the last. */
export const partsOf = (progress: number | undefined) => Math.min(15, Math.max(1, Math.round((progress || 0) * 16)))
