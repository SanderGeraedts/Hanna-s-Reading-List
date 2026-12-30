import { BLANKET_ART, SHEETS } from './blanketArt'
import type { Sheet } from './blanketArt'
import type { Lay, ShapeArt, SquareArt } from './paintSquare'
import { shapeArt, squareArt } from './paintSquare'
import type { Slice, YarnArt } from './yarnArt'
import { emptyArt, resample } from './yarnArt'
import { CORNERS, endName, endsAt } from './unfinished'
import type { Ends } from './unfinished'
import type { Season } from '../garden/seasons'

/** Fetches the shared yarn (T-0293) and gives it out at the size a view needs. Only in the browser. */

export type ArtSize = 'small' | 'large'
/** `winter` is the approved shape; `winter2` the same one turned, for a version of §2 of the design. */
export type Shape = Season | 'winter2' | 'spring3' | 'summer2' | 'autumn2' | 'autumn3' | 'moon'
const SHAPES: readonly Shape[] = ['winter', 'winter2', 'spring', 'spring3', 'summer', 'summer2', 'autumn', 'autumn2', 'autumn3', 'moon']

/** What squares are painted from. The Night page's quilt has a sheet of its own with other shapes (night/paintQuilt.ts). */
export interface SquareSheet<Name extends string> {
  /** Spots per side of the square: it can be painted at this size and any smaller one. */
  side: number
  rim: number
  pad: number
  /** The square among others, with `pad` spots more all round. */
  square: YarnArt
  /** The outer half of its join where nothing lies beside it: each strip `rim` + `pad` deep, corners included. */
  rims: Record<Edge, YarnArt>
  shapes: Record<Name, { art: YarnArt; shade?: YarnArt }>
  /** How its rings lie; without it as in the blanket. */
  lay?: Lay
  /** The loose ends of an unfinished ring, by `endName`. */
  ends?: Record<string, YarnArt>
}
export interface Artwork extends SquareSheet<Shape> {
  /** Three balls of wool, without a colour; `paintBall` gives it one. */
  balls: Record<'ball' | 'ball2' | 'ball3', YarnArt>
}

/** All that is needed to paint squares of one size. */
export interface SizedArt<Name extends string = Shape> {
  side: number
  rim: number
  square: SquareArt
  /** The strips round it, for a side with nothing next to it. Loaded when first asked for. */
  rims: () => Promise<Rims>
  /** Made when first asked for: a year has few of the ten. */
  shape: (name: Name) => Promise<ShapeArt>
  /** The loose ends of ring 1 to 4 while it is being crocheted. */
  ends: (ring: number) => Promise<Ends>
}
export type Edge = 'top' | 'bottom' | 'left' | 'right'
export type RimName = 'top' | 'right' | 'bottom' | 'left' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'end-left' | 'end-right'
export type Rims = Record<RimName, { art: SquareArt; x: number; y: number }>

/** The browser gets a turn when the last one is more than a few milliseconds ago. */
export function breather(most = 8): Slice {
  let last = performance.now()
  return () => {
    if (performance.now() - last < most) return
    return new Promise<void>((done) => {
      const { port1, port2 } = new MessageChannel()
      port1.onmessage = () => {
        port1.close()
        last = performance.now()
        done()
      }
      port2.postMessage(0)
    })
  }
}

const loading = new Map<ArtSize, Promise<Artwork>>()
/** One download per size; a failed one is tried again the next time. */
export function loadArtwork(size: ArtSize): Promise<Artwork> {
  let p = loading.get(size)
  if (!p) {
    p = fetchArtwork(size)
    loading.set(size, p)
    p.catch(() => loading.delete(size))
  }
  return p
}

/** The basket or the hook, as it is. */
export const loadPicture = (name: 'basket' | 'hook') => picture(name)

async function picture(name: string, version = BLANKET_ART): Promise<ImageBitmap> {
  const r = await fetch(`/blanket/${name}.webp?v=${version}`)
  if (!r.ok) throw new Error(`${name}: ${r.status}`)
  // the bytes are measurements, not colours: no colour profile, no alpha
  return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
}

/** Opens the two pictures of a sheet: `read` gives one of its pieces by name. */
export async function openSheet(name: string, at: Sheet['at'], version?: string) {
  const [light, where] = await Promise.all([picture(`${name}-light`, version), picture(`${name}-where`, version)])
  const pause = breather()
  const canvas = typeof OffscreenCanvas === 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(1, 1)
  const read = async (piece: string): Promise<YarnArt> => {
    const [x, y, w, h] = at[piece]
    const art = emptyArt(w, h)
    // a band at a time, so a phone never holds the whole sheet as raw numbers
    const band = 128
    canvas.width = w
    canvas.height = Math.min(band, h)
    const g = canvas.getContext('2d', { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D
    for (let top = 0; top < h; top += band) {
      const n = Math.min(band, h - top)
      const from = top * w
      g.drawImage(light, x, y + top, w, n, 0, 0, w, n)
      let d = g.getImageData(0, 0, w, n).data
      for (let p = 0; p < w * n; p++) art.light[from + p] = d[p * 4 + 1]
      g.drawImage(where, x, y + top, w, n, 0, 0, w, n)
      d = g.getImageData(0, 0, w, n).data
      for (let p = 0; p < w * n; p++) {
        art.odd[from + p] = d[p * 4]
        art.cover[from + p] = d[p * 4 + 1]
      }
      await pause()
    }
    return art
  }
  const close = () => {
    light.close()
    where.close()
    canvas.width = canvas.height = 0
  }
  const rims = async () => ({ top: await read('rim-top'), bottom: await read('rim-bottom'), left: await read('rim-left'), right: await read('rim-right') })
  return { read, rims, close }
}

async function fetchArtwork(size: ArtSize): Promise<Artwork> {
  const { side, rim, pad, at } = SHEETS[size]
  const { read, rims: readRims, close } = await openSheet(size, at)
  const shapes = {} as Artwork['shapes']
  for (const name of SHAPES) shapes[name] = { art: await read(name), shade: await read(`${name}-shade`) }
  const square = await read('square')
  const rims = await readRims()
  const balls = { ball: await read('ball'), ball2: await read('ball2'), ball3: await read('ball3') }
  const ends: Record<string, YarnArt> = {}
  for (const ring of [1, 2, 3, 4]) for (const c of CORNERS) ends[endName(ring, c)] = await read(endName(ring, c))
  close()
  return { side, rim, pad, square, rims, shapes, balls, ends }
}

/** The shade is stored small; it is smooth, so it is simply drawn out again. */
function stretch(a: YarnArt, w: number, h: number): Uint8Array {
  const out = new Uint8Array(w * h)
  for (let y = 0, p = 0; y < h; y++) {
    const v = Math.min(a.h - 1.001, Math.max(0, ((y + 0.5) * a.h) / h - 0.5))
    const [y0, fy] = [v | 0, v % 1]
    for (let x = 0; x < w; x++, p++) {
      const u = Math.min(a.w - 1.001, Math.max(0, ((x + 0.5) * a.w) / w - 0.5))
      const [x0, fx] = [u | 0, u % 1]
      const q = y0 * a.w + x0
      const l = a.light
      out[p] = (l[q] * (1 - fx) + l[q + 1] * fx) * (1 - fy) + (l[q + a.w] * (1 - fx) + l[q + a.w + 1] * fx) * fy + 0.5
    }
  }
  return out
}

/**
 * The artwork for squares of `side` device px, spot for spot: a tile the browser had to fit would show
 * its edges as thin lines. Never larger than the artwork itself.
 */
export async function artAt<Name extends string>(a: SquareSheet<Name>, side: number, pause: Slice = breather()): Promise<SizedArt<Name>> {
  const n = Math.min(side, a.side)
  const r = a.rim
  const square = await squareArt(await resample(a.square, { x: a.pad, y: a.pad, w: a.side, h: a.side }, n, n, pause), n, undefined, pause, a.lay)
  const m = Math.max(1, Math.round((r * n) / a.side))
  let rims: Promise<Rims> | undefined
  const makeRims = async () => {
    const out = {} as Rims
    const e = r + a.side
    const strip = async (name: RimName, x: number, y: number, w: number, h: number, tw: number, th: number, px: number, py: number) => {
      const edge = (name.startsWith('end') ? 'bottom' : name.split('-')[0]) as Edge
      const from = a.rims[edge]
      // `x` and `y` are in the whole frame of square and strips; the strip at the right and below starts further on
      const at = { x: edge === 'right' ? x - (2 * r + a.side - from.w) : x, y: edge === 'bottom' ? y - (2 * r + a.side - from.h) : y, w, h }
      const art = await squareArt(await resample(from, at, tw, th, pause), n, { x: px, y: py }, undefined, a.lay)
      out[name] = { art: { ...art, counts: square.counts }, x: px, y: py }
    }
    await strip('top', r, 0, a.side, r, n, m, 0, -m)
    await strip('bottom', r, e, a.side, r, n, m, 0, n)
    await strip('left', 0, r, r, a.side, m, n, -m, 0)
    await strip('right', e, r, r, a.side, m, n, n, 0)
    await strip('top-left', 0, 0, r, r, m, m, -m, -m)
    await strip('top-right', e, 0, r, r, m, m, n, -m)
    await strip('bottom-left', 0, e, r, r, m, m, -m, n)
    await strip('bottom-right', e, e, r, r, m, m, n, n)
    // at a lower corner the border at the side ends in its last stitch, instead of in half of the next one
    const t = Math.round((a.pad * n) / a.side)
    if (t) {
      const h = (t * a.side) / n
      await strip('end-left', 0, e - h, r, h, m, t, -m, n - t)
      await strip('end-right', e, e - h, r, h, m, t, n, n - t)
    }
    return out
  }
  const shapes = new Map<Name, Promise<ShapeArt>>()
  const makeShape = async (name: Name) => {
    const { art, shade } = a.shapes[name]
    // as many spots more or less than the square, on both sides: then it can stand exactly in the middle
    let w = Math.min(art.w, Math.round((art.w * n) / a.side))
    if ((n - w) % 2) w--
    const sized = w === art.w ? art : await resample(art, { x: 0, y: 0, w: art.w, h: art.h }, w, w, pause)
    return shapeArt(sized, shade ? stretch(shade, w, w) : new Uint8Array(w * w).fill(255))
  }
  const shape = (name: Name) => {
    let p = shapes.get(name)
    if (!p) shapes.set(name, (p = makeShape(name)))
    return p
  }
  return { side: n, rim: m, square, rims: () => (rims ??= makeRims()), shape, ends: (ring) => endsAt(a.ends!, ring, n) }
}
