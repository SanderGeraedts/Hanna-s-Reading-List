/**
 * The Rainbow year poster (Hanna, 24 December 2026, T-0257): the year's finished covers in rings
 * round a colour wheel, red at the top going round through orange, yellow, green and blue to
 * purple; black, white and grey covers in the inner ring round the year. A cover's colour comes
 * from its picture (worked out while drawing), else from the book's own colour. Nothing is saved.
 */

export interface Rgb {
  r: number
  g: number
  b: number
}

export interface Hsl {
  /** 0–360 */
  h: number
  /** 0–1 */
  s: number
  /** 0–1 */
  l: number
}

export function hsl({ r, g, b }: Rgb): Hsl {
  const R = r / 255
  const G = g / 255
  const B = b / 255
  const max = Math.max(R, G, B)
  const min = Math.min(R, G, B)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === R ? ((G - B) / d + 6) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4
  return { h: h * 60, s, l }
}

/** "#335577" or "#357" as a colour; anything else is null. */
export function parseHex(hex: string | undefined): Rgb | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex?.trim() ?? '')
  if (!m) return null
  const full = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]
  return { r: parseInt(full.slice(0, 2), 16), g: parseInt(full.slice(2, 4), 16), b: parseInt(full.slice(4, 6), 16) }
}

/** Black, white or grey: too little colour to have a place on the wheel. */
export function isGrey(c: Rgb): boolean {
  const { s, l } = hsl(c)
  return s < 0.15 || l < 0.1 || l > 0.93
}

const colourful = (p: Hsl) => p.s >= 0.25 && p.l > 0.12 && p.l < 0.9

/**
 * A cover's colour from its pixels (RGBA, as a canvas gives them): the average of the pixels in
 * its most common hue (twelve hue slices, weighed by how colourful they are); a cover with little
 * colour gives the average of all its pixels, which reads as grey.
 */
export function dominantColour(px: ArrayLike<number>): Rgb | null {
  const slices = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }))
  const all = { n: 0, r: 0, g: 0, b: 0 }
  let colourfulCount = 0
  for (let i = 0; i + 3 < px.length; i += 4) {
    if (px[i + 3] < 128) continue
    const c = { r: px[i], g: px[i + 1], b: px[i + 2] }
    all.n++
    all.r += c.r
    all.g += c.g
    all.b += c.b
    const p = hsl(c)
    if (!colourful(p)) continue
    colourfulCount++
    const s = slices[Math.floor(p.h / 30) % 12]
    s.w += p.s
    s.r += c.r * p.s
    s.g += c.g * p.s
    s.b += c.b * p.s
  }
  if (all.n === 0) return null
  if (colourfulCount < all.n * 0.2) return { r: Math.round(all.r / all.n), g: Math.round(all.g / all.n), b: Math.round(all.b / all.n) }
  const best = slices.reduce((a, b) => (b.w > a.w ? b : a))
  return { r: Math.round(best.r / best.w), g: Math.round(best.g / best.w), b: Math.round(best.b / best.w) }
}

/** Where a colour sits on the wheel: red first (from 330°, so deep pinks and crimson join red), purple last. */
export const wheelPlace = (c: Rgb) => (hsl(c).h + 30) % 360

const MID_GREY: Rgb = { r: 136, g: 136, b: 136 }

/** The covers split in greys (dark to light) and colours (round the wheel), each keeping its own index. */
export function rainbowOrder(colours: ReadonlyArray<Rgb | null>): { greys: number[]; colours: number[] } {
  const items = colours.map((c, i) => ({ i, c: c ?? MID_GREY }))
  const greys = items.filter((x) => isGrey(x.c)).sort((a, b) => hsl(a.c).l - hsl(b.c).l || a.i - b.i)
  const rest = items.filter((x) => !isGrey(x.c)).sort((a, b) => wheelPlace(a.c) - wheelPlace(b.c) || a.i - b.i)
  return { greys: greys.map((x) => x.i), colours: rest.map((x) => x.i) }
}

export interface RainbowSlot {
  /** the cover's index in the list given */
  index: number
  /** the middle of the cover */
  x: number
  y: number
  /** turned this far (radians) so its top faces out */
  angle: number
}

export interface RainbowLayout {
  /** cover width (height is 1.5×) */
  w: number
  slots: RainbowSlot[]
  /** the rings' middle radii, inside out */
  rings: number[]
}

/** How many covers a ring holds: counted at its inner edge (`r`), where the covers come closest. */
const ringHolds = (r: number, w: number, gap: number) => Math.max(1, Math.floor((2 * Math.PI * r) / (w + gap)))

/**
 * The rings: the greys first, round the year (`inner` is the space kept for it), then the colours
 * outwards, the covers as big as fit within `outer`. Each colour ring goes all the way round the
 * wheel, red at the top, so the hues line up from ring to ring.
 */
export function rainbowLayout(order: { greys: number[]; colours: number[] }, centre: { x: number; y: number }, inner: number, outer: number): RainbowLayout {
  const total = order.greys.length + order.colours.length
  if (total === 0) return { w: 0, slots: [], rings: [] }
  const fit = (w: number) => {
    const gap = Math.max(3, w * 0.08)
    const h = w * 1.5
    const rings: { r: number; list: number[] }[] = []
    let r = inner + h / 2
    for (const group of [order.greys, order.colours]) {
      const counts: number[] = []
      for (let left = group.length; left > 0; r += h + gap) {
        const n = Math.min(left, ringHolds(r - h / 2, w, gap))
        counts.push(n)
        rings.push({ r, list: [] })
        left -= n
      }
      spread(group, counts).forEach((list, k) => (rings[rings.length - counts.length + k].list = list))
    }
    const last = rings[rings.length - 1].r
    return Math.hypot(last + h / 2, w / 2) <= outer ? rings : null
  }
  let w = Math.min(220, (outer - inner) / 1.5)
  let rings = fit(w)
  while (!rings && w > 4) rings = fit((w -= 1))
  rings ??= fit(w)!
  const slots: RainbowSlot[] = []
  for (const ring of rings) {
    ring.list.forEach((index, j) => {
      const a = -Math.PI / 2 + (2 * Math.PI * j) / ring.list.length
      slots.push({ index, x: centre.x + ring.r * Math.cos(a), y: centre.y + ring.r * Math.sin(a), angle: a + Math.PI / 2 })
    })
  }
  return { w, slots, rings: rings.map((x) => x.r) }
}

/** `list` (in wheel order) dealt over rings holding `counts` each, so every ring keeps the wheel order and goes all the way round. */
export function spread(list: readonly number[], counts: readonly number[]): number[][] {
  const out = counts.map(() => [] as number[])
  const n = list.length
  list.forEach((x, i) => {
    // the ring furthest behind its share so far, among those with room
    let pick = -1
    let behind = -Infinity
    counts.forEach((c, k) => {
      if (out[k].length >= c) return
      const lag = (c * (i + 1)) / n - out[k].length
      if (lag > behind) {
        behind = lag
        pick = k
      }
    })
    out[pick].push(x)
  })
  return out
}
