import type { Constellation } from './constellations'
import { layoutSky } from './projection'
import type { Point } from './projection'

/**
 * Constellation FIGURE DRAWINGS (Night page, Hanna, 4 December 2026): thin storybook line art of
 * each figure (Orion the hunter, the scorpion, the great bear, the swan, Cassiopeia on her
 * throne, the lion, the twins…) around its stars, like a classic star-chart poster. Shown only
 * once a constellation is FINISHED, on the Night page's scene and in its card; the small skies
 * (garden, room window, year story) keep only stars and lines.
 *
 * Each drawing is one SVG path in the constellation's OWN box: its stars laid out on their own by
 * `layoutSky([c], 100, 100, 0)`, so they fill 0–100 one way and sit centred the other way. The
 * figure goes through or around those star points; `FIGURE_BOUNDS` is how far past the box a
 * figure may reach (a head or a shield beside an edge star). A constellation without a drawing
 * yet simply shows no figure.
 */

export const FIGURE_BOX = 100
/** A figure stays within the box, this far past each edge at most. */
export const FIGURE_BOUNDS = { min: -12, max: 112 }

type P = readonly [number, number]

const r = (n: number) => Math.round(n * 10) / 10
/** A line through points. */
const poly = (...pts: P[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'} ${r(x)} ${r(y)}`).join(' ')
/** A soft curve from `a` to `b`, pulled towards `c`. */
const bend = (a: P, c: P, b: P) => `M ${r(a[0])} ${r(a[1])} Q ${r(c[0])} ${r(c[1])} ${r(b[0])} ${r(b[1])}`
/** A curve on through several control/end pairs: [c1, b1, c2, b2, …]. */
const curve = (a: P, ...rest: P[]) => {
  let d = `M ${r(a[0])} ${r(a[1])}`
  for (let i = 0; i + 1 < rest.length; i += 2) d += ` Q ${r(rest[i][0])} ${r(rest[i][1])} ${r(rest[i + 1][0])} ${r(rest[i + 1][1])}`
  return d
}
/** A small round head (four soft curves). */
const ring = (x: number, y: number, s: number) =>
  `M ${r(x - s)} ${r(y)} Q ${r(x - s)} ${r(y - s)} ${r(x)} ${r(y - s)} Q ${r(x + s)} ${r(y - s)} ${r(x + s)} ${r(y)} Q ${r(x + s)} ${r(y + s)} ${r(x)} ${r(y + s)} Q ${r(x - s)} ${r(y + s)} ${r(x - s)} ${r(y)}`

const join = (...parts: string[]) => parts.join(' ')

/** The drawings, by constellation id. */
export const FIGURES: Readonly<Record<string, string>> = {
  // the hunter: head, shoulders, belt, tunic, raised club and shield
  orion: join(
    ring(50, -2, 6),
    poly([24, 13], [62, 18]),
    poly([24, 13], [42, 61]),
    poly([62, 18], [54, 52]),
    curve([42, 61], [30, 80], [34, 100]),
    curve([54, 52], [70, 70], [76, 93]),
    poly([62, 18], [80, 5], [92, -8]),
    poly([24, 13], [8, 20]),
    curve([6, 4], [-6, 22], [6, 40]),
  ),
  // the twins, holding hands: heads at Castor and Pollux, feet at the far stars
  gemini: join(
    ring(13, 11, 7),
    poly([16, 18], [67, 46], [91, 58], [100, 57]),
    ring(0, 30, 6),
    poly([4, 35], [26, 61], [44, 68], [75, 89]),
    poly([38, 30], [22, 52]),
  ),
  // the bull's face: the V of the Hyades, two long horns, the neck
  taurus: join(
    poly([57, 73], [63, 75], [72, 76], [69, 69], [63, 63]),
    bend([63, 63], [40, 30], [13, 24]),
    bend([69, 69], [90, 50], [100, 41]),
    bend([57, 73], [30, 72], [0, 52]),
    bend([72, 76], [85, 92], [100, 100]),
  ),
  // the great dog: head and ear at Sirius, body, tail and legs
  'canis-major': join(
    curve([100, 11], [80, -4], [62, 2], [50, 12], [55, 30]),
    poly([55, 30], [24, 71], [0, 94]),
    poly([24, 71], [40, 89]),
    bend([55, 30], [80, 60], [99, 98]),
    poly([62, 2], [58, -9], [68, -2]),
  ),
  // the crab: a round shell, two claws and its legs
  cancer: join(
    ring(41, 50, 10),
    curve([43, 40], [30, 15], [39, 0], [50, 10], [46, 22]),
    curve([49, 58], [70, 80], [77, 100], [88, 88], [80, 78]),
    poly([34, 57], [23, 86]),
    poly([31, 48], [15, 55]),
    poly([51, 46], [62, 40]),
  ),
  // the great bear: the Dipper's bowl is her back, its handle her long tail
  'ursa-major': join(
    curve([59, 51], [78, 30], [93, 26]),
    ring(102, 32, 6),
    curve([100, 47], [85, 65], [73, 63], [65, 60], [59, 51]),
    poly([73, 63], [70, 82]),
    poly([95, 50], [98, 72]),
    poly([62, 57], [58, 78]),
    poly([59, 51], [38, 54], [20, 56], [0, 74]),
  ),
  // the lion: mane round the Sickle, back to Denebola, tail, belly and legs
  leo: join(
    curve([74, 48], [70, 28], [86, 22], [104, 22], [100, 40], [96, 50], [84, 58]),
    poly([84, 58], [84, 74]),
    curve([74, 48], [50, 36], [30, 44], [15, 50], [0, 63]),
    curve([0, 63], [-8, 55], [-6, 46]),
    curve([84, 74], [55, 72], [29, 62], [15, 60], [0, 63]),
    poly([84, 74], [86, 96]),
    poly([72, 73], [68, 96]),
    poly([29, 62], [25, 86]),
    poly([14, 61], [9, 85]),
  ),
  // the swan in flight: long neck, wide wings, tail feathers
  cygnus: join(
    curve([34, 13], [40, 25], [49, 35], [65, 50], [73, 58], [90, 75], [100, 88]),
    poly([100, 88], [107, 95]),
    curve([49, 35], [70, 10], [79, 12], [75, 25], [60, 40]),
    curve([49, 35], [25, 50], [27, 63], [10, 70], [0, 77], [20, 80], [40, 55]),
    poly([34, 13], [28, 3]),
    poly([34, 13], [40, 3]),
  ),
  // the queen on her throne
  cassiopeia: join(
    poly([0, 19], [22, 51], [22, 82]),
    poly([22, 51], [70, 81], [70, 100]),
    ring(51, 40, 6),
    bend([51, 46], [60, 65], [70, 81]),
    bend([51, 52], [80, 50], [100, 56]),
    poly([70, 81], [90, 92]),
  ),
  // the lyre: its frame, two arms and the strings
  lyra: join(
    curve([60, 30], [70, 60], [45, 91]),
    poly([45, 91], [18, 100]),
    curve([18, 100], [10, 70], [32, 40], [46, 30], [60, 30]),
    bend([60, 30], [75, 18], [82, 12]),
    bend([32, 40], [25, 20], [40, 6]),
    poly([40, 45], [30, 92]),
    poly([48, 42], [38, 90]),
    poly([55, 40], [44, 88]),
  ),
  // the eagle: head and beak, wide wings, tail fan
  aquila: join(
    ring(40, 13, 4),
    poly([40, 18], [34, 27], [28, 40], [7, 78]),
    poly([7, 78], [0, 92]),
    poly([7, 78], [15, 93]),
    curve([34, 27], [70, 10], [93, 0], [85, 30], [68, 58]),
    curve([28, 40], [70, 85], [93, 100], [90, 70], [68, 58]),
  ),
  // the winged horse: the Great Square is his body, the neck and head reach out, a wing above
  pegasus: join(
    curve([46, 23], [25, 14], [7, 18]),
    poly([7, 18], [0, 56]),
    curve([0, 56], [25, 64], [45, 58], [50, 40], [46, 23]),
    curve([45, 58], [55, 66], [61, 70], [72, 78], [83, 82]),
    poly([83, 82], [100, 71]),
    curve([46, 23], [60, 0], [80, -6], [70, 15], [50, 30]),
    poly([7, 18], [-4, 6]),
    poly([0, 56], [-8, 68]),
  ),
  // the dolphin leaping: body, fin and tail
  delphinus: join(
    curve([16, 0], [50, -6], [62, 32], [75, 65], [84, 100]),
    poly([84, 100], [76, 108]),
    poly([84, 100], [96, 104]),
    curve([16, 0], [25, 20], [32, 22], [50, 30], [62, 32]),
    poly([51, 4], [48, -8], [58, 6]),
  ),
  // the scorpion: claws, body and the curling tail with its sting
  scorpius: join(
    poly([69, 27], [62, 34], [49, 60], [47, 76], [45, 95], [31, 99], [11, 100], [1, 89], [5, 83], [11, 74]),
    bend([11, 74], [20, 66], [16, 60]),
    curve([69, 27], [85, 5], [95, 0], [104, -4], [102, 8]),
    curve([69, 27], [90, 30], [98, 28], [108, 30], [104, 38]),
  ),
}

/** A constellation's stars in its own 0–100 box, the space its figure is drawn in. */
export const ownStars = (c: Constellation): Point[] => layoutSky([c], FIGURE_BOX, FIGURE_BOX, 0)[0]

/** Every x, y pair a figure's path goes through or bends towards. */
export function figurePoints(d: string): P[] {
  const nums = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
  const out: P[] = []
  for (let i = 0; i + 1 < nums.length; i += 2) out.push([nums[i], nums[i + 1]])
  return out
}

/**
 * The SVG transform that puts a figure drawn in the constellation's own box onto its stars where
 * they are drawn (`at`, in star order): the own box's star extent stretched onto the drawn one.
 */
export function figureTransform(c: Constellation, at: readonly Point[]): string {
  const own = ownStars(c)
  if (!own.length || own.length !== at.length) return ''
  const span = (ps: readonly Point[], k: 'x' | 'y') => {
    const v = ps.map((p) => p[k])
    return [Math.min(...v), Math.max(...v)] as const
  }
  const [ox0, ox1] = span(own, 'x')
  const [oy0, oy1] = span(own, 'y')
  const [ax0, ax1] = span(at, 'x')
  const [ay0, ay1] = span(at, 'y')
  let sx = ox1 - ox0 > 1e-6 ? (ax1 - ax0) / (ox1 - ox0) : NaN
  let sy = oy1 - oy0 > 1e-6 ? (ay1 - ay0) / (oy1 - oy0) : NaN
  if (!Number.isFinite(sx)) sx = sy
  if (!Number.isFinite(sy)) sy = sx
  if (!Number.isFinite(sx)) return ''
  const tx = ax0 - ox0 * sx
  const ty = ay0 - oy0 * sy
  const f = (n: number) => Math.round(n * 1000) / 1000
  return `matrix(${f(sx)} 0 0 ${f(sy)} ${f(tx)} ${f(ty)})`
}
