import type { Drawable } from '../blanket/canvas'
import { canvasOf, pen } from '../blanket/canvas'
import { layFlat } from '../blanket/flatBlanket'
import type { SizedArt, SquareSheet } from '../blanket/loadArt'
import { artAt, openSheet } from '../blanket/loadArt'
import type { Lay } from '../blanket/paintSquare'
import { LINEAR_OF, pack, paintOf, paintRows, paintShape } from '../blanket/paintSquare'
import type { Slice } from '../blanket/yarnArt'
import { CREAM, step } from '../blanket/yarnColours'
import { NIGHT_ART, NIGHT_SHEET } from './nightArt'
import type { QuiltSheepKind } from './quiltYarn'
import { PATCH, PICTURE_AT, QUILT_COLS, SHEEP_YARN, sheepSpots } from './quiltYarn'

/**
 * Paints the Night page's sheep quilt (T-0302, D-0163) with the blanket's yarn painter, from artwork of its
 * own. Fetched by painter.ts only for a quilt, so the blanket never loads any of it. The numbers are in
 * docs/task-notes/T-0302.md.
 */

export interface QuiltSquareJob {
  /** 1 to 12 */
  month: number
  /** One per night; `tilt` = which of the three ways a plain sheep leans. */
  sheep: { kind: QuiltSheepKind; tilt: number }[]
}
export interface QuiltJob {
  /** Device px per square. */
  px: number
  /** Without any it is January's cream strip. */
  squares: QuiltSquareJob[]
  /** Lying on the grass: a breath of moonlight on it. */
  onGrass?: boolean
  /** Also as a file, for a drawing. */
  file?: boolean
}

/** Five rings in the month's colour, then the cream join. A little darker than the blanket's yarn, as in the approved picture: the pale sheep stand out more. */
export const QUILT_LAY: Lay = { odd: [1.8, 3.8], even: [2.8, 4.8], yarns: 6, darker: 4, specks: true }
/** So much lighter or darker than the month is each ring, from the middle out. */
const RING_STEPS = [0.05, -0.02, 0.02, -0.04, -0.01]
/** Dark grass, through the holes. */
const GRASS = '#2f4639'
/** Below this many px per square a hole is only a speck: together they would turn the quilt grey, and its joins would be lost. */
export const SMALL_SQUARE = 100
/** So much lighter is January's cream strip. */
const STRIP_LIGHT = 1.4
const MOONLIGHT = '#eceef8'

type Colours = readonly [string, string?]
type Piece = readonly [name: string, colours: Colours]
/** Each month's picture, January first, from below to above; the first piece brings the shadow of all. */
export const PICTURES: readonly (readonly Piece[])[] = [
  [['winter', ['#ffffff', '#dfeaf6']]],
  [['heart', ['#c25b7e']]],
  [['tulip', ['#e48aa6', '#3f6b45']]],
  [['drop', ['#5f78b0', '#fbf4e4']]],
  [['spring', ['#fbf4e4', '#e0b04a']]],
  [['summer', ['#f2c14e', '#e8a23c']]],
  [['berry', ['#d0566e', '#5e7f58']], ['seeds', ['#fbf4e4']]],
  [['shell', ['#f2b694', '#c98662']]],
  [['apple', ['#c9584f', '#5e7f58']]],
  [['pumpkin', ['#d9783a', '#6b4a2a']]],
  [['autumn', ['#b86b3c', '#fbf4e4']]],
  [['trunk', ['#6b4a2a']], ['fir', ['#4f7a5c', '#e0b04a']]],
]

let sheet: Promise<SquareSheet<string>> | undefined
/** One download; a failed one is tried again the next time. */
function loadSheet() {
  sheet ??= read()
  sheet.catch(() => (sheet = undefined))
  return sheet
}
async function read(): Promise<SquareSheet<string>> {
  const { side, rim, pad, at } = NIGHT_SHEET
  const { read: piece, rims, close } = await openSheet('night', at, NIGHT_ART)
  const shapes: SquareSheet<string>['shapes'] = {}
  for (const name of Object.keys(at)) if (!/^square$|^rim-|-shade$/.test(name)) shapes[name] = { art: await piece(name), shade: at[`${name}-shade`] && (await piece(`${name}-shade`)) }
  const out = { side, rim, pad, square: await piece('square'), rims: await rims(), shapes, lay: QUILT_LAY }
  close()
  return out
}

type NightArt = SizedArt<string>
const sized = new Map<number, Promise<NightArt>>()
function artOf(px: number, pause?: Slice): Promise<NightArt> {
  let art = sized.get(px)
  if (!art) {
    art = loadSheet().then((a) => artAt(a, px, pause))
    art.catch(() => sized.delete(px))
    sized.set(px, art)
    // the scene's size and the share picture's
    if (sized.size > 2) sized.delete(sized.keys().next().value!)
  }
  return art
}

export const paintQuilt = async (job: QuiltJob, pause?: Slice) => paintQuiltWith(await artOf(job.px, pause), job, pause)

/** The painting itself; `rim` = how much of the picture lies outside the squares on every side. */
export async function paintQuiltWith(art: NightArt, job: QuiltJob, pause?: Slice): Promise<{ picture: ImageData | Drawable; side: number; rim: number }> {
  const strip = !job.squares.length
  const squares: (QuiltSquareJob | null)[] = strip ? Array(QUILT_COLS).fill(null) : job.squares
  const at = (c: number, r: number): { of: QuiltSquareJob | null; open?: boolean } | undefined => (c >= 0 && r >= 0 && c < QUILT_COLS && r * QUILT_COLS + c < squares.length ? { of: squares[r * QUILT_COLS + c] } : undefined)
  const rows = Math.ceil(squares.length / QUILT_COLS)
  const small = job.px < SMALL_SQUARE
  const flat = await layFlat(art, at, QUILT_COLS, rows, (s) => paintMonth(art, s.of, small, pause), pause)
  if (!small && !job.onGrass) return { picture: flat, side: art.side, rim: art.rim }
  // room for the stitches, which are thicker than the join itself
  const rim = small ? Math.ceil(art.side * 0.09) : art.rim
  const picture = canvasOf(null, QUILT_COLS * art.side + 2 * rim, rows * art.side + 2 * rim)
  const g = pen(picture)
  g.drawImage(canvasOf(flat), rim - art.rim, rim - art.rim)
  if (small) stitches(g, art.side, rim, (c, r) => !!at(c, r), rows)
  if (job.onGrass) moonlit(g, picture)
  return { picture, side: art.side, rim }
}

/** One month: its square, its picture and its sheep. `null` is a square of the cream strip. */
export async function paintMonth(art: NightArt, sq: QuiltSquareJob | null, small: boolean, pause?: Slice): Promise<Uint32Array> {
  const n = art.side
  const own = sq ? PATCH[sq.month - 1] : CREAM
  const out = new Uint32Array(n * n)
  const paint = paintOf(art.square, { rings: RING_STEPS.map((d) => step(own, sq ? 0.06 : 0, d)), backing: small || !sq ? step(own, sq ? 0.06 : 0, -0.04) : GRASS })
  for (let y = 0; y < n; y += 128) {
    if (y && pause) await pause()
    paintRows(out, art.square, paint, y, Math.min(n, y + 128))
  }
  if (!sq) {
    // pale yarn is painted darker than its colour, which alone on the grass looks grey: as cream as its joins
    const lit = (v: number) => LINEAR_OF[v & 255] * STRIP_LIGHT
    for (let p = 0; p < out.length; p++) out[p] = pack(lit(out[p]), lit(out[p] >> 8), lit(out[p] >> 16))
    return out
  }
  const lay = async (name: string, [one, two = one]: Colours, x: number, y: number, shaded: boolean) => {
    const shape = await art.shape(name)
    paintShape(out, n, shape, [one, two], Math.round(x * n - shape.w / 2), Math.round(y * n - shape.h / 2), shaded)
  }
  for (const [i, [name, colours]] of PICTURES[sq.month - 1].entries()) await lay(name, colours, PICTURE_AT, PICTURE_AT, !i)
  const spots = sheepSpots(sq.sheep.length)
  for (const [i, { x, y }] of spots.entries()) {
    const { kind, tilt } = sq.sheep[i]
    const { wool, stripe, edge, star, face } = SHEEP_YARN[kind]
    // rare ones stand straight, inside their edge
    if (edge) await lay('edge', [edge], x, y, true)
    if (stripe) {
      await lay('stripes', [wool, stripe], x, y, false)
      await lay('head', [face], x, y, false)
    } else await lay(`sheep${edge ? 1 : tilt}`, [wool, face], x, y, !edge)
    if (star) await lay('star', [star], x, y, true)
    if (pause && i % 8 === 7) await pause()
  }
  return out
}

/** Seven thick stitches per side of a square, over the joins and along the border: what makes a small quilt read as crochet. */
function stitches(g: CanvasRenderingContext2D, side: number, rim: number, has: (c: number, r: number) => boolean, rows: number) {
  const many = 7
  const stitch = (x: number, y: number, upright: boolean) => {
    const [long, thick] = [0.075 * side, 0.05 * side]
    for (const [colour, down] of [['#a89a80', 0.03], ['#f3e9d3', 0]] as const) {
      g.fillStyle = colour
      g.beginPath()
      g.ellipse(rim + x * side, rim + (y + down) * side, upright ? thick : long, upright ? long : thick, 0, 0, 7)
      g.fill()
    }
  }
  for (let r = 0; r <= rows; r++) for (let c = 0; c < QUILT_COLS; c++) if (has(c, r) || has(c, r - 1)) for (let i = 0; i < many; i++) stitch(c + (i + 0.5) / many, r, false)
  for (let c = 0; c <= QUILT_COLS; c++) for (let r = 0; r < rows; r++) if (has(c, r) || has(c - 1, r)) for (let i = 0; i < many; i++) stitch(c, r + (i + 0.5) / many, true)
}

function moonlit(g: CanvasRenderingContext2D, c: Drawable) {
  const shape = canvasOf(null, c.width, c.height)
  pen(shape).drawImage(c, 0, 0)
  g.globalCompositeOperation = 'multiply'
  g.fillStyle = MOONLIGHT
  g.fillRect(0, 0, c.width, c.height)
  g.globalCompositeOperation = 'destination-in'
  g.drawImage(shape, 0, 0)
  g.globalCompositeOperation = 'source-over'
}
