import type { Mesh } from './warp'
import { emptyMesh } from './warp'

/**
 * How the flat blanket lies over the edge of a bed (T-0293, §4 of the design): six points, the roundness
 * of the fold and nothing else, so another room gives other points. Left and right are as she sees it.
 */
export interface Drape {
  back: [Point, Point]
  fold: [Point, Point]
  hem: [Point, Point]
  /** The roundness of the fold. */
  radius: number
  /** How far the hanging part waves. */
  wave: number
}
type Point = readonly [x: number, y: number]

const mix = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * The blanket's grid. `lying` and `hanging` are its squares on the bed and over the edge; `rim` is the
 * border outside the squares, as a share of a square. `scale` = device px per unit of the points. As a
 * `roll` the same strip lies round, like a rolled up blanket.
 */
export function drapeMesh(d: Drape, across: number, lying: number, hanging: number, rim: number, scale: number, roll = false): Mesh {
  const cols = roll ? 25 : across * 4 + 3
  const rows = (lying + hanging) * 8 + 3
  const m = emptyMesh(cols, rows)
  const deep = lying + hanging + 2 * rim
  const wide = across + 2 * rim
  const hang = d.hem[0][1] - d.fold[0][1]
  for (let r = 0, p = 0; r < rows; r++) {
    // squares from the back edge
    const v = (r / (rows - 1)) * deep - rim
    for (let c = 0; c < cols; c++, p++) {
      const share = c / (cols - 1)
      const u = roll ? 0.5 + 0.5 * Math.sin((share - 0.5) * Math.PI) : (share * wide - rim) / across
      const s = v - lying
      let x: number
      let y: number
      let light: number
      if (s <= 0) {
        const t = v / lying
        x = mix(mix(d.back[0][0], d.back[1][0], u), mix(d.fold[0][0], d.fold[1][0], u), t)
        // nearer squares are a little deeper
        y = mix(mix(d.back[0][1], d.back[1][1], u), mix(d.fold[0][1], d.fold[1][1], u), t * (0.94 + 0.06 * t))
        light = 1.02 + 0.04 * Math.sin(u * 17 + v * 1.4)
      } else {
        const t = s / hanging
        const down = s * (hang / hanging)
        x = mix(mix(d.fold[0][0], d.fold[1][0], u), mix(d.hem[0][0], d.hem[1][0], u), t)
        y = mix(mix(d.fold[0][1], d.fold[1][1], u), mix(d.hem[0][1], d.hem[1][1], u), t)
        // soft folds that open towards the hem: seen from the front they are light, and a waving hem
        const phase = u * across * 0.92 + 0.4
        const out = Math.min(1, t * 1.15) ** 1.4
        y += d.wave * 0.5 * Math.sin(phase * 1.3) * out
        x += d.wave * 0.35 * Math.cos(phase * 1.3) * out
        const soft = 1 + 0.1 * Math.cos(phase * 1.3) * out
        // over the round edge the light catches it, below that it turns away, then slowly comes back
        const round = down / (d.radius * 1.57)
        light = soft * (round < 1 ? 1.02 + 0.12 * Math.sin(round * 3.1) - 0.15 * round : 0.87 + 0.15 * Math.min(1, (down - d.radius * 1.57) / (hang * 0.45)))
      }
      m.x[p] = x * scale
      m.y[p] = y * scale
      m.z[p] = r
      // the light comes from the top left: a roll is brightest there and dark where it turns under
      m.light[p] = roll ? light * (0.3 + 0.86 * Math.max(0, Math.cos((share - 0.36) * Math.PI)) ** 0.8) : light
    }
  }
  return m
}

/** Where a spot of the flat blanket is on the draped one: `u` squares from its left, `v` from its back. */
export function onDrape(m: Mesh, across: number, deep: number, rim: number, u: number, v: number): { x: number; y: number } {
  const c = Math.min(m.cols - 1.001, Math.max(0, ((u + rim) / (across + 2 * rim)) * (m.cols - 1)))
  const r = Math.min(m.rows - 1.001, Math.max(0, ((v + rim) / (deep + 2 * rim)) * (m.rows - 1)))
  const p = Math.floor(r) * m.cols + Math.floor(c)
  const [f, g] = [c % 1, r % 1]
  const at = (a: Float32Array) => mix(mix(a[p], a[p + 1], f), mix(a[p + m.cols], a[p + m.cols + 1], f), g)
  return { x: at(m.x), y: at(m.y) }
}
