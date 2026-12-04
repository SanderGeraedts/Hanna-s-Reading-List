import type { Constellation } from './constellations'
import { DRAWN } from './figureArt'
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

/** The first sketches, by constellation id; the finished drawings (`figureArt.ts`) replace them. */
const SKETCHES: Readonly<Record<string, string>> = {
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
  // the little dog: head and ear up at Procyon's partner, back, tail and legs
  'canis-minor': join(
    ring(94, 6, 7),
    poly([92, -1], [98, -10], [100, -1]),
    poly([88, 11], [70, 30]),
    curve([70, 30], [42, 38], [22, 70]),
    poly([22, 70], [1, 100]),
    curve([80, 22], [56, 56], [30, 80]),
    poly([66, 44], [70, 64]),
    poly([34, 74], [28, 94]),
  ),
  // the charioteer, with a little goat on his arm
  auriga: join(
    ring(38, -4, 7),
    poly([17, 5], [60, 0]),
    poly([38, 3], [40, 58]),
    curve([13, 49], [20, 82], [52, 100]),
    curve([52, 100], [82, 96], [87, 72]),
    poly([17, 5], [13, 49]),
    poly([60, 0], [87, 72]),
    ring(80, 36, 6),
    poly([84, 31], [90, 24]),
  ),
  // the two hunting dogs, one after the other
  'canes-venatici': join(
    ring(95, 12, 6),
    curve([89, 16], [76, 22], [62, 36]),
    poly([84, 20], [86, 36]),
    poly([66, 34], [64, 50]),
    poly([62, 36], [54, 30]),
    ring(42, 56, 6),
    curve([36, 60], [20, 70], [0, 86]),
    poly([30, 66], [32, 82]),
    poly([8, 80], [6, 96]),
    poly([0, 86], [-6, 78]),
  ),
  // the northern crown: a wreath with its jewels
  'corona-borealis': join(
    curve([90, 6], [112, 50], [82, 90], [50, 102], [22, 96], [-2, 90], [-8, 56], [-10, 30]),
    poly([80, 77], [86, 92]),
    poly([56, 83], [57, 99]),
    poly([34, 86], [31, 100]),
    poly([10, 75], [2, 88]),
    poly([100, 44], [109, 40]),
  ),
  // the little bear: round body, small head and the long tail ending at the Pole Star
  'ursa-minor': join(
    curve([35, 72], [44, 56], [64, 78], [76, 96], [56, 104], [34, 96], [35, 72]),
    ring(74, 82, 6),
    poly([44, 100], [42, 111]),
    poly([60, 104], [62, 111]),
    poly([44, 0], [37, 20], [35, 45], [40, 64]),
  ),
  // the herdsman with his crook
  bootes: join(
    ring(37, -3, 7),
    poly([24, 0], [9, 32], [37, 62], [50, 47], [50, 10]),
    poly([37, 62], [68, 98]),
    poly([50, 47], [70, 70], [91, 100]),
    poly([9, 32], [-4, 18], [-8, 2]),
    curve([-8, 2], [-10, -10], [0, -8]),
  ),
  // the maiden with her wings and an ear of wheat
  virgo: join(
    ring(31, 0, 7),
    poly([31, 7], [38, 36], [51, 55]),
    poly([51, 55], [72, 52], [100, 43]),
    poly([100, 43], [106, 34]),
    poly([100, 43], [109, 47]),
    poly([38, 36], [0, 52]),
    curve([51, 55], [40, 80], [9, 93]),
    curve([51, 55], [62, 82], [50, 100]),
    curve([38, 36], [60, 8], [72, 30]),
  ),
  // the arrow
  sagitta: join(
    poly([0, 27], [61, 49], [100, 61]),
    poly([86, 48], [100, 61], [84, 70]),
    poly([0, 27], [6, 15]),
    poly([0, 27], [-5, 39]),
    poly([12, 31], [18, 19]),
    poly([12, 31], [7, 43]),
  ),
  // the hero kneeling, his club raised
  hercules: join(
    poly([60, 30], [57, 0], [31, 9], [43, 33], [60, 30]),
    ring(44, -6, 6),
    poly([57, 0], [80, -8], [98, -4]),
    poly([31, 9], [12, 0]),
    poly([60, 30], [72, 71], [82, 100]),
    poly([43, 33], [29, 57], [28, 100]),
    poly([29, 57], [10, 72]),
  ),
  // the triangle
  triangulum: join(poly([105, 108], [31, -9], [-7, 17], [105, 108]), poly([84, 80], [36, 14], [14, 27])),
  // the ram lying down, his horn curled
  aries: join(
    ring(92, 66, 8),
    curve([86, 58], [80, 42], [95, 42], [106, 48], [100, 58]),
    curve([84, 62], [60, 26], [26, 20], [-6, 18], [0, 40], [20, 58], [52, 64], [84, 70]),
    poly([24, 56], [22, 76]),
    poly([60, 64], [62, 82]),
  ),
  // the princess, chained by her wrists
  andromeda: join(
    ring(4, 13, 7),
    curve([9, 20], [30, 38], [43, 54]),
    curve([43, 54], [70, 74], [100, 80]),
    curve([43, 54], [58, 90], [90, 98]),
    poly([28, 38], [54, 42], [70, 30]),
    poly([70, 30], [74, 22], [80, 26], [76, 18]),
    poly([20, 32], [12, 50], [4, 56]),
  ),
  // the king: his crown, robe and sceptre
  cepheus: join(
    poly([16, -2], [18, -10], [24, -4], [30, -10], [32, -2], [16, -2]),
    poly([24, 0], [64, 38], [76, 76], [46, 100], [27, 59], [24, 0]),
    poly([64, 38], [90, 20]),
    ring(92, 17, 3),
    poly([27, 59], [64, 38]),
  ),
  // the hero with his sword up and Medusa's head in his hand
  perseus: join(
    ring(76, -6, 6),
    poly([73, 0], [65, 11], [53, 26], [41, 35]),
    poly([41, 35], [27, 66], [28, 100]),
    poly([53, 26], [66, 63], [72, 96]),
    poly([65, 11], [90, 4], [106, -8]),
    poly([41, 35], [26, 32]),
    ring(18, 30, 7),
    poly([12, 24], [6, 18]),
    poly([12, 36], [5, 42]),
  ),
  // the southern triangle
  'triangulum-australe': join(poly([-8, 95], [61, 2], [109, 89], [-8, 95]), poly([16, 82], [60, 26], [86, 78], [16, 82])),
  // the southern cross: a kite round the cross
  crux: join(poly([50, -9], [93, 27], [60, 110], [6, 45], [50, -9]), ring(70, 55, 4)),
  // the centaur: horse's body and legs, a man's torso, his spear
  centaurus: join(
    curve([22, 72], [50, 50], [80, 54], [102, 58], [99, 67]),
    curve([42, 72], [70, 82], [97, 72]),
    poly([42, 70], [29, 96]),
    poly([30, 74], [12, 100]),
    poly([80, 62], [84, 92]),
    poly([94, 68], [100, 96]),
    poly([22, 72], [31, 43], [42, 68]),
    poly([31, 43], [1, 26]),
    poly([31, 43], [21, 6]),
    ring(21, 0, 6),
    poly([1, 26], [-9, 8]),
  ),
}

/**
 * A few constellations are turned in the storybook chart so their figure stands the right way up
 * (Hanna, 4 Dec 2026): the twins standing, Andromeda upright, the eagle with its wings spread,
 * the ram lying level. Degrees, clockwise on screen.
 */
export const TURN: Readonly<Record<string, number>> = { gemini: 62, andromeda: 245, aquila: -90, aries: -23, 'canis-major': 40 }

/** A constellation's stars in its own 0–100 box (turned first when it is in `TURN`), the space its figure is drawn in. */
export function ownStars(c: Constellation): Point[] {
  const flat = layoutSky([c], FIGURE_BOX, FIGURE_BOX, 0)[0]
  const deg = TURN[c.id]
  if (!deg || !flat.length) return flat
  const a = (deg * Math.PI) / 180
  const turned = flat.map((p) => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) }))
  const xs = turned.map((p) => p.x)
  const ys = turned.map((p) => p.y)
  const w = Math.max(...xs) - Math.min(...xs) || 1e-6
  const h = Math.max(...ys) - Math.min(...ys) || 1e-6
  const k = FIGURE_BOX / Math.max(w, h)
  const ox = (FIGURE_BOX - w * k) / 2 - Math.min(...xs) * k
  const oy = (FIGURE_BOX - h * k) / 2 - Math.min(...ys) * k
  return turned.map((p) => ({ x: ox + p.x * k, y: oy + p.y * k }))
}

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
}/** The drawings, by constellation id. */
export const FIGURES: Readonly<Record<string, string>> = { ...SKETCHES, ...DRAWN }


