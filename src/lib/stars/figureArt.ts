/**
 * The tools for the constellation figure drawings (Night page, Hanna, 4 December 2026: "make the
 * constellations better"): smooth outlines like a classic star-chart poster, not stick figures.
 *
 * - `smooth`: a Catmull-Rom curve through points, written as cubic Béziers, open or closed. A point
 *   given twice makes a sharp corner (a horn tip, a claw, a toe).
 * - `frame`: a body's own frame along an axis (head to feet, tail to nose…), so one body shape can
 *   be laid along any two stars: `u` runs along the axis (0 to 1), `v` sideways, both in parts of
 *   the axis's length.
 * - `person` and `animal` build whole silhouettes on such a frame.
 *
 * Everything is worked out once, in the constellation's own 0–100 box (`figures.ts`).
 */

export type P = readonly [number, number]

const r1 = (n: number) => Math.round(n * 10) / 10
const pt = (p: P) => `${r1(p[0])} ${r1(p[1])}`

/** A smooth curve through the points (Catmull-Rom as cubic Béziers); `closed` joins the end to the start. */
export function smooth(points: readonly P[], closed = false): string {
  const n = points.length
  if (n < 2) return ''
  const at = (i: number): P => (closed ? points[((i % n) + n) % n] : points[Math.max(0, Math.min(n - 1, i))])
  let d = `M ${pt(points[0])}`
  const segs = closed ? n : n - 1
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const c1: P = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2: P = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C ${pt(c1)} ${pt(c2)} ${pt(p2)}`
  }
  return closed ? `${d} Z` : d
}

/** A frame along the axis from `a` to `b`: `(u, v)` → a point; `v` > 0 is to the left of a→b (on screen, y down). */
export function frame(a: P, b: P) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len = Math.hypot(dx, dy) || 1
  // the sideways direction: a→b turned a quarter
  const sx = dy / len
  const sy = -dx / len
  const map = (u: number, v: number): P => [a[0] + dx * u + sx * v * len, a[1] + dy * u + sy * v * len]
  /** which side (+1 or -1) a point is on */
  const side = (p: P) => (Math.sign((p[0] - a[0]) * sx + (p[1] - a[1]) * sy) || 1) as 1 | -1
  /** a point's place along the frame: [u, v] */
  const local = (p: P): [number, number] => {
    const px = p[0] - a[0]
    const py = p[1] - a[1]
    return [(px * dx + py * dy) / (len * len), (px * sx + py * sy) / len]
  }
  return { map, side, local, len }
}

const mapAll = (m: (u: number, v: number) => P, pts: ReadonlyArray<readonly [number, number]>) => pts.map(([u, v]) => m(u, v))

export interface PersonOptions {
  /** where the hands are (absolute points); each goes to the side it is on. Without one an arm hangs down. */
  hands?: P[]
  /** a long gown instead of a tunic and legs */
  gown?: boolean
  /** how broad the body is (1 = a slim figure) */
  broad?: number
  /** the face looks to this side (a small nose); default the + side */
  facing?: 1 | -1
}

/**
 * A standing person from `head` (the top of the head) to `feet`, as one smooth silhouette: a head
 * with a nose and chin running into the neck, shoulders, arms (hanging, or reaching to a hand),
 * waist, a tunic with two legs and feet, or a long gown. A few inner strokes: the belt and the
 * tunic's folds.
 */
export function person(head: P, feet: P, o: PersonOptions = {}): string {
  const f = frame(head, feet)
  const b = o.broad ?? 1
  const face = o.facing ?? 1
  const hands = o.hands ?? []
  const handFor = (s: 1 | -1) => hands.find((h) => f.side(h) === s)
  // one side of the body, from the neck down to the foot (s = +1 or -1), as [u, v] points
  const side = (s: 1 | -1): Array<readonly [number, number]> => {
    const out: Array<readonly [number, number]> = []
    out.push([0.13, s * 0.03 * b], [0.165, s * 0.1 * b])
    const hand = handFor(s)
    if (hand) {
      const [hu, hv] = f.local(hand)
      // the arm reaches out to the hand: outer edge, the hand, inner edge back to the armpit
      const eu = (0.18 + hu) / 2 - 0.03
      const ev = (s * 0.11 * b + hv) / 2 + s * 0.02
      out.push([eu - 0.015, ev + s * 0.02], [hu - 0.01, hv + s * 0.012], [hu + 0.015, hv], [hu + 0.01, hv - s * 0.018], [eu + 0.02, ev - s * 0.02], [0.25, s * 0.075 * b])
    } else {
      out.push([0.3, s * 0.115 * b], [0.44, s * 0.11 * b], [0.47, s * 0.095 * b], [0.44, s * 0.08 * b], [0.3, s * 0.08 * b], [0.26, s * 0.075 * b])
    }
    if (o.gown) {
      out.push([0.42, s * 0.065 * b], [0.7, s * 0.12 * b], [0.97, s * 0.17 * b], [1.0, s * 0.15 * b])
    } else {
      out.push([0.42, s * 0.065 * b], [0.6, s * 0.105 * b], [0.62, s * 0.06 * b], [0.8, s * 0.055 * b], [0.97, s * 0.06 * b], [1.0, s * 0.085 * b], [1.0, s * 0.012], [0.8, s * 0.015], [0.63, s * 0.01])
    }
    return out
  }
  // the head: crown, brow, nose (on the facing side), chin
  const headPts: Array<readonly [number, number]> = [
    [0.035, -face * 0.045],
    [0.0, -face * 0.01],
    [0.0, face * 0.02],
    [0.03, face * 0.045],
    [0.055, face * 0.06],
    [0.07, face * 0.05],
    [0.1, face * 0.042],
  ]
  // round the face side's body, between the legs, and back up the other side to the back of the head
  const outline = [...headPts.slice(1), ...side(face), ...(o.gown ? [] : [[0.6, 0] as const]), ...side(-face as 1 | -1).reverse(), [0.1, -face * 0.04] as const, headPts[0]]
  const parts = [smooth(mapAll(f.map, outline), true)]
  // a belt and a fold or two
  parts.push(smooth(mapAll(f.map, [[0.42, -0.06 * b], [0.43, 0], [0.42, 0.06 * b]])))
  if (o.gown) parts.push(smooth(mapAll(f.map, [[0.5, 0.02], [0.75, 0.04], [0.97, 0.06]])), smooth(mapAll(f.map, [[0.5, -0.03], [0.75, -0.05], [0.97, -0.07]])))
  else parts.push(smooth(mapAll(f.map, [[0.45, 0.03], [0.58, 0.05]])))
  // an eye
  parts.push(smooth(mapAll(f.map, [[0.035, face * 0.018], [0.04, face * 0.028]])))
  return parts.join(' ')
}

export interface AnimalOptions {
  /** front legs stretched forward and back legs back: leaping */
  leap?: boolean
  /** the tail: 'up' curls up, 'long' trails behind (a lion's, with a tuft) */
  tail?: 'up' | 'long' | 'short'
  /** a mane (a lion) */
  mane?: boolean
  /** ears: 'pointed' (a dog) or 'round' (a bear) */
  ears?: 'pointed' | 'round'
  /** how deep the body is (1 = a dog) */
  deep?: number
  /** a long snout (a dog) or a short one (a bear, a lion) */
  snout?: number
}

/**
 * A four-legged animal walking (or leaping) from `tail` to `nose`, its back to the + side of the
 * frame (on the flipped side, set `up` to -1). One silhouette with legs and paws, plus an eye and
 * the line of the far legs.
 */
export function animal(tail: P, nose: P, up: 1 | -1, o: AnimalOptions = {}): string {
  const f = frame(tail, nose)
  const k = o.deep ?? 1
  const s = up
  const sn = o.snout ?? 1
  const V = (u: number, v: number) => [u, s * v * k] as const
  const fore = o.leap ? [V(0.84, -0.1), V(1.0, -0.2), V(1.02, -0.24), V(0.95, -0.23), V(0.78, -0.13)] : [V(0.8, -0.14), V(0.81, -0.3), V(0.85, -0.32), V(0.77, -0.32), V(0.73, -0.15)]
  const hind = o.leap ? [V(0.24, -0.12), V(0.06, -0.24), V(0.0, -0.27), V(0.04, -0.21), V(0.18, -0.06)] : [V(0.28, -0.12), V(0.27, -0.3), V(0.31, -0.32), V(0.22, -0.32), V(0.18, -0.12)]
  const tailPts =
    o.tail === 'long'
      ? [V(0.02, 0.0), V(-0.08, -0.06), V(-0.12, 0.02), V(-0.09, 0.0), V(0.0, 0.06)]
      : o.tail === 'short'
        ? [V(0.02, 0.04), V(-0.02, 0.07), V(0.04, 0.08)]
        : [V(0.03, 0.02), V(-0.04, 0.12), V(-0.02, 0.2), V(0.0, 0.14), V(0.06, 0.07)]
  const head = [V(0.84, 0.16), V(0.86, 0.22), V(0.92, 0.22), V(0.96 + 0.04 * (sn - 1), 0.16), V(1.0 + 0.04 * (sn - 1), 0.1), V(0.97 + 0.03 * (sn - 1), 0.06), V(0.9, 0.06), V(0.86, 0.02)]
  const ears =
    o.ears === 'round'
      ? [V(0.86, 0.22), V(0.85, 0.27), V(0.89, 0.27), V(0.9, 0.22)]
      : [V(0.87, 0.22), V(0.86, 0.32), V(0.86, 0.32), V(0.9, 0.23)]
  const outline = [
    ...tailPts,
    V(0.15, 0.1),
    V(0.4, 0.11),
    V(0.62, 0.11),
    V(0.74, 0.13),
    ...ears.slice(0, 1),
    ...(o.ears ? ears.slice(1) : []),
    ...head.slice(1),
    V(0.8, -0.04),
    ...fore,
    V(0.6, -0.1),
    V(0.42, -0.1),
    ...hind,
    V(0.08, -0.04),
  ]
  const parts = [smooth(mapAll(f.map, outline), true)]
  // the far legs, just a line each, a little behind
  parts.push(smooth(mapAll(f.map, o.leap ? [V(0.8, -0.06), V(0.94, -0.16)] : [V(0.76, -0.12), V(0.74, -0.28)])))
  parts.push(smooth(mapAll(f.map, o.leap ? [V(0.22, -0.06), V(0.08, -0.18)] : [V(0.24, -0.1), V(0.24, -0.28)])))
  parts.push(smooth(mapAll(f.map, [V(0.91, 0.14), V(0.93, 0.15)])))
  if (o.mane) parts.push(smooth(mapAll(f.map, [V(0.72, 0.15), V(0.8, 0.3), V(0.92, 0.3), V(0.98, 0.18), V(0.94, 0.02), V(0.84, -0.06), V(0.74, 0.0)])), smooth(mapAll(f.map, [V(0.78, 0.22), V(0.82, 0.12), V(0.8, 0.02)])))
  return parts.join(' ')
}

const S = (pts: readonly P[], closed = false) => smooth(pts, closed)
const all = (...parts: string[]) => parts.join(' ')

/** The drawings made with these tools, by constellation id (they replace the first sketches). */
export const DRAWN: Readonly<Record<string, string>> = {
  // the hunter: club raised over his head, the lion's pelt held out as a shield, striding
  orion: all(
    S(
      [
        [49, -7], [54, -6], [56.5, -2], [57.5, 1], [55.5, 2.5], [55, 5], [52, 7],
        [62, 14], [71, 17], [80, 18.5], [85, 19], [85, 24], [79, 25], [70, 25.5], [63, 27],
        [58, 40], [56, 52], [62, 64], [67, 74], [60, 76], [67, 83], [74, 90], [79, 94], [81, 97], [74, 98], [65, 91], [54, 82],
        [48, 78], [43, 85], [40, 95], [39, 100], [30, 101], [31, 96], [32, 88], [33, 80], [28, 78], [32, 70], [40, 62],
        [32, 42], [26, 26], [21, 15], [16, 5], [12, -3], [12, -8], [17, -8], [21, 0], [28, 8], [44, 7], [43.5, 1], [45, -5],
      ],
      true,
    ),
    // the club
    S([[20, -6], [24, -9.5], [30, -11], [33, -8.5], [29, -5], [22, -3]], true),
    S([[13, -6], [21, -5]]),
    // the pelt shield, with its fringe
    S([[85, 6], [93, 4], [98, 14], [98, 30], [94, 42], [87, 44], [86, 31], [86, 18]], true),
    S([[98, 18], [103, 19]]),
    S([[98, 26], [103, 28]]),
    S([[97, 34], [101, 37]]),
    // belt, sword and the tunic's fold
    S([[39, 63], [48, 58], [57, 52]]),
    S([[48, 60], [47.5, 68], [46.5, 75]]),
    S([[42, 66], [44, 74]]),
    // an eye and the beard
    S([[52.5, -2], [54, -2.2]]),
    S([[50, 5], [53, 7.5], [56, 5.5]]),
  ),
  // the little dog leaping up towards Procyon
  'canis-minor': all(
    S(
      [
        [1, 100], [10, 87], [22, 76], [30, 66], [50, 47], [70, 30], [80, 18], [84, 6], [86, -6], [86, -6], [91, -1], [96, -3], [106, -1], [109, 4], [109, 4],
        [102, 7], [94, 12], [90, 20], [94, 30], [102, 34], [110, 36], [110, 41], [110, 41], [100, 42], [90, 40], [78, 46], [64, 60],
        [52, 66], [44, 80], [36, 90], [30, 92], [30, 92], [34, 84], [38, 76], [34, 74], [24, 82], [12, 92],
      ],
      true,
    ),
    S([[95, 3], [97, 3]]),
    S([[86, 34], [96, 40], [104, 44]]),
    S([[56, 62], [48, 76], [44, 88]]),
  ),
  // the charioteer, the reins in one hand and the whip in the other, the she-goat Capella on his shoulder
  auriga: all(
    person([38, -9], [50, 104], { hands: [[13, 49], [87, 72]], broad: 1.45, facing: 1 }),
    // the goat on his shoulder
    S([[52, 2], [55, -3], [61, -5], [67, -3], [70, -7], [70, -7], [72, -1], [68, 4], [60, 6]], true),
    S([[66, -4], [64, -10], [64, -10], [68, -5]]),
    // the whip
    S([[87, 72], [96, 56], [100, 40], [98, 28]]),
    // the reins
    S([[13, 49], [6, 62], [2, 76]]),
  ),
  // the great bear walking, the Dipper's bowl her back and belly, its handle her long tail
  'ursa-major': all(
    animal([52, 54], [111, 30], 1, { tail: 'short', ears: 'round', deep: 1.15, snout: 0.8 }),
    S([[56, 52], [38, 54], [20, 57], [0, 74]]),
  ),
  // the little bear, her long tail up to the Pole Star
  'ursa-minor': all(animal([40, 70], [84, 98], 1, { tail: 'short', ears: 'round', deep: 1.2, snout: 0.8 }), S([[42, 68], [36, 46], [37, 20], [44, 0]])),
  // the lion striding: the Sickle is his mane and head, Denebola the tuft of his tail
  leo: animal([10, 56], [106, 30], 1, { tail: 'long', mane: true, deep: 1.05, snout: 0.8 }),
  // the two hunting dogs, one after the other
  'canes-venatici': all(
    animal([58, 44], [100, 12], 1, { leap: true, tail: 'up', ears: 'pointed', deep: 0.9 }),
    animal([0, 88], [44, 56], 1, { leap: true, tail: 'up', ears: 'pointed', deep: 0.9 }),
  ),
  // the herdsman, his crook raised
  bootes: all(person([37, -10], [78, 104], { hands: [[7, 31]], broad: 1.3, facing: -1 }), S([[7, 31], [2, 14], [-4, -2], [-2, -9], [5, -9], [7, -3]])),
  // the maiden with her wings, an ear of wheat in her hand
  virgo: all(
    person([28, -6], [34, 102], { gown: true, hands: [[0, 52], [100, 43]], broad: 1.2, facing: 1 }),
    S([[36, 16], [50, 2], [66, -6], [80, -6], [72, 4], [78, 6], [66, 14], [70, 18], [56, 22], [40, 26]], true),
    S([[100, 43], [105, 34], [108, 24]]),
    S([[104, 36], [109, 33]]),
    S([[106, 30], [110, 26]]),
  ),
  // the hero, his club raised high
  hercules: all(person([46, -9], [30, 104], { hands: [[92, -4], [10, 2]], broad: 1.3, facing: 1 }), S([[88, 0], [94, -8], [100, -10], [104, -4], [98, 0], [92, 2]], true)),
  // the queen on her throne
  cassiopeia: all(
    S([[0, 19], [3, 36], [10, 46], [22, 51], [22, 51], [24, 68], [22, 86]]),
    S([[22, 51], [46, 64], [70, 80], [70, 98]]),
    S([[47, 37], [50, 31], [56, 32], [58, 38], [54, 44], [49, 43]], true),
    S([[47, 33], [48, 26], [51, 30], [53, 25], [55, 30], [58, 26], [58, 33]]),
    S([[54, 45], [62, 50], [80, 54], [100, 56]]),
    S([[50, 45], [44, 56], [46, 68], [60, 74], [76, 76], [86, 82], [86, 94], [94, 98]]),
    S([[58, 50], [66, 60], [80, 64], [92, 74], [92, 86]]),
  ),
  // the king with his crown and sceptre
  cepheus: all(
    person([22, -8], [46, 102], { gown: true, hands: [[64, 38], [76, 76]], broad: 1.4, facing: 1 }),
    S([[16, -5], [17, -11], [20, -7], [23, -11], [26, -7], [29, -11], [29, -4]]),
    S([[64, 38], [80, 22], [90, 12]]),
  ),
  // the hero with his sword up and Medusa's head in his hand
  perseus: all(
    person([76, -9], [28, 104], { hands: [[100, -6], [16, 30]], broad: 1.2, facing: 1 }),
    S([[96, -2], [104, -8], [110, -12]]),
    S([[10, 26], [14, 22], [20, 24], [22, 30], [18, 35], [12, 34]], true),
    S([[10, 28], [4, 24], [6, 20]]),
    S([[12, 34], [6, 38], [4, 42]]),
    S([[14, 22], [12, 16], [16, 14]]),
  ),
  // the winged horse's front half: the Great Square his body, the neck and head reaching out, his wing above
  pegasus: all(
    S([[0, 56], [4, 44], [0, 34], [4, 22]]),
    S([[4, 22], [12, 14], [30, 13], [46, 22], [52, 38], [62, 52], [78, 60], [88, 60], [90, 53], [90, 53], [95, 59], [100, 63], [108, 71], [107, 78], [98, 80], [88, 82], [72, 80], [56, 72], [44, 66], [38, 62], [20, 62], [0, 56]]),
    S([[44, 66], [38, 78], [42, 88], [34, 96], [34, 96], [30, 99]]),
    S([[52, 70], [50, 84], [56, 94], [50, 102], [50, 102], [46, 104]]),
    S([[86, 62], [78, 52], [70, 46], [64, 40]]),
    S([[44, 24], [56, 8], [72, -2], [86, -6], [80, 2], [86, 4], [74, 10], [78, 14], [64, 20], [56, 30]], true),
    S([[97, 67], [99, 67]]),
    S([[104, 75], [106, 75]]),
  ),
  // the swan in flight: long neck out to Albireo, wings spread wide
  cygnus: all(
    S([[29, 5], [35, 8], [42, 18], [53, 30], [63, 42], [73, 55], [85, 70], [95, 82], [100, 86], [105, 91], [105, 91], [99, 93], [91, 87], [78, 73], [66, 59], [54, 48], [42, 37], [32, 22]], true),
    S([[50, 31], [60, 20], [72, 12], [80, 10], [80, 10], [76, 18], [80, 21], [71, 26], [74, 30], [63, 34], [57, 38]], true),
    S([[45, 41], [34, 52], [20, 64], [6, 73], [0, 78], [0, 78], [10, 78], [7, 83], [20, 77], [17, 82], [30, 72], [42, 60], [51, 47]], true),
    S([[29, 5], [26, -2], [30, -4], [33, 2]]),
  ),
  // the dolphin leaping
  delphinus: all(
    S([[6, 3], [12, -2], [24, -6], [44, -4], [62, 12], [74, 40], [82, 70], [84, 92], [76, 106], [76, 106], [86, 100], [98, 106], [98, 106], [90, 94], [78, 74], [70, 46], [56, 24], [36, 14], [18, 10], [10, 8]], true),
    S([[46, -3], [50, -11], [58, 2]]),
    S([[16, 2], [18, 2]]),
    S([[10, 7], [18, 6]]),
  ),
  // the crab: a round shell, two big claws and legs
  cancer: all(
    S([[30, 50], [34, 42], [42, 38], [50, 42], [53, 50], [50, 60], [42, 64], [33, 60]], true),
    S([[38, 40], [32, 22], [34, 8], [39, 0], [39, 0], [44, 8], [40, 10], [46, 16], [40, 24], [44, 38]]),
    S([[50, 58], [62, 74], [72, 88], [77, 100], [77, 100], [84, 90], [80, 88], [82, 80], [74, 80], [56, 62]]),
    S([[32, 58], [26, 72], [23, 86]]),
    S([[30, 54], [18, 60], [12, 70]]),
    S([[30, 46], [18, 44], [10, 50]]),
    S([[52, 46], [64, 40], [70, 32]]),
    S([[53, 52], [66, 52], [74, 46]]),
    S([[39, 47], [41, 46]]),
    S([[45, 47], [47, 46]]),
  ),
  // the scorpion: claws reaching, the body in segments, the tail curling to its sting
  scorpius: all(
    S([[62, 30], [69, 24], [76, 30], [72, 38], [60, 52], [54, 64], [52, 78], [50, 92], [42, 101], [30, 103], [16, 103], [6, 98], [0, 90], [4, 80], [12, 72], [18, 64], [12, 62], [8, 72], [6, 80], [6, 88], [12, 94], [24, 96], [38, 94], [44, 86], [44, 74], [46, 60], [52, 48], [60, 38]], true),
    S([[18, 64], [14, 58], [18, 56]]),
    S([[70, 26], [84, 12], [93, 2], [96, -2], [102, -2], [104, 4], [98, 6], [102, 12], [96, 14], [90, 10], [78, 26]]),
    S([[74, 32], [90, 30], [98, 28], [104, 26], [108, 32], [104, 36], [108, 40], [100, 40], [90, 36], [76, 36]]),
    S([[56, 58], [48, 56]]),
    S([[54, 68], [46, 68]]),
    S([[52, 80], [44, 80]]),
  ),
  // the centaur: horse's body and legs, a man's torso, his spear
  centaurus: all(
    S([[22, 70], [36, 60], [56, 54], [80, 52], [96, 56], [102, 62], [100, 70], [97, 96], [97, 96], [92, 96], [92, 76], [84, 72], [84, 92], [84, 92], [79, 92], [78, 74], [62, 76], [44, 74], [40, 84], [30, 96], [30, 96], [26, 93], [32, 80], [30, 74], [22, 84], [12, 100], [12, 100], [8, 97], [16, 82], [20, 72]]),
    S([[22, 70], [28, 50], [31, 40], [24, 34], [12, 30], [2, 26], [2, 26], [6, 22], [16, 24], [26, 26], [28, 16], [22, 10], [20, 2], [24, -4], [30, 0], [32, 8], [28, 16]]),
    S([[34, 40], [40, 52], [44, 70]]),
    S([[2, 26], [-6, 12], [-10, 4]]),
    S([[102, 62], [110, 70], [108, 82]]),
  ),
  // the twins standing side by side (the constellation turned upright), Pollux's arm over Castor's shoulder
  gemini: all(
    S([[44, -2], [43, -7], [47, -10], [52, -7], [53, -1], [50, 4], [47, 6], [44, 4]], true),
    S([[65, 2], [64, -4], [69, -8], [74, -5], [75, 1], [72, 6], [69, 7], [66, 6]], true),
    S(
      [
        [45, 7], [38, 12], [33, 20], [29, 32], [27, 44], [26, 52], [26, 52], [30, 52], [32, 42], [34, 32], [35, 40], [34, 50], [33, 58], [31, 66], [31, 80], [29, 94], [26, 99], [26, 99],
        [34, 99], [35, 88], [37, 74], [40, 64], [42, 74], [43, 88], [44, 98], [44, 98], [50, 98], [48, 86], [48, 72], [50, 64], [48, 54], [48, 42], [50, 28], [54, 18], [52, 10], [49, 7],
      ],
      true,
    ),
    S(
      [
        [66, 8], [59, 13], [56, 22], [57, 36], [58, 48], [60, 58], [57, 66], [59, 80], [59, 94], [56, 99], [56, 99], [64, 100], [64, 90], [65, 78], [66, 68], [68, 78], [69, 90], [68, 100], [68, 100],
        [76, 100], [73, 90], [73, 78], [75, 66], [72, 58], [72, 46], [74, 32], [76, 26], [80, 36], [83, 48], [84, 54], [84, 54], [88, 52], [87, 42], [84, 26], [80, 15], [72, 12], [72, 8],
      ],
      true,
    ),
    // Pollux's arm over his brother's shoulders
    S([[52, 13], [62, 9], [72, 10], [79, 14], [79, 14], [77, 18], [70, 15], [62, 15], [54, 19]], true),
    // belts, eyes
    S([[34, 46], [48, 46]]),
    S([[58, 47], [72, 47]]),
    S([[49, -3], [50.5, -3]]),
    S([[70, -2], [71.5, -2]]),
  ),
  // the bull: a big head with its eye in the V of the Hyades, long horns curving up, a strong neck, folded front legs
  taurus: all(
    S([[60, 56], [55, 63], [56, 74], [60, 84], [63, 92], [70, 95], [76, 92], [78, 84], [80, 72], [76, 60], [70, 55]], true),
    S([[64, 87], [66, 85], [68, 87], [66, 89]], true),
    S([[70, 88], [72, 86], [74, 88], [72, 90]], true),
    S([[57, 69], [60, 67], [64, 68], [61, 71]], true),
    S([[68, 66], [71, 64], [74, 66], [71, 68]], true),
    S([[65, 57], [58, 40], [44, 26], [28, 20], [13, 24], [13, 24], [26, 26], [40, 31], [53, 43], [60, 60]], true),
    S([[57, 63], [44, 48], [26, 42], [10, 44], [0, 52], [0, 52], [11, 50], [27, 48], [42, 55], [55, 68]], true),
    S([[77, 61], [85, 55], [93, 56], [87, 64], [80, 67]], true),
    S([[74, 57], [83, 47], [93, 40], [102, 38], [110, 42]]),
    S([[110, 42], [106, 52], [110, 62], [106, 72], [110, 82]]),
    S([[78, 90], [87, 97], [97, 99], [106, 93], [110, 82]]),
    S([[84, 52], [88, 64], [86, 78]]),
    S([[94, 45], [98, 58], [98, 74]]),
    S([[86, 98], [80, 103], [72, 103], [66, 100], [66, 100], [68, 106], [76, 109], [90, 105]]),
    S([[98, 99], [94, 105], [88, 109], [88, 109], [96, 110], [104, 103]]),
  ),
  // the great dog leaping to the right (the constellation turned level): head down, forelegs reaching, tail streaming
  'canis-major': all(
    S(
      [
        [78, 3], [78, 3], [81, 9], [87, 10], [94, 17], [100, 29], [103, 35], [102, 40], [96, 41], [88, 39], [80, 39], [76, 46],
        [84, 54], [92, 62], [98, 68], [101, 72], [101, 72], [94, 74], [86, 65], [77, 57], [78, 63], [82, 72], [81, 77], [81, 77], [74, 75], [70, 61],
        [60, 51], [46, 51], [36, 52], [26, 56], [16, 64], [10, 64], [10, 64], [16, 56], [22, 49], [21, 44], [12, 41], [0, 38], [0, 38],
        [3, 34], [12, 33], [22, 30], [28, 27], [44, 25], [60, 23], [70, 19], [75, 13], [75, 9],
      ],
      true,
    ),
    S([[36, 50], [34, 62], [30, 72]]),
    S([[89, 21], [91, 21.5]]),
    S([[95, 39], [100, 38]]),
    S([[70, 24], [74, 32], [76, 42]]),
  ),
  // the ram lying, woolly, his horn curled round (turned level)
  aries: all(
    S(
      [
        [72, 34], [70, 28], [64, 25], [58, 20], [52, 20], [44, 17], [38, 20], [30, 19], [26, 24], [18, 24], [14, 30], [8, 32], [6, 40], [4, 48], [8, 56],
        [14, 62], [22, 62], [30, 66], [36, 63], [44, 66], [50, 62], [58, 64], [62, 60], [70, 58],
      ],
    ),
    S([[72, 34], [80, 34], [88, 40], [94, 46], [100, 56], [100, 62], [94, 64], [84, 60], [74, 56], [70, 58]]),
    S([[86, 38], [82, 30], [74, 29], [69, 36], [72, 45], [80, 46], [83, 40], [79, 36], [75, 39], [77, 42]]),
    S([[90, 48], [92, 48]]),
    S([[96, 58], [99, 58]]),
    S([[20, 62], [16, 70], [26, 72]]),
    S([[56, 63], [54, 71], [64, 72]]),
    S([[4, 44], [0, 46], [2, 50]]),
    S([[24, 34], [28, 38], [24, 42]]),
    S([[40, 30], [44, 34], [40, 38]]),
    S([[56, 32], [60, 36], [56, 40]]),
  ),
  // the eagle flying, wings spread wide and even, head turned, tail fanned (turned with its wings up)
  aquila: all(
    S([[46, 34], [34, 24], [20, 14], [8, 8], [0, 7], [0, 7], [4, 16], [2, 22], [10, 28], [8, 36], [16, 42], [14, 50], [22, 54], [20, 62], [30, 60], [32, 66], [40, 58], [46, 48]], true),
    S([[54, 34], [66, 24], [80, 14], [92, 8], [100, 7], [100, 7], [96, 16], [98, 22], [90, 28], [92, 36], [84, 42], [86, 50], [78, 54], [80, 62], [70, 60], [68, 66], [60, 58], [54, 48]], true),
    S(
      [
        [50, 14], [54, 12], [58, 15], [63, 17], [63, 17], [57, 19], [56, 24], [58, 32], [60, 46], [60, 62], [58, 74], [66, 84], [78, 94], [78, 94], [70, 96], [62, 92], [56, 96], [50, 92],
        [44, 96], [38, 92], [30, 94], [30, 94], [40, 84], [44, 74], [42, 62], [42, 46], [44, 32], [47, 22], [47, 17],
      ],
      true,
    ),
    S([[53, 15], [54.5, 15]]),
    S([[46, 66], [44, 74], [40, 76]]),
    S([[56, 66], [58, 74], [62, 76]]),
    S([[12, 18], [24, 30], [34, 40]]),
    S([[88, 18], [76, 30], [66, 40]]),
  ),
  // the princess standing, her arms out to the sides in chains, her dress flowing (turned upright)
  andromeda: all(
    S([[49, -4], [52, -9], [58, -7], [59, -1], [56, 4], [52, 6], [49, 2]], true),
    S([[49, -4], [45, 2], [44, 10], [46, 15]]),
    S(
      [
        [57, 6], [66, 14], [78, 16], [90, 18], [98, 20], [102, 22], [102, 26], [102, 26], [92, 26], [78, 26], [68, 27], [66, 36], [62, 46], [60, 50],
        [64, 62], [68, 76], [70, 90], [72, 100], [64, 98], [56, 102], [48, 98], [40, 102], [32, 99], [34, 84], [40, 66], [46, 52],
        [46, 40], [44, 28], [34, 26], [20, 26], [8, 26], [2, 26], [2, 22], [2, 22], [10, 20], [24, 18], [36, 16], [44, 12], [52, 6],
      ],
      true,
    ),
    S([[2, 24], [-3, 22], [-6, 26], [-10, 24]]),
    S([[102, 24], [106, 22], [108, 26], [111, 24]]),
    S([[46, 50], [60, 50]]),
    S([[58, 56], [60, 74], [62, 96]]),
    S([[50, 58], [48, 76], [44, 96]]),
    S([[54, -1], [55.5, -1]]),
  ),
}
