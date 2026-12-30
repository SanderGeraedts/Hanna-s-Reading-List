import type { Slice, YarnArt } from './yarnArt'
import { LIGHT_OF } from './yarnArt'
import type { Light } from './yarnColours'
import { CREAM, lightOf } from './yarnColours'

/**
 * Gives the shared yarn (yarnArt.ts) the colours of a book (T-0293, D-0157). Everything is reckoned in
 * linear light; the only per-spot work is looking up "this ring, this much light" in a small table.
 */

/** One square's side in the render's own units. */
export const SIDE = 11.02
/** How the yarns of a square lie: where one odd or even ring passes into the next, from the middle out, and how many there are with the cream. */
export interface Lay {
  odd: readonly number[]
  even: readonly number[]
  yarns: number
  /** So much darker than in the blanket the rings look, in Lab lightness. */
  darker?: number
  /** Its holes are only small specks: dark all over, and never lighter than their colour. */
  specks?: boolean
}
/** Four rings and the cream one. */
export const BLANKET_LAY: Lay = { odd: [1.8, 3.8], even: [2.8], yarns: 5 }

const STEPS = 16383
/** Linear light to an sRGB byte. */
const BYTE_OF = Uint8Array.from({ length: STEPS + 1 }, (_, i) => {
  const l = i / STEPS
  return Math.round(255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055))
})
export const LINEAR_OF = Float32Array.from({ length: 256 }, (_, i) => (i <= 10 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4))
export const byteOf = (l: number) => BYTE_OF[l >= 1 ? STEPS : l <= 0 ? 0 : (l * STEPS + 0.5) | 0]
export const pack = (r: number, g: number, b: number) => ((255 << 24) | (byteOf(b) << 16) | (byteOf(g) << 8) | byteOf(r)) >>> 0

// the window at the top left is a little warm, the sky a little cool, as in the approved pictures
const WINDOW: Light = [1.1, 0.97, 0.82]
const SKY: Light = [0.96, 0.99, 1.16]
/** Per byte of light and channel. The backing goes without: its colour is already that of shadow. */
const TINT = Float32Array.from({ length: 256 * 3 }, (_, i) => {
  const warm = Math.min(1, LIGHT_OF[(i / 3) | 0] / 0.7) * 0.8
  return SKY[i % 3] * (1 - warm) + WINDOW[i % 3] * warm
})
/** A ball lies in the basket, among wool and not under the sky: its shade is warm. */
const NEST: Light = [1.15, 0.95, 0.75]
export const TINT_BALL = Float32Array.from({ length: 256 * 3 }, (_, i) => {
  const warm = Math.min(1, LIGHT_OF[(i / 3) | 0] / 0.7) * 0.8
  return NEST[i % 3] * (1 - warm) + WINDOW[i % 3] * warm
})
/** The faint shine of wool, the same on every colour: it keeps very dark yarn from being flat. */
const SHINE = 0.007
/**
 * Above this, light tails off softly, as film does: pale yarn keeps its colour in the brightest strands. Only
 * the brightest spot of a yarn becomes as light as a screen can be, so no two strands end in the same white.
 * A full blue or yellow is as bright as a screen makes it: it needs its light strands more than room above them,
 * so only pale yarn (1) gets all of that room.
 */
const paleness = (c: Light) => Math.min(1, Math.max(0, (Math.min(...c) - 0.1) / 0.25))
/** The byte of the brightest spots; lighter ones hardly occur. */
const BRIGHTEST = 248

/** How often each amount of light occurs on a ring: 256 counts. */
export type LightCount = Float32Array

export interface YarnTable {
  /** Per byte of light the colour ready for the screen, and in linear light. */
  ready: Uint32Array
  linear: Float32Array
}

/**
 * How much darker than its colour a yarn may look on average, in Lab lightness. Pale yarn needs more room
 * above it, or its light strands are one flat white: up to 14, as measured in the approved pictures.
 */
export const mostDarker = (own: number) => 7.5 + 6.5 * Math.min(1, Math.max(0, (own - 65) / 25))

const lightness = (y: number) => (y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y)
const Y = (c: ArrayLike<number>, o = 0) => 0.2126 * c[o] + 0.7152 * c[o + 1] + 0.0722 * c[o + 2]

/** The light strands and the gaps between them: the lightest and darkest sixth of a ring. */
export function strandsAndGaps(count: LightCount): [number, number] {
  let all = 0
  for (const n of count) all += n
  let [sum, gap, strand] = [0, 0, 255]
  for (let i = 0; i < 256; i++) {
    sum += count[i]
    if (sum <= all * 0.16) gap = i
    if (sum <= all * 0.84) strand = i
  }
  return [strand, gap]
}

/**
 * The table of one yarn. The ring as a whole looks as light as its colour, and its light strands keep a
 * contrast of `least` with the gaps, also in very dark and very pale yarn (§2 of the design). `darker` = so
 * much darker still, for a round thing that turns a whole side to the light.
 */
export function yarnTable(hex: string, count: LightCount, least = 1.5, tint = TINT, darker = 0): YarnTable {
  const colour = lightOf(hex)
  // a little darker than its colour, as in the approved pictures: otherwise the light strands of bright
  // and pale yarn would all be one flat colour
  const own = lightness(Y(colour))
  const pale = paleness(colour)
  const soft = 0.84 - 0.18 * pale
  const floor = own - Math.min(14, mostDarker(own) + darker)
  let aim = Math.max(floor, own - Math.min(4, own * 0.08) - Math.max(0, own - 65) * 0.28 - darker)
  const most = Math.max(...colour) + SHINE
  const [strand, gap] = strandsAndGaps(count)
  let all = 0
  let mean = 0
  for (let i = 0; i < 256; i++) {
    all += count[i]
    mean += count[i] * LIGHT_OF[i]
  }
  // a yarn that is only there in a few unlit spots (the moon has one colour) must not divide by nothing
  mean = all ? Math.max(0.01, mean / all) : 0.5
  const linear = new Float32Array(256 * 3)
  const lit = Math.max(...colour.map((v, c) => (v + SHINE) * (least > 1 ? tint[BRIGHTEST * 3 + c] : 1)))
  let [kept, white] = [NaN, 0]
  const at = (i: number, gain: number, power: number) => {
    if (kept !== gain + power * 64) {
      kept = gain + power * 64
      // how far the brightest spot is above the soft part, in parts of what is left there
      white = (lit * gain * (LIGHT_OF[BRIGHTEST] / mean) ** power - soft) / (1 - soft)
    }
    const d = gain * (LIGHT_OF[i] / mean) ** power
    let top = 0
    for (let c = 0; c < 3; c++) {
      const v = (colour[c] + SHINE) * d * (least > 1 ? tint[i * 3 + c] : 1)
      linear[i * 3 + c] = v
      if (v > top) top = v
    }
    if (top <= soft || white <= 1) return
    const over = (top - soft) / (1 - soft)
    // partly a straight line: the curve alone would press the lightest strands together
    const line = 0.3 * pale
    const part = ((1 - line) * over * (1 + over / white ** 2)) / (1 + over) + (line * over) / white
    const less = (soft + (1 - soft) * Math.min(1, part)) / top
    for (let c = 0; c < 3; c++) linear[i * 3 + c] *= less
  }
  let gain = 1
  let power = 1
  let raised = false
  let best = { contrast: 0, gain, power }
  for (;;) {
    // as light as its colour: a few steps are enough, the eye's lightness rises evenly with the gain
    let [lo, hi] = [0.1, 3]
    for (let k = 0; k < 12; k++) {
      gain = Math.sqrt(lo * hi)
      let sum = 0
      for (let i = 4; i < 256; i += 8) {
        let n = 0
        for (let q = i - 4; q < i + 4; q++) n += count[q]
        if (!n) continue
        at(i, gain, power)
        sum += n * lightness(Math.min(1, Y(linear, i * 3)))
      }
      if (sum / (all || 1) < aim) lo = gain
      else hi = gain
    }
    // a very bright colour (gold, coral) would lose its strands: then the ring gets a little darker still
    if (!raised && most * gain * (LIGHT_OF[strand] / mean) ** power > 0.95 && aim - 1 >= floor) {
      aim -= 1
      continue
    }
    at(strand, gain, power)
    at(gap, gain, power)
    const contrast = (Math.min(1, Y(linear, strand * 3)) + 0.05) / (Y(linear, gap * 3) + 0.05)
    // harder shadows don't always help: a pure blue is soon as bright as a screen can make it
    if (contrast > best.contrast) best = { contrast, gain, power }
    if (!all || contrast >= least || power > 6) break
    // nearly black yarn, small: a little lighter helps more than still harder shadows
    if (own < 40 && power > 2.4 && aim + 0.5 <= own + 7.5) {
      aim += 0.5
      raised = true
    } else power += 0.15
  }
  const ready = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    at(i, best.gain, best.power)
    ready[i] = pack(linear[i * 3], linear[i * 3 + 1], linear[i * 3 + 2])
  }
  return { ready, linear }
}

/** What shows through a hole that is hardly more than a speck: from half of its colour in the dark to all of it. */
function speckTable(hex: string): YarnTable {
  const colour = lightOf(hex)
  const linear = Float32Array.from({ length: 256 * 3 }, (_, i) => colour[i % 3] * (0.5 + 0.5 * Math.min(1, LIGHT_OF[(i / 3) | 0] / 0.3)))
  return { linear, ready: Uint32Array.from({ length: 256 }, (_, i) => pack(linear[i * 3], linear[i * 3 + 1], linear[i * 3 + 2])) }
}

/** Artwork of the square at one size, with what painting needs to know of it. */
export interface SquareArt extends YarnArt {
  lay: Lay
  /** Per spot: 0 a hole, 1 to `lay.yarns` one ring, one more: several of these. */
  kind: Uint8Array
  counts: LightCount[]
}

const nth = (d: number, ends: readonly number[]) => {
  let n = 0
  while (n < ends.length && d > ends[n]) n++
  return n
}
/** The odd and the even ring that can lie at a spot, by its distance from the middle. */
export const oddRing = (d: number, lay = BLANKET_LAY) => 1 + 2 * nth(d, lay.odd)
export const evenRing = (d: number, lay = BLANKET_LAY) => 2 + 2 * nth(d, lay.even)

/** `at` = where the art's top left lies in the square, in spots; `side` = the square's side in spots. */
export async function squareArt(art: YarnArt, side: number, at = { x: 0, y: 0 }, pause?: Slice, lay = BLANKET_LAY): Promise<SquareArt> {
  const { w, h } = art
  const many = lay.yarns + 1
  const kind = new Uint8Array(w * h)
  const counts = Array.from({ length: many }, () => new Float32Array(256))
  const unit = SIDE / side
  for (let y = 0, p = 0; y < h; y++) {
    if (pause && y % 32 === 31) await pause()
    const dy = Math.abs((y + at.y + 0.5) * unit - SIDE / 2)
    for (let x = 0; x < w; x++, p++) {
      const d = Math.max(dy, Math.abs((x + at.x + 0.5) * unit - SIDE / 2))
      const [c, o] = [art.cover[p], art.odd[p]]
      const k = c === 0 ? 0 : c < 255 || (o > 0 && o < 255) ? many : o ? oddRing(d, lay) : evenRing(d, lay)
      kind[p] = k
      if (k < many) counts[k][art.light[p]]++
      else {
        counts[oddRing(d, lay)][art.light[p]] += (c * o) / 65025
        counts[evenRing(d, lay)][art.light[p]] += (c * (255 - o)) / 65025
      }
    }
  }
  return { ...art, lay, kind, counts }
}

export interface Paint {
  /** The rings, the cream one, and at 0 what shows through the holes. */
  tables: YarnTable[]
  /** All of them after each other, for the spots that are one thing. */
  ready: Uint32Array
}

const kept = new WeakMap<LightCount[], Map<string, YarnTable>>()
/** The tables of a yarn at this size, kept: the cream and the backing are the same in every square. */
function tableOf(art: SquareArt, ring: number, hex: string): YarnTable {
  let map = kept.get(art.counts)
  if (!map) kept.set(art.counts, (map = new Map()))
  const key = ring + hex
  let t = map.get(key)
  if (!t) {
    if (map.size > 4000) map.clear()
    map.set(key, (t = !ring && art.lay.specks ? speckTable(hex) : yarnTable(hex, art.counts[ring], ring ? 1.5 : 1, TINT, ring && ring < art.lay.yarns ? art.lay.darker : 0)))
  }
  return t
}

export function paintOf(art: SquareArt, colours: { rings: readonly string[]; backing: string }): Paint {
  const tables = [colours.backing, ...colours.rings, CREAM].map((hex, r) => tableOf(art, r, hex))
  const ready = new Uint32Array(tables.length * 256)
  tables.forEach((t, r) => ready.set(t.ready, r * 256))
  return { tables, ready }
}

/**
 * Paints rows `from` up to `to` of a whole square into `out`: solid, with its cream ring, the backing
 * behind the holes. With `see` the holes are left open instead (for an edge that lies on something else).
 */
export function paintRows(out: Uint32Array, art: SquareArt, paint: Paint, from = 0, to = art.h, place = { side: art.w, x: 0, y: 0 }, see = false): void {
  const { w, kind, light, odd, cover, lay } = art
  const many = lay.yarns + 1
  const { ready, tables } = paint
  const unit = SIDE / place.side
  const backing = tables[0].linear
  // behind a border of yarn and hole lies the average of the backing
  let back = 0
  let n = 0
  for (let i = 0; i < 256; i++) {
    n += art.counts[0][i]
    back += art.counts[0][i] * i
  }
  back = (n ? Math.round(back / n) : 60) * 3
  for (let y = from; y < to; y++) {
    const dy = Math.abs((y + place.y + 0.5) * unit - SIDE / 2)
    for (let x = 0, p = y * w; x < w; x++, p++) {
      const k = kind[p]
      const l = light[p]
      if (k < many) {
        out[p] = see && !k ? 0 : ready[(k << 8) | l]
        continue
      }
      const d = Math.max(dy, Math.abs((x + place.x + 0.5) * unit - SIDE / 2))
      const a = tables[oddRing(d, lay)].linear
      const b = tables[evenRing(d, lay)].linear
      const c = cover[p] / 255
      const f = (odd[p] / 255) * (see ? 1 : c)
      const g = (1 - odd[p] / 255) * (see ? 1 : c)
      const h = see ? 0 : 1 - c
      const i = l * 3
      const v = pack(f * a[i] + g * b[i] + h * backing[back], f * a[i + 1] + g * b[i + 1] + h * backing[back + 1], f * a[i + 2] + g * b[i + 2] + h * backing[back + 2])
      out[p] = see ? ((v & 0xffffff) | (cover[p] << 24)) >>> 0 : v
    }
  }
}

/** A season's shape or the moon at one size, with the shade it throws on the yarn below (255 = none). */
export interface ShapeArt extends YarnArt {
  shade: Uint8Array
  counts: LightCount[]
}

export function shapeArt(art: YarnArt, shade: Uint8Array): ShapeArt {
  const counts = [new Float32Array(256), new Float32Array(256)]
  for (let p = 0; p < art.light.length; p++) {
    counts[0][art.light[p]] += (art.cover[p] * art.odd[p]) / 65025
    counts[1][art.light[p]] += (art.cover[p] * (255 - art.odd[p])) / 65025
  }
  return { ...art, shade, counts }
}

const shapeTables = new WeakMap<ShapeArt, Map<string, YarnTable[]>>()

/** Lays a shape in its two colours on a painted square of width `w`, its top left at `x`, `y`; without its shade when what lies under it has that already. */
export function paintShape(out: Uint32Array, w: number, shape: ShapeArt, colours: readonly [string, string], x: number, y: number, shaded = true): void {
  let map = shapeTables.get(shape)
  if (!map) shapeTables.set(shape, (map = new Map()))
  const key = colours.join()
  let tables = map.get(key)
  if (!tables) map.set(key, (tables = colours.map((hex, i) => yarnTable(hex, shape.counts[i]))))
  const [one, two] = tables.map((t) => t.linear)
  const h = out.length / w
  for (let sy = 0, p = 0; sy < shape.h; sy++)
    for (let sx = 0; sx < shape.w; sx++, p++) {
      const c = shape.cover[p] / 255
      const s = shaded ? shape.shade[p] / 255 : 1
      if ((c === 0 && s === 1) || x + sx < 0 || x + sx >= w || y + sy < 0 || y + sy >= h) continue
      const q = (y + sy) * w + x + sx
      const under = out[q]
      const i = shape.light[p] * 3
      const f = (shape.odd[p] / 255) * c
      const g = c - f
      const u = (1 - c) * s
      out[q] = pack(
        f * one[i] + g * two[i] + u * LINEAR_OF[under & 255],
        f * one[i + 1] + g * two[i + 1] + u * LINEAR_OF[(under >> 8) & 255],
        f * one[i + 2] + g * two[i + 2] + u * LINEAR_OF[(under >> 16) & 255],
      )
    }
}
