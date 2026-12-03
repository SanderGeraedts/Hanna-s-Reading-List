import type { Constellation, SkyStar } from './constellations'

/**
 * Drawing real stars flat (TODO LIST part 12): a stereographic projection around the middle of
 * whatever is drawn (one constellation, or a whole season's sky), seen from the ground: north up,
 * east to the LEFT, the way the sky looks when you face it. Stereographic keeps the shapes true,
 * also near the North Star.
 */

export interface Point {
  x: number
  y: number
}

const RAD = Math.PI / 180

const unit = (st: SkyStar): [number, number, number] => {
  const a = st.ra * 15 * RAD
  const d = st.dec * RAD
  return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]
}

/** The direction in the middle of these stars. */
function centreOf(stars: readonly SkyStar[]): { ra: number; dec: number } {
  let [x, y, z] = [0, 0, 0]
  for (const st of stars) {
    const [a, b, c] = unit(st)
    x += a
    y += b
    z += c
  }
  const r = Math.hypot(x, y, z) || 1
  return { ra: Math.atan2(y, x), dec: Math.asin(z / r) }
}

function stereo(st: SkyStar, c: { ra: number; dec: number }): Point {
  const a = st.ra * 15 * RAD
  const d = st.dec * RAD
  const k = 2 / (1 + Math.sin(c.dec) * Math.sin(d) + Math.cos(c.dec) * Math.cos(d) * Math.cos(a - c.ra))
  const x = k * Math.cos(d) * Math.sin(a - c.ra)
  const y = k * (Math.cos(c.dec) * Math.sin(d) - Math.sin(c.dec) * Math.cos(d) * Math.cos(a - c.ra))
  // east to the left, north up (screen y grows downwards)
  return { x: -x, y: -y }
}

/**
 * Each constellation's stars placed in a box `width` × `height` (with a margin), all with one
 * projection so they keep their real places to each other. `[i][j]` is star `j` of `list[i]`.
 */
export function layoutSky(list: readonly Constellation[], width = 1, height = 1, margin = 0.08): Point[][] {
  const all = list.flatMap((c) => c.stars)
  if (!all.length) return list.map(() => [])
  const centre = centreOf(all)
  const raw = list.map((c) => c.stars.map((st) => stereo(st, centre)))
  const flat = raw.flat()
  const minX = Math.min(...flat.map((p) => p.x))
  const maxX = Math.max(...flat.map((p) => p.x))
  const minY = Math.min(...flat.map((p) => p.y))
  const maxY = Math.max(...flat.map((p) => p.y))
  const w = maxX - minX || 1e-6
  const h = maxY - minY || 1e-6
  const mx = width * margin
  const my = height * margin
  const scale = Math.min((width - 2 * mx) / w, (height - 2 * my) / h)
  // centred in the box
  const ox = (width - w * scale) / 2
  const oy = (height - h * scale) / 2
  return raw.map((ps) => ps.map((p) => ({ x: ox + (p.x - minX) * scale, y: oy + (p.y - minY) * scale })))
}

/** A star's dot size for its brightness: brighter stars are bigger (0.5 to 1). */
export const starSize = (mag: number) => Math.max(0.5, Math.min(1, 1 - (mag + 1) * 0.1))
