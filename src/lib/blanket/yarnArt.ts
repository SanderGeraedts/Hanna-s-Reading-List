/**
 * The blanket's shared artwork (T-0293): not a picture but measurements of crocheted yarn, rendered once
 * by scripts/render-blanket.mjs. For every spot it says how much light falls there, which yarn it is and
 * how much of it is yarn at all (the rest is a hole). paintSquare.ts gives it a book's colours.
 *
 * No two rings that touch are both odd or both even. So a spot on the border of two rings needs one
 * number, the odd ring's share of its light, and its colour is mixed exactly: no fringes, no jagged edges.
 */

/** One piece of artwork, a byte per spot in each plane. */
export interface YarnArt {
  w: number
  h: number
  /** Light on the yarn (`LIGHT_OF`); in a whole hole, on what lies behind it. */
  light: Uint8Array
  /** The share of that light on odd rings (1, 3 and the cream one); of a season's shape: on its first colour. */
  odd: Uint8Array
  /** How much of the spot is yarn. */
  cover: Uint8Array
}

/** The most light any yarn gets in the render. */
const MOST = 0.85
/** The light that a byte of `light` stands for. */
export const LIGHT_OF = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2 * MOST)
export const byteOfLight = (d: number) => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, d) / MOST)))

export const emptyArt = (w: number, h: number): YarnArt => {
  const n = w * h
  return { w, h, light: new Uint8Array(n), odd: new Uint8Array(n), cover: new Uint8Array(n) }
}

/** How far this piece of work goes before the browser gets a turn. */
export type Slice = () => Promise<void> | void

/**
 * A part of the artwork at another size: every new spot is the true average of what it covers, in linear
 * light. Only ever smaller; `pause` is called after every few rows.
 */
export async function resample(src: YarnArt, from: { x: number; y: number; w: number; h: number }, w: number, h: number, pause?: Slice): Promise<YarnArt> {
  const out = emptyArt(w, h)
  if (from.w === w && from.h === h && Number.isInteger(from.x) && Number.isInteger(from.y)) {
    for (let y = 0; y < h; y++) {
      const at = (from.y + y) * src.w + from.x
      for (const k of ['light', 'odd', 'cover'] as const) out[k].set(src[k].subarray(at, at + w), y * w)
    }
    return out
  }
  const sx = from.w / w
  const sy = from.h / h
  // per column: the first spot it covers, how many, and how much of each
  const cols = spans(w, sx, from.x, src.w)
  const rows = spans(h, sy, from.y, src.h)
  const a = new Float32Array(w * 4)
  for (let y = 0; y < h; y++) {
    a.fill(0)
    let all = 0
    for (let k = 0; k < rows.many; k++) {
      const wy = rows.share[y * rows.many + k]
      if (!wy) continue
      all += wy
      const line = (rows.first[y] + k) * src.w
      for (let x = 0, o = 0; x < w; x++, o += 4) {
        for (let i = 0; i < cols.many; i++) {
          const f = cols.share[x * cols.many + i] * wy
          if (!f) continue
          const p = line + cols.first[x] + i
          const c = src.cover[p]
          const l = LIGHT_OF[src.light[p]]
          if (c) {
            const lit = l * c * f
            a[o] += lit
            a[o + 1] += lit * src.odd[p]
            a[o + 2] += c * f
          } else a[o + 3] += l * f
        }
      }
    }
    for (let x = 0, o = 0; x < w; x++, o += 4) {
      const p = y * w + x
      const c = a[o + 2] / all
      const cover = Math.round(c)
      out.cover[p] = cover
      out.light[p] = byteOfLight(cover ? a[o] / a[o + 2] : a[o + 3] / all)
      out.odd[p] = a[o] ? Math.round(a[o + 1] / a[o]) : 0
    }
    if (pause && y % 16 === 15) await pause()
  }
  return out
}

/** For each new spot the old ones it covers; the shares add up to 1. */
function spans(n: number, step: number, at: number, max: number) {
  const many = Math.ceil(step) + 1
  const first = new Int32Array(n)
  const share = new Float32Array(n * many)
  for (let i = 0; i < n; i++) {
    const [a, b] = [at + i * step, at + (i + 1) * step]
    first[i] = Math.min(max - many, Math.max(0, Math.floor(a + 1e-6)))
    for (let k = 0; k < many; k++) {
      const s = first[i] + k
      share[i * many + k] = Math.max(0, Math.min(b, s + 1) - Math.max(a, s)) / step
    }
  }
  return { many, first, share }
}
