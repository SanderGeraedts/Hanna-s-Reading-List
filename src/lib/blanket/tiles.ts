import { SHEETS } from './blanketArt'
import type { At } from './flatBlanket'
import type { ArtSize } from './loadArt'
import type { Painted, Painter } from './painter'
import { makePainter } from './painter'

/**
 * The blanket opened big (T-0293): only what is near the view is painted, in tiles of a few squares, by
 * a painter that doesn't hold up the page (painter.ts). After zooming the old tiles stay, stretched, until the
 * sharp ones lie over them.
 */

/** All tiles together stay under this many bytes; phones refuse a page much more than a few hundred MB. */
export const MOST_BYTES = 48 * 1024 * 1024
/** The small whole blanket under them is part of that. */
const MOST_UNDER = 5 * 1024 * 1024
/** A tile is at most about this many device px wide, or one square. */
const TILE = 640

interface View {
  x: number
  y: number
  w: number
  h: number
}
interface Tile {
  key: string
  canvas: HTMLCanvasElement
  bytes: number
  /** Its place in the blanket, in CSS px of its own level. */
  at: View
}
interface Level {
  side: number
  layer: HTMLDivElement
  tiles: Map<string, Tile>
  /** The artwork it is painted with, and what it should have: `large` when squares are larger than the small one. */
  has?: ArtSize
}

export class BlanketTiles {
  private level?: Level
  private old: Level[] = []
  private large = false
  private seen: View = { x: 0, y: 0, w: 0, h: 0 }
  /** The whole blanket, small and once: it lies under everything, so a fast swipe never meets a bare place. */
  private under?: { side: number; canvas: HTMLCanvasElement }
  private version = 0
  private running = false
  private gone = false
  /** The most bytes the tiles ever held at once. */
  peak = 0
  /** Called when everything in view is painted, with the artwork it was painted with. */
  onWhole?: (size: ArtSize) => void
  onFail?: (e: unknown) => void

  constructor(
    private host: HTMLElement,
    private at: At,
    private cols: number,
    private rows: number,
    private dpr: number,
    private painter: Painter = makePainter(),
  ) {}

  /** Another size of the squares, in CSS px. Call `look` after it. */
  zoom(side: number): void {
    const layer = document.createElement('div')
    layer.style.cssText = 'position:absolute;left:0;top:0;transform-origin:0 0'
    this.host.append(layer)
    if (this.level) {
      if (this.level.tiles.size) this.old.push(this.level)
      else this.drop(this.level)
    }
    // one stretched layer under the new one is enough
    while (this.old.length > 1) this.drop(this.old.shift()!)
    for (const l of this.old) l.layer.style.transform = `scale(${side / l.side})`
    this.level = { side, layer, tiles: new Map() }
    this.stretch(side)
  }

  /** `at` gives other squares now: all is painted again, and what is there stays until the new lies over it. */
  renew(): void {
    if (!this.level) return
    this.version++
    this.dropUnder()
    this.zoom(this.level.side)
    this.look(this.seen)
  }

  /** While she pinches: everything stretched to this size, nothing painted. `zoom` ends it. */
  stretchTo(side: number): void {
    for (const l of [...this.old, ...(this.level ? [this.level] : [])]) l.layer.style.transform = `scale(${side / l.side})`
    this.stretch(side)
  }

  private stretch(side: number) {
    if (this.under) this.under.canvas.style.transform = `scale(${side / this.under.side})`
  }

  private async paintUnder(): Promise<void> {
    // 48 px per square, less for a very long blanket
    const side = Math.min(48, Math.floor(Math.sqrt(MOST_UNDER / 4 / this.cols / this.rows)))
    const { version } = this
    const piece = await this.piece('small', side, 0, 0, this.cols, this.rows)
    if (this.gone || !this.level || version !== this.version) return piece.bitmap.close()
    const canvas = canvasOf(piece)
    canvas.style.cssText = `position:absolute;left:0;top:0;transform-origin:${piece.rim}px ${piece.rim}px;margin:${-piece.rim}px;clip-path:inset(${piece.rim}px)`
    // without its border: that is blurred at this size, and would show as a glow round the sharp one
    this.under = { side, canvas }
    this.stretch(this.level.side)
    this.host.prepend(canvas)
  }

  private piece(size: ArtSize, px: number, col: number, row: number, cols: number, rows: number, ): Promise<Painted> {
    const squares = []
    for (let r = -1; r <= rows; r++) for (let c = -1; c <= cols; c++) squares.push(this.at(col + c, row + r))
    // the sparkles twinkle, so they lie over the yarn (Sparkles.tsx)
    return this.painter.paint({ do: 'piece', size, px, cols, rows, squares, sparkles: 0 })
  }

  /** The part of the blanket in view, in CSS px from its top left. */
  look(view: View): void {
    this.seen = view
    if (!this.running) void this.run()
  }

  close(): void {
    this.gone = true
    if (this.level) this.drop(this.level)
    this.old.forEach((l) => this.drop(l))
    this.old = []
    this.level = undefined
    this.dropUnder()
    this.painter.close()
  }

  private dropUnder() {
    if (!this.under) return
    this.under.canvas.width = this.under.canvas.height = 0
    this.under.canvas.remove()
    this.under = undefined
  }

  bytes(): number {
    let n = this.under ? this.under.canvas.width * this.under.canvas.height * 4 : 0
    for (const l of [...this.old, ...(this.level ? [this.level] : [])]) for (const t of l.tiles.values()) n += t.bytes
    return n
  }

  private drop(l: Level) {
    for (const t of l.tiles.values()) free(t)
    l.tiles.clear()
    l.layer.remove()
  }

  /** The tiles within `air` of the view, the nearest to its middle first. */
  private near(l: Level, across: number, air: number): string[] {
    const step = across * l.side
    const { x, y, w, h } = this.seen
    const [c0, c1] = [Math.max(0, Math.floor((x - air) / step)), Math.min(Math.ceil(this.cols / across) - 1, Math.floor((x + w + air) / step))]
    const [r0, r1] = [Math.max(0, Math.floor((y - air) / step)), Math.min(Math.ceil(this.rows / across) - 1, Math.floor((y + h + air) / step))]
    const out: [number, string][] = []
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) out.push([Math.hypot((c + 0.5) * step - x - w / 2, (r + 0.5) * step - y - h / 2), `${c},${r}`])
    return out.sort((a, b) => a[0] - b[0]).map((t) => t[1])
  }

  private async run() {
    this.running = true
    try {
      while (!this.gone && (await this.next()));
    } catch (e) {
      if (!this.gone) this.onFail?.(e)
    }
    this.running = false
  }

  /** Paints the tile that is needed most. False when there is nothing left to do. */
  private async next(): Promise<boolean> {
    const l = this.level
    if (!l || !this.seen.w) return false
    const px = Math.round(l.side * this.dpr)
    const across = Math.max(1, Math.floor(TILE / px))
    // until the large artwork is there, the small one enlarged
    const want: ArtSize = px > SHEETS.small.side ? 'large' : 'small'
    const size: ArtSize = want === 'large' && this.large ? 'large' : 'small'
    l.has = size
    const spots = Math.min(px, SHEETS[size].side)
    const key = (t: string) => `${size}:${t}`
    const view = this.near(l, across, 0)
    let todo = view.find((t) => !l.tiles.has(key(t)))
    if (!todo) {
      // the view is whole: what lay under it can go, and the tiles of the small artwork
      this.old.forEach((o) => this.drop(o))
      this.old = []
      for (const [k, t] of l.tiles)
        if (!k.startsWith(size)) {
          free(t)
          l.tiles.delete(k)
        }
      this.onWhole?.(size)
      if (!this.under) {
        await this.paintUnder()
        return true
      }
      if (want === 'large' && size === 'small') {
        await this.painter.load('large')
        this.large = true
        return true
      }
      todo = this.near(l, across, this.seen.h * 0.6).find((t) => !l.tiles.has(key(t)))
      if (!todo) return false
      const need = bytesOf(across * spots, spots)
      // nothing is painted ahead when that would push out what is still near
      if (!this.room(l, need, new Set(this.near(l, across, this.seen.h * 0.6).map(key)))) return false
    } else this.room(l, bytesOf(across * spots, spots), new Set(view.map(key)))
    const [c, r] = todo.split(',').map(Number)
    const [w, h] = [Math.min(across, this.cols - c * across), Math.min(across, this.rows - r * across)]
    const piece = await this.piece(size, px, c * across, r * across, w, h)
    if (l !== this.level || this.gone) {
      piece.bitmap.close()
      return !this.gone
    }
    const canvas = canvasOf(piece)
    const k = l.side / piece.side
    const out = piece.rim * k
    // moved and scaled, not laid out: a browser may round a place to whole CSS px, and then neighbours no longer fit
    canvas.style.cssText = `position:absolute;left:0;top:0;transform-origin:0 0;transform:translate(${c * across * l.side - out}px,${r * across * l.side - out}px) scale(${k})`
    l.layer.append(canvas)
    l.tiles.set(key(todo), { key: key(todo), canvas, bytes: canvas.width * canvas.height * 4, at: { x: c * across * l.side, y: r * across * l.side, w: w * l.side, h: h * l.side } })
    this.peak = Math.max(this.peak, this.bytes())
    return true
  }

  /** Whether everything in view is painted as sharp as it gets. */
  get whole(): boolean {
    const l = this.level
    if (!l?.has) return false
    const across = Math.max(1, Math.floor(TILE / Math.round(l.side * this.dpr)))
    return this.near(l, across, 0).every((t) => l.tiles.has(`${l.has}:${t}`))
  }

  /** Makes room for `need` bytes by dropping tiles that aren't `kept`, the oldest first. */
  private room(l: Level, need: number, kept: Set<string>): boolean {
    let bytes = this.bytes()
    const v = this.seen
    // first what is out of sight in the stretched layer below
    for (const o of this.old)
      for (const [k, t] of o.tiles) {
        if (bytes + need <= MOST_BYTES) return true
        const s = l.side / o.side
        const { x, y, w, h } = t.at
        if (x * s < v.x + v.w && (x + w) * s > v.x && y * s < v.y + v.h && (y + h) * s > v.y) continue
        free(t)
        o.tiles.delete(k)
        bytes -= t.bytes
      }
    for (const [k, t] of l.tiles) {
      if (bytes + need <= MOST_BYTES) return true
      if (kept.has(k)) continue
      free(t)
      l.tiles.delete(k)
      bytes -= t.bytes
    }
    return bytes + need <= MOST_BYTES
  }
}

/** The painted piece moves into the canvas as it is, without a copy. */
function canvasOf(piece: Painted): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = piece.bitmap.width
  canvas.height = piece.bitmap.height
  canvas.getContext('bitmaprenderer')!.transferFromImageBitmap(piece.bitmap)
  return canvas
}

/** A tile's bytes with the strip for the border round it. */
const bytesOf = (wide: number, spots: number) => (wide + 2 * Math.ceil((spots * SHEETS.large.rim) / SHEETS.large.side)) ** 2 * 4

/** A canvas gives its memory back at once when it has no size; otherwise a phone waits. */
function free(t: Tile) {
  t.canvas.width = t.canvas.height = 0
  t.canvas.remove()
}
