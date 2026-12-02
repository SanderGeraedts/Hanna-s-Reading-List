/**
 * The Up next ribbon's look (Hanna, 29 November; bow redone 2 December 2026): a satin ribbon tied
 * round the book with a bow on the spine. Its colour is a pastel that stands out from the spine
 * (never beige on yellow): of a few soft pastels, the one whose hue lies furthest from the spine's.
 * Drawn only, nothing saved.
 */

/** The ribbon's pastels: pink, lilac, sky, mint, peach. */
export const RIBBON_PASTELS = ['#f7b2cf', '#c9b3f2', '#a9d3f5', '#a8e6c8', '#ffc4a3'] as const

/** A colour's hue (0..360), saturation and lightness (0..1), from `#rrggbb`. */
export function hsl(hex: string): { h: number; s: number; l: number } {
  const n = parseInt(hex.replace('#', '').slice(0, 6).padEnd(6, '0'), 16)
  const r = ((n >> 16) & 255) / 255
  const g = ((n >> 8) & 255) / 255
  const b = (n & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return { h: h * 60, s, l }
}

/** How far apart two hues are round the colour wheel (0..180). */
export const hueGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

/**
 * The ribbon's colour for a spine: the pastel whose hue is furthest from the spine's. A grey,
 * black or white spine (no real hue) gets the pink.
 */
export function ribbonColor(spine: string): string {
  const c = hsl(spine)
  if (c.s < 0.12) return RIBBON_PASTELS[0]
  let best: string = RIBBON_PASTELS[0]
  let gap = -1
  for (const p of RIBBON_PASTELS) {
    const g = hueGap(c.h, hsl(p).h)
    if (g > gap) {
      gap = g
      best = p
    }
  }
  return best
}

/**
 * The bow's sizes (metres) for a book this thick (Hanna, 2 December, from her picture of a gift
 * bow): two wide, flat ribbon loops spreading sideways and a little up, each with a smaller loop
 * folded inside it, a short wrapped knot in front, and two long tails in an inverted V with
 * swallowtail ends. The whole bow is about 78% of the spine's width, never wider than 85% of it.
 */
export function bowSize(thickness: number) {
  const width = Math.min(thickness * 0.85, Math.max(0.012, Math.min(0.05, thickness * 0.78)))
  /** the ribbon's own width (the loops' height where they leave the knot) */
  const ribbonW = width * 0.24
  const knotW = width * 0.2
  const loopTilt = 0.22
  /** the loops widen towards their outer ends by this factor: broad and slightly cupped */
  const loopFlare = 1.45
  const loopStart = knotW * 0.25
  const cup = ribbonW * 0.16
  // each loop reaches out so that its outer, lower corner (curled out by the cup) just meets the
  // bow's half width
  const loopL = (width / 2 - loopStart - ((ribbonW * loopFlare) / 2) * Math.sin(loopTilt)) / Math.cos(loopTilt) - cup
  const tailW = ribbonW * 0.85
  return {
    /** the whole bow's width, across the spine */
    width,
    ribbonW,
    /** a loop: where it starts beside the knot, how far it reaches, how deep it is (front to back) */
    loopStart,
    loopL,
    loopDepth: ribbonW * 0.32,
    loopFlare,
    /** how far the loop's edges curl outwards (the cup) */
    cup,
    /** the loops tip up this much (radians) from flat */
    loopTilt,
    /** the inner fold: a second loop inside each, this much smaller */
    inner: 0.7,
    /** the knot: a short wide band wrapped round the middle */
    knotW,
    knotH: ribbonW * 1.15,
    /** a tail: width, length (about 1.45 loops), its swing out from straight down, its V notch */
    tailW,
    tailL: loopL * 1.45,
    tailSwing: 0.3,
    notch: tailW * 0.45,
  }
}

/** How far the bow reaches either side of its middle (metres): its outer loop corners. */
export function bowHalfSpan(b: ReturnType<typeof bowSize>): number {
  return b.loopStart + (b.loopL + b.cup) * Math.cos(b.loopTilt) + ((b.ribbonW * b.loopFlare) / 2) * Math.sin(b.loopTilt)
}

/**
 * The bow's own colour (Hanna, 2 December: "not visible at all against the band"): another
 * pastel, the one furthest from both the spine and the band, a shade deeper so it stands out.
 */
export function bowColor(spine: string): string {
  const band = ribbonColor(spine)
  const c = hsl(spine)
  let best: string = RIBBON_PASTELS.find((p) => p !== band)!
  let gap = -1
  for (const p of RIBBON_PASTELS) {
    if (p === band) continue
    const h = hsl(p).h
    const g = Math.min(c.s < 0.12 ? 180 : hueGap(c.h, h), hueGap(hsl(band).h, h))
    if (g > gap) {
      gap = g
      best = p
    }
  }
  // a shade deeper: 18% towards a darker tone of itself
  const n = parseInt(best.slice(1), 16)
  const deeper = [16, 8, 0].map((sh) => Math.round(((n >> sh) & 255) * 0.82))
  return `#${deeper.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}
