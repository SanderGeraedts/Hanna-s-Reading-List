import { canvasOf, pen } from './canvas'
import type { Drawable } from './canvas'
import type { Drape } from './drape'
import { drapeMesh } from './drape'
import type { At } from './flatBlanket'
import { SquareStore, paintFlat } from './flatBlanket'
import type { Artwork } from './loadArt'
import { artAt } from './loadArt'
import type { Square } from './paintBook'
import { warp } from './warp'
import type { Slice } from './yarnArt'

/** How the blanket grows on the bed (D-0159): nine squares from the front edge to the back. */
export const DEEP = 9
export const HANGING = 3
/** The bed shows the newest rows; older ones lie rolled up at the foot. */
export const MOST_ROWS = 12
/** How often the end of the roll goes round. */
const TURNS = 2.6
/** The plain cream blanket is this many rows wide. */
export const PLAIN_ROWS = 8

/**
 * Where a square lies: the first at the front at the foot end (right), a row fills towards the back, and
 * the next row comes to its left. `rows` = the rows shown, `col` 0 is the leftmost.
 */
export function onBed(squares: readonly Square[], rows: number): At {
  return (col, row) => {
    const [line, place] = [rows - 1 - col, DEEP - 1 - row]
    return line < 0 || line >= rows || place < 0 || place >= DEEP ? undefined : squares[line * DEEP + place]
  }
}

/** The part of a year that lies open on the bed, and whether older rows are rolled up. */
export function bedRows<T extends Square>(squares: readonly T[]): { rows: number; squares: T[]; rolled: boolean } {
  const all = Math.ceil(squares.length / DEEP)
  const from = Math.max(0, all - MOST_ROWS)
  return { rows: all - from, squares: squares.slice(from * DEEP), rolled: from > 0 }
}

export const plainSquares = (): Square[] => Array.from({ length: PLAIN_ROWS * DEEP }, (_, i) => ({ id: `plain${i}`, plain: true }))

export interface BedJob {
  /** What lies open, first one first; at most `MOST_ROWS` rows. */
  squares: Square[]
  drape: Drape
  /** The older rows, rolled up. */
  roll?: Drape
  /** Device px per unit of the drapes. */
  scale: number
}

/** Paints the blanket draped by six points. */
export async function paintBed(art: Artwork, { squares, drape, roll, scale }: BedJob, pause?: Slice): Promise<{ picture: Drawable; x: number; y: number }> {
  const rows = Math.ceil(squares.length / DEEP)
  const store = new SquareStore(4 * 1024 * 1024)
  // a little larger than it is seen, so it stays crisp when it is laid over the bed
  const side = Math.max(12, Math.round(((drape.fold[1][0] - drape.fold[0][0]) / rows) * scale * 1.5))
  const sized = await artAt(art, side, pause)
  const lay = async (from: readonly Square[], n: number, d: Drape, round: boolean) => {
    const flat = await paintFlat(sized, onBed(from, n), 0, 0, n, DEEP, store, pause, 0)
    await pause?.()
    return warp(flat, drapeMesh(d, n, DEEP - HANGING, HANGING, sized.rim / sized.side, scale, round), pause)
  }
  const open = await lay(squares, rows, drape, false)
  if (!roll) return { picture: canvasOf(open.image), x: open.x, y: open.y }

  const round = await lay(squares.slice(0, DEEP), 1, roll, true)
  const [x, y] = [Math.min(open.x, round.x), Math.min(open.y, round.y)]
  const end = round.image.width * 0.62
  const picture = canvasOf(null, Math.max(open.x + open.image.width, round.x + round.image.width) - x, Math.max(open.y + open.image.height, round.y + round.image.height) - y + Math.ceil(end))
  const g = pen(picture)
  g.drawImage(canvasOf(open.image), open.x - x, open.y - y)
  // its end, tucked under the hem: the layers of cream edge as one spiral
  const r = round.image.width / 2
  const [cx, cy, flat] = [round.x - x + r, round.y - y + round.image.height - end * 0.3, 0.72]
  g.save()
  g.translate(cx, cy)
  g.scale(0.98, flat)
  g.rotate(-0.25)
  g.shadowColor = 'rgba(50,22,14,.6)'
  g.shadowBlur = r * 0.35
  g.shadowOffsetY = r * 0.12
  g.fillStyle = '#c3ab83'
  g.beginPath()
  g.arc(0, 0, r, 0, 7)
  g.fill()
  g.shadowColor = 'transparent'
  const spiral = (colour: string, wide: number, up: number) => {
    g.strokeStyle = colour
    g.lineWidth = r * wide
    g.lineCap = 'round'
    g.beginPath()
    for (let i = 0; i <= 90; i++) {
      const t = i / 90
      const [turn, out] = [t * TURNS * 6.2832, r * (0.06 + 0.83 * t)]
      g.lineTo(Math.cos(turn) * out - up * r, Math.sin(turn) * out - up * r)
    }
    g.stroke()
  }
  spiral('#7d6447', 0.3, 0)
  spiral('#e6d9bf', 0.21, 0)
  spiral('#f3ead6', 0.08, 0.03)
  g.restore()
  g.shadowColor = 'rgba(50,22,14,.85)'
  g.shadowBlur = round.image.width * 0.4
  g.shadowOffsetX = -round.image.width * 0.14
  g.drawImage(canvasOf(round.image), round.x - x, round.y - y)
  return { picture, x, y }
}
