import { PICTURE, foldMesh, foldOf, innerEdge, layMesh, project } from './basketFold'
import type { Drawable } from './canvas'
import { canvasOf, pen } from './canvas'
import { SquareStore, paintFlat } from './flatBlanket'
import { BASKET } from './blanketArt'
import type { Artwork } from './loadArt'
import { artAt } from './loadArt'
import { paintBall, paintProgress } from './paintBook'
import type { Square } from './paintBook'
import type { Slice } from './yarnArt'
import { warp } from './warp'
import type { Placed } from './warp'
import { yarnColours } from './yarnColours'

/** The wool basket with its squares, balls and hook, put together from shared pieces (T-0293, D-0159). */

export interface InBasket {
  id: string
  color?: string
  accent?: string
  /** 1 to 15 parts of 16 (`partsOf`). */
  parts: number
}

/** Where up to six balls lie, in the model's units, and how large: the front book's ball first. */
const BALLS = [
  { name: 'ball', at: [-0.095, 0.235, 0.045], r: 0.1 },
  { name: 'ball2', at: [0.13, 0.225, 0.015], r: 0.092 },
  { name: 'ball3', at: [0.035, 0.245, -0.1], r: 0.1 },
  { name: 'ball2', at: [-0.14, 0.24, -0.12], r: 0.088 },
  { name: 'ball', at: [0.175, 0.235, -0.11], r: 0.082 },
  { name: 'ball3', at: [0.045, 0.36, -0.05], r: 0.084 },
] as const
/** While squares wait at the back right, the wool lies round them: they lean on it, below the rim. */
const UNDER_PILE = [
  BALLS[0],
  { name: 'ball2', at: [0.085, 0.165, 0.115], r: 0.088 },
  { name: 'ball3', at: [0.195, 0.185, 0.035], r: 0.08 },
  { name: 'ball2', at: [-0.16, 0.215, -0.1], r: 0.085 },
  { name: 'ball', at: [-0.045, 0.2, -0.16], r: 0.08 },
  { name: 'ball3', at: [-0.205, 0.18, 0.01], r: 0.075 },
] as const
const CREAM_WOOL = '#dccdae'
/** The balls in the basket: one per book, and beside squares that wait at least three, so these never lie on nothing. */
export function ballsIn(colours: readonly string[], waiting: boolean) {
  const all = colours.length ? [...colours] : [CREAM_WOOL, CREAM_WOOL, CREAM_WOOL]
  if (waiting) while (all.length < 3) all.push(CREAM_WOOL)
  return (waiting ? UNDER_PILE : BALLS).slice(0, all.length).map((b, i) => ({ ...b, colour: all[i] }))
}
/** How many of this year's finished squares lie there: the newest, and the edges of three more. */
const PILE = 4

/** A folded piece as something that can be drawn, and where. */
interface Piece {
  c: Drawable
  x: number
  y: number
}
const pieceOf = (p: Placed): Piece => ({ c: canvasOf(p.image), x: p.x, y: p.y })

/** Draws the shadow of a picture without the picture. */
function shadowOf(g: ReturnType<typeof pen>, { c, x, y }: Piece, dx: number, dy: number, blur: number, colour: string) {
  g.save()
  g.shadowColor = colour
  g.shadowBlur = blur
  // far outside the picture itself, so that only its shadow falls in it
  g.shadowOffsetX = dx + g.canvas.width * 2
  g.shadowOffsetY = dy
  g.drawImage(c, x - g.canvas.width * 2, y)
  g.restore()
}

/**
 * The basket `width` device px wide (`PICTURE` is its shape), see-through round it. `books` in the order
 * of reading: the last read one first, in front. `waiting` are this year's finished squares, oldest first.
 */
export async function paintBasket(art: Artwork, pieces: { basket: ImageBitmap; hook: ImageBitmap }, books: InBasket[], waiting: Square[], width: number, pause?: Slice): Promise<Drawable> {
  const k = width / PICTURE.w
  const out = canvasOf(null, width, Math.round(PICTURE.h * k))
  const g = pen(out)
  g.imageSmoothingQuality = 'high'
  const stand = (im: ImageBitmap, [x, y, w, h]: readonly number[], to = g) => to.drawImage(im, x * k, y * k, w * k, h * k)
  stand(pieces.basket, BASKET.basket)

  // the squares: painted flat a little larger than they are seen, then folded over the edge
  const folds: { inner: Piece; outer: Piece }[] = []
  const flat = books.length ? await artAt(art, Math.min(art.side, Math.round(0.375 * 1.25 * width)), pause) : null
  for (const [i, b] of books.slice(0, 3).entries()) {
    const square = await paintProgress(flat!, b, b.parts, pause)
    await pause?.()
    const mesh = foldMesh(foldOf(i, b.parts), k)
    const inner = pieceOf(await warp(square, mesh, pause, 0, mesh.inner))
    const outer = pieceOf(await warp(square, mesh, pause, mesh.inner))
    folds.push({ inner, outer })
  }
  for (const f of folds) g.drawImage(f.inner.c, f.inner.x, f.inner.y)

  // the wool lies inside: behind the front edge
  const wool = canvasOf(null, out.width, out.height)
  const w = pen(wool)
  w.imageSmoothingQuality = 'high'
  const edge = innerEdge(k)
  w.beginPath()
  w.moveTo(edge[0].x, -9)
  for (const p of edge) w.lineTo(p.x, p.y)
  w.lineTo(edge[edge.length - 1].x, -9)
  w.clip()
  const balls = ballsIn(books.map((b) => yarnColours(b).main), waiting.length > 0)
  // on the wool at the back right: after what lies behind it, before the balls in front
  const pile = async () => {
    const few = waiting.slice(-PILE)
    if (!few.length) return
    const own = await artAt(art, Math.min(art.side, Math.round(0.24 * 1.25 * width)), pause)
    for (const [i, s] of few.entries()) {
      const under = few.length - 1 - i
      const flat1 = await paintFlat(own, (c, r) => (c || r ? undefined : s), 0, 0, 1, 1, new SquareStore(), pause, 5)
      const p = pieceOf(await warp(flat1, layMesh(under, k), pause))
      shadowOf(w, p, 2 * k, 4 * k, 6 * k, 'rgba(64,34,24,.6)')
      w.drawImage(p.c, p.x, p.y)
    }
  }
  let piled = false
  for (const b of balls.sort((p, q) => p.at[2] - q.at[2])) {
    if (!piled && b.at[2] > -0.06) {
      piled = true
      await pile()
    }
    const p = project(b.at)
    const side = project([b.at[0] + b.r, b.at[1], b.at[2]])
    // the picture of the ball has a little air round it
    const d = (side.x - p.x) * 2 * k * 1.075
    const ball = canvasOf(await paintBall(art.balls[b.name], b.colour, Math.round(d)))
    await pause?.()
    const [x, y] = [p.x * k - d / 2, p.y * k - d / 2]
    w.save()
    w.shadowColor = 'rgba(74,44,30,.5)'
    w.shadowBlur = d * 0.12
    w.shadowOffsetX = d * 0.05
    w.shadowOffsetY = d * 0.07
    w.drawImage(ball, x, y, d, d)
    w.restore()
  }
  if (!piled) await pile()
  g.drawImage(wool, 0, 0)
  stand(pieces.hook, BASKET.hook)

  // each square throws its shadow on the basket only, never on the room behind it
  const shade = canvasOf(null, out.width, out.height)
  const s = pen(shade)
  for (const f of folds) shadowOf(s, f.outer, 7 * k, 11 * k, 12 * k, 'rgba(64,34,24,.62)')
  s.globalCompositeOperation = 'destination-in'
  stand(pieces.basket, BASKET.basket, s)
  g.drawImage(shade, 0, 0)
  // the ones at the sides first: the front one lies over them
  for (const f of [...folds].reverse()) g.drawImage(f.outer.c, f.outer.x, f.outer.y)
  return out
}
