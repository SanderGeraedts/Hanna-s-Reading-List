import type { RimName, SizedArt } from './loadArt'
import type { Square } from './paintBook'
import { lookOf, paintBook } from './paintBook'
import { paintOf, paintRows } from './paintSquare'
import type { Slice } from './yarnArt'

/** Lays painted squares side by side as a flat blanket, with the outer half of the border where it ends (T-0293). */

/** Painted squares are kept up to this many bytes, the longest unused one goes first. */
export const KEEP_SQUARES = 16 * 1024 * 1024

/** The painted squares, by what they look like and their size: a book seen twice is painted once. */
export class SquareStore {
  private held = new Map<string, Uint32Array>()
  bytes = 0
  constructor(private most = KEEP_SQUARES) {}

  async get(art: SizedArt, s: Square, pause?: Slice, sparkles = 10): Promise<Uint32Array> {
    const key = `${art.side}|${s.sleepRead ? sparkles : 0}|${lookOf(s).key}`
    const had = this.held.get(key)
    if (had) {
      this.held.delete(key)
      this.held.set(key, had)
      return had
    }
    const made = new Uint32Array((await paintBook(art, s, pause, sparkles)).data.buffer)
    this.held.set(key, made)
    this.bytes += made.byteLength
    for (const [k, old] of this.held) {
      if (this.bytes <= this.most || this.held.size === 1) break
      this.held.delete(k)
      this.bytes -= old.byteLength
    }
    return made
  }
  clear() {
    this.held.clear()
    this.bytes = 0
  }
}

const rimPictures = new WeakMap<SizedArt, Promise<Record<RimName, { w: number; h: number; x: number; y: number; data: Uint32Array }>>>()
/** The strips of cream outside a square, see-through beyond the yarn. */
export function rimsOf(art: SizedArt) {
  let p = rimPictures.get(art)
  if (!p) {
    p = art.rims().then((rims) => {
      const paint = paintOf(art.square, { rings: ['#efe4cd', '#efe4cd', '#efe4cd', '#efe4cd'], backing: '#4a3a3b' })
      return Object.fromEntries(
        Object.entries(rims).map(([name, r]) => {
          const data = new Uint32Array(r.art.w * r.art.h)
          paintRows(data, r.art, paint, 0, r.art.h, { side: art.side, x: r.x, y: r.y }, true)
          return [name, { w: r.art.w, h: r.art.h, x: r.x, y: r.y, data }]
        }),
      ) as Record<RimName, { w: number; h: number; x: number; y: number; data: Uint32Array }>
    })
    rimPictures.set(art, p)
  }
  return p
}

/** Which square lies at a column and row, if any. */
export type At = (col: number, row: number) => Square | undefined

/**
 * Paints `cols` x `rows` squares from (`col0`, `row0`) on, with a strip of `art.rim` px round them. In the
 * strip there is yarn only where the blanket itself ends.
 */
export async function paintFlat(art: SizedArt, at: At, col0: number, row0: number, cols: number, rows: number, store: SquareStore, pause?: Slice, sparkles = 10): Promise<ImageData> {
  const n = art.side
  const m = art.rim
  const image = new ImageData(cols * n + 2 * m, rows * n + 2 * m)
  const w = image.width
  const out = new Uint32Array(image.data.buffer)
  let rims: Awaited<ReturnType<typeof rimsOf>> | undefined
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const [col, row] = [col0 + c, row0 + r]
      const s = at(col, row)
      if (!s) continue
      const px = await store.get(art, s, pause, sparkles)
      if (pause) await pause()
      const [x, y] = [m + c * n, m + r * n]
      for (let i = 0; i < n; i++) out.set(px.subarray(i * n, (i + 1) * n), (y + i) * w + x)
      const none = (dc: number, dr: number) => !at(col + dc, row + dr)
      const names: RimName[] = []
      for (const [name, dc, dr] of [['top', 0, -1], ['bottom', 0, 1], ['left', -1, 0], ['right', 1, 0]] as const) if (none(dc, dr)) names.push(name)
      for (const [name, dc, dr] of [['top-left', -1, -1], ['top-right', 1, -1], ['bottom-left', -1, 1], ['bottom-right', 1, 1]] as const)
        if (none(dc, 0) && none(0, dr) && none(dc, dr)) names.push(name)
      // after the strip at the side, in its place
      for (const name of ['left', 'right'] as const) if (names.includes(`bottom-${name}`)) names.push(`end-${name}`)
      if (names.length) rims ??= await rimsOf(art)
      for (const name of names) if (!s.open || !/right$/.test(name) || name === 'top-right') if (rims![name]) lay(out, w, rims![name], x, y, 1, name.startsWith('end'))
      if (s.open && names.includes('right')) lay(out, w, rims!.right, x, y, 0.5)
      if (pause) await pause()
    }
  goOn(out, w, art, (c, r) => !!at(col0 + c, row0 + r), cols, rows)
  return image
}

/**
 * Two px of the neighbours round a piece: when the browser fits it a little smaller, its edge would
 * otherwise fade into nothing and show as a line. The cream there is the same in every square.
 */
function goOn(out: Uint32Array, w: number, { side: n, rim: m }: SizedArt, there: (c: number, r: number) => boolean, cols: number, rows: number) {
  const e = Math.min(2, m)
  for (let r = 0; r < rows; r++)
    for (const [c, x, from] of [[-1, m - e, n], [cols, m + cols * n, -n]]) {
      if (!there(c, r) || !there(c < 0 ? 0 : cols - 1, r)) continue
      for (let y = m + r * n; y < m + (r + 1) * n; y++) for (let i = x; i < x + e; i++) out[y * w + i] = out[y * w + i + from]
    }
  for (let c = -1; c <= cols; c++)
    for (const [r, y, from] of [[-1, m - e, n], [rows, m + rows * n, -n]]) {
      if (!there(c, r) || !there(c, r < 0 ? 0 : rows - 1)) continue
      const x0 = c < 0 ? m - e : m + c * n
      const x1 = c < 0 ? m : c === cols ? x0 + e : x0 + n
      for (let j = y; j < y + e; j++) for (let i = x0; i < x1; i++) out[j * w + i] = out[(j + from) * w + i]
    }
}

function lay(out: Uint32Array, w: number, r: { w: number; h: number; x: number; y: number; data: Uint32Array }, x: number, y: number, part = 1, whole = false) {
  for (let v = 0, p = 0; v < r.h * part; v++)
    for (let u = 0; u < r.w; u++, p++) {
      const q = (y + r.y + v) * w + x + r.x + u
      if (whole) out[q] = r.data[p]
      // two strips meet only in the inner corners of the outline: the one with more yarn wins
      else if (r.data[p] >>> 24 > out[q] >>> 24) out[q] = r.data[p]
    }
}
