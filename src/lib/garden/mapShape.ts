import type { Season } from './seasons'

/**
 * The shape of the garden's map (T-0288 Design §3, D-0155): two stages, tall for a phone and wide for a
 * computer, in CSS px. Pure numbers and curves, shared by the layout (`mapLayout.ts`), the painter and the
 * script that renders the ground, so a plant can never stand beside its bed.
 */

export type LayoutId = 'tall' | 'wide'

export interface MapShape {
  id: LayoutId
  W: number
  H: number
  /** px per unit of the plants' own measure (an oak is 2.2 units) */
  unit: number
  /** the upper corners begin under this */
  top: number
  /** the path: its middle, half its width and height to the middle line, and how broad it is */
  cx: number
  cy: number
  rx: number
  ry: number
  band: number
  /** margin at the side and at the foot, and half the gap between two corners */
  side: number
  foot: number
  gap: number
  /** the wave in a corner's edge, px, and how fast it runs */
  wave: number
  waveRate: number
  /** free ground between the path and a corner */
  verge: number
  /** how large one unit may be drawn at most */
  cap: number
  hill: { x: number; y: number; w: number; d: number; h: number }
  greenhouse: { x: number; y: number }
}

export const MAP: Record<LayoutId, MapShape> = {
  tall: {
    id: 'tall', W: 360, H: 690, unit: 40, top: 128,
    cx: 180, cy: 404, rx: 88, ry: 128, band: 25,
    side: 13, foot: 26, gap: 12, wave: 2.6, waveRate: 1.4, verge: 8, cap: 47,
    hill: { x: 112, y: 104, w: 106, d: 48, h: 1.5 },
    greenhouse: { x: 276, y: 88 },
  },
  wide: {
    id: 'wide', W: 1200, H: 814, unit: 62, top: 190,
    cx: 600, cy: 496, rx: 268, ry: 150, band: 35,
    side: 30, foot: 34, gap: 26, wave: 5, waveRate: 0.7, verge: 13, cap: 74,
    hill: { x: 340, y: 148, w: 235, d: 66, h: 1.45 },
    greenhouse: { x: 905, y: 118 },
  },
}

// ---- the four corners ---------------------------------------------------------------------------

export type Corner = 0 | 1 | 2 | 3
/** clockwise from the upper left (D-0155 §1); never another order */
export const CORNERS: readonly Season[] = ['winter', 'spring', 'summer', 'autumn']

/**
 * The one setting Hanna may still change (D-0155 §7). `false`: the whole garden wears the real season.
 * `true`: every corner wears its own season all year. After a change run `pnpm run render:garden`, which
 * then also makes the ground with four seasons in it.
 */
export const OWN_SEASONS: boolean = false

/** The season a corner's plants wear today. */
export const cornerSeason = (corner: Corner, today: Season, own = OWN_SEASONS): Season => (own ? CORNERS[corner] : today)

/** The name of the ground's picture. */
export const groundName = (id: LayoutId, own = OWN_SEASONS) => `ground${own ? '-own' : ''}-${id}`

// ---- curves -------------------------------------------------------------------------------------

/** a slow wave over the ground, about -1.5 to 1.5 */
export const wave = (x: number, y: number, k = 1) => Math.sin(x * 0.043 * k + 1.3) * Math.cos(y * 0.037 * k) + 0.5 * Math.sin((x + y) * 0.081 * k + 2)

/** the path's oval is a little square */
const SQUARE = 2.3

/** Distance in px to the path's middle line; below 0 inside the loop. */
export function fromPath(m: MapShape, x: number, y: number): number {
  const k = (Math.abs((x - m.cx) / m.rx) ** SQUARE + Math.abs((y - m.cy) / m.ry) ** SQUARE) ** (1 / SQUARE)
  return k < 1e-3 ? -Math.min(m.rx, m.ry) : Math.hypot(x - m.cx, y - m.cy) * (1 - 1 / k)
}

const roundBox = (x: number, y: number, x0: number, y0: number, x1: number, y1: number, r: number) => {
  const dx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r
  const dy = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r
}

/** Distance in px to the edge of a corner's bed; below 0 inside it. */
export function fromCorner(m: MapShape, corner: number, x: number, y: number): number {
  const left = corner === 0 || corner === 3
  const up = corner < 2
  const x0 = left ? m.side : m.cx + m.gap
  const x1 = left ? m.cx - m.gap : m.W - m.side
  const y0 = up ? m.top : m.cy + m.gap
  const y1 = up ? m.cy - m.gap : m.H - m.foot
  const box = roundBox(x, y, x0, y0, x1, y1, Math.min(m.W, m.H) * 0.085)
  return Math.max(box, m.band / 2 + m.verge - fromPath(m, x, y)) + wave(x, y, m.waveRate) * m.wave
}

export interface PathPoint {
  x: number
  y: number
  /** across the path, one px long */
  nx: number
  ny: number
}

/** The path's middle line as (quarter, 0 to 1 along it): winter's quarter first, clockwise from the left. */
export function pathLine(m: MapShape): (quarter: number, along: number) => PathPoint {
  const N = 1440
  const all: [number, number][] = []
  for (let i = 0; i <= N; i++) {
    const a = Math.PI + (i / N) * 2 * Math.PI
    const c = Math.cos(a)
    const s = Math.sin(a)
    const k = (Math.abs(c / m.rx) ** SQUARE + Math.abs(s / m.ry) ** SQUARE) ** (-1 / SQUARE)
    all.push([m.cx + c * k, m.cy + s * k])
  }
  const quarters = [0, 1, 2, 3].map((q) => {
    const pts = all.slice((q * N) / 4, ((q + 1) * N) / 4 + 1)
    const len = [0]
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    return { pts, len }
  })
  return (quarter, along) => {
    const { pts, len } = quarters[quarter]
    const t = along * len[len.length - 1]
    let i = 1
    while (i < len.length - 1 && len[i] < t) i++
    const k = (t - len[i - 1]) / (len[i] - len[i - 1] || 1)
    const [ax, ay] = pts[i - 1]
    const [bx, by] = pts[i]
    const d = Math.hypot(bx - ax, by - ay) || 1
    return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, nx: -(by - ay) / d, ny: (bx - ax) / d }
  }
}

/** How high the sheep's hill is at a point, 0 to 1 of its top. */
export function hillAt(m: MapShape, x: number, y: number): number {
  const k = ((x - m.hill.x) / m.hill.w) ** 2 + ((y - m.hill.y) / m.hill.d) ** 2
  return k >= 1 ? 0 : (1 - k) ** 1.15
}

/**
 * The brook's course (the scenery that comes with 60 reading days): from the hill's foot down between
 * winter and spring, under the path, to the pond. Its picture stands on `brookAt` and is drawn at
 * `BROOK_SCALE` times the map's unit, because it is rendered that much smaller.
 */
export const BROOK: Record<LayoutId, readonly (readonly [number, number])[]> = {
  tall: [[196, 116], [184, 140], [177, 175], [183, 215], [180, 258], [183, 300], [204, 345], [214, 392], [204, 424]],
  wide: [[545, 160], [588, 186], [607, 225], [594, 270], [601, 320], [604, 372], [636, 420], [668, 462], [674, 494]],
}
export const BROOK_SCALE = 2
/** half of how broad the brook is with its stones, in units of the map */
const BROOK_HALF = 0.2
/** Distance in px to the brook's stones; below 0 in it. */
export function fromBrook(m: MapShape, x: number, y: number): number {
  const line = BROOK[m.id]
  let near = Infinity
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]
    const [dx, dy] = [line[i][0] - ax, line[i][1] - ay]
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
    near = Math.min(near, Math.hypot(x - ax - t * dx, y - ay - t * dy))
  }
  return near - BROOK_HALF * m.unit
}
export const brookAt = (m: MapShape) => ({ x: m.cx, y: m.cy - m.ry })

/**
 * What the dashboard's block shows of the wide map: a season's own corner, px of the stage. Its ground is a
 * small picture of its own (`ground-block`), cut from the wide one by `pnpm run render:garden`.
 */
const block = (x: number, y: number) => ({ x, y, w: 620, h: 330 })
export const BLOCK_VIEW: Record<Corner, { x: number; y: number; w: number; h: number }> = { 0: block(0, 140), 1: block(580, 140), 2: block(580, 484), 3: block(0, 484) }
