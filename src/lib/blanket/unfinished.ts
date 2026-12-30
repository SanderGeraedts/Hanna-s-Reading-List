import type { Paint, SquareArt } from './paintSquare'
import { SIDE, evenRing, oddRing, pack } from './paintSquare'
import type { Slice, YarnArt } from './yarnArt'
import { resample } from './yarnArt'

/**
 * A square still being crocheted (T-0293, §6 of the design): 16 parts, four rings of four sides, top,
 * left, bottom, right. Where the last side ends there is no corner yet but loose stitches: each ring has
 * its own small pieces of artwork for that, the rest comes from the whole square.
 */

export const CORNERS = ['tl', 'tr', 'bl', 'br'] as const
export type Corner = (typeof CORNERS)[number]
/** The two sides that meet in a corner, as places in top, left, bottom, right. */
const SIDES_AT: Record<Corner, readonly [number, number]> = { tl: [0, 1], tr: [0, 3], bl: [1, 2], br: [2, 3] }

export const endName = (ring: number, corner: Corner) => `end${ring}${corner}`

/** The pieces' places are whole numbers in this many parts of the square's side, so they fit at any size. */
export const GRID = 144
/** The box of a ring's corner, in those parts. */
export function endBox(ring: number, corner: Corner): { x: number; y: number; size: number } {
  const unit = GRID / SIDE
  const from = ring === 1 ? 0 : Math.floor((ring + 0.3 - 1.75) * unit)
  const to = Math.ceil((ring + 0.3 + 0.35) * unit)
  const half = GRID / 2
  return { x: corner[1] === 'l' ? half - to : half + from, y: corner[0] === 't' ? half - to : half + from, size: to - from }
}

export type Ends = Record<Corner, { art: YarnArt; x: number; y: number }>

/** The four loose ends of one ring for squares of `n` spots. */
export async function endsAt(pieces: Record<string, YarnArt>, ring: number, n: number): Promise<Ends> {
  const out = {} as Ends
  for (const corner of CORNERS) {
    const box = endBox(ring, corner)
    const piece = pieces[endName(ring, corner)]
    const k = n / GRID
    const [x, y] = [Math.ceil(box.x * k - 1e-6), Math.ceil(box.y * k - 1e-6)]
    const w = Math.floor((box.x + box.size) * k + 1e-6) - x
    const h = Math.floor((box.y + box.size) * k + 1e-6) - y
    const f = piece.w / (box.size * k)
    out[corner] = { art: await resample(piece, { x: (x - box.x * k) * f, y: (y - box.y * k) * f, w: w * f, h: h * f }, w, h), x, y }
  }
  return out
}

/** Paints the first `parts` of 16, without cream, see-through round it and in its holes. */
export async function paintUnfinished(out: Uint32Array, art: SquareArt, ends: Ends, paint: Paint, parts: number, pause?: Slice): Promise<void> {
  const n = art.w
  const ring = Math.ceil(parts / 4)
  const sides = parts - (ring - 1) * 4
  const boxes = CORNERS.map((c) => {
    const e = ends[c]
    const there = SIDES_AT[c].filter((s) => s < sides).length
    return { ...e, there }
  })
  for (let y = 0, p = 0; y < n; y++) {
    if (pause && y % 32 === 31) await pause()
    const dy = ((y + 0.5) / n - 0.5) * SIDE
    for (let x = 0; x < n; x++, p++) {
      const dx = ((x + 0.5) / n - 0.5) * SIDE
      const d = Math.max(Math.abs(dx), Math.abs(dy))
      let from: YarnArt = art
      let q = p
      let own = (Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 0 : 2) : dx < 0 ? 1 : 3) < sides
      for (const b of boxes) {
        if (x < b.x || y < b.y || x >= b.x + b.art.w || y >= b.y + b.art.h) continue
        own = b.there > 0
        if (b.there === 1) {
          from = b.art
          q = (y - b.y) * b.art.w + x - b.x
        }
        break
      }
      out[p] = 0
      const cover = from.cover[q]
      if (!cover) continue
      const [r1, r2] = [oddRing(d), evenRing(d)]
      const there = (r: number) => r < ring || (r === ring && own)
      const o = from.odd[q] / 255
      const f = there(r1) ? o : 0
      const g = there(r2) ? 1 - o : 0
      const all = f + g
      if (all < 0.004) continue
      const [a, b] = [paint.tables[r1].linear, paint.tables[r2].linear]
      const i = from.light[q] * 3
      const v = pack((f * a[i] + g * b[i]) / all, (f * a[i + 1] + g * b[i + 1]) / all, (f * a[i + 2] + g * b[i + 2]) / all)
      out[p] = ((v & 0xffffff) | (Math.round(cover * all) << 24)) >>> 0
    }
  }
}
