/**
 * The 3D models of the music feature (T-0156): the music corner in the book room and the
 * little orchestra in the garden. Everything is built from primitives and merged into one
 * geometry with its colours in the vertices, like the garden's plants (`mergeParts`), so a
 * whole model is one draw call. No textures, no `uv`.
 *
 * The garden models are very low-poly on purpose: the garden is near its phone budget
 * (60 draw calls, 20,000 triangles), and the musicians are seen small.
 */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeParts } from '../garden/plantModel'

export type Instrument =
  | 'harp'
  | 'violin'
  | 'glockenspiel'
  | 'trumpet'
  | 'bassoon'
  | 'timpani'
  | 'doubleBass'
  | 'cello'
  | 'frenchHorn'
  | 'flute'
  | 'tuba'
  | 'clarinet'
  | 'oboe'

export const INSTRUMENTS: readonly Instrument[] = [
  'harp',
  'violin',
  'glockenspiel',
  'trumpet',
  'bassoon',
  'timpani',
  'doubleBass',
  'cello',
  'frenchHorn',
  'flute',
  'tuba',
  'clarinet',
  'oboe',
]

export const INSTRUMENT_FAMILY: Record<Instrument, 'strings' | 'woodwinds' | 'brass' | 'percussion'> = {
  harp: 'strings',
  violin: 'strings',
  cello: 'strings',
  doubleBass: 'strings',
  flute: 'woodwinds',
  clarinet: 'woodwinds',
  oboe: 'woodwinds',
  bassoon: 'woodwinds',
  trumpet: 'brass',
  frenchHorn: 'brass',
  tuba: 'brass',
  glockenspiel: 'percussion',
  timpani: 'percussion',
}

// ---- colours ---------------------------------------------------------------------------

const LILAC = '#b9a3d8'
const ROSE = '#f2b8c6'
const MINT = '#a8dcc4'
const BUTTER = '#f6e3a1'
const SKY = '#a9cdea'
const CREAM = '#f7efe0'
const CLARINET_WOOD = '#3b2a20'
const OBOE_WOOD = '#5a3b28'
const STRING_WOOD = '#a8693a'
const BASS_WOOD = '#8a5230'
const BASSOON_WOOD = '#7a3b2a'
const SILVER = '#d6d9de'
const SILVER_DARK = '#a4abb6'
const BRASS = '#d9b24a'
const BRASS_DARK = '#8f6f22'
const COPPER = '#c07a45'
const INK = '#3a3350'
const BLACK = '#2b2622'
const REED = '#e8d49a'
const CORK = '#c9a26b'

// ---- building blocks -------------------------------------------------------------------

type V3 = [number, number, number]
interface Part {
  geometry: THREE.BufferGeometry
  colour: string
  matrix: THREE.Matrix4
}

class Kit {
  parts: Part[] = []
  add(geometry: THREE.BufferGeometry, colour: string, matrix: THREE.Matrix4 = new THREE.Matrix4()): this {
    this.parts.push({ geometry, colour, matrix })
    return this
  }
  merge(): THREE.BufferGeometry {
    return mergeParts(this.parts)
  }
}

const ni = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g)

function raw(position: number[], normal: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(position), 3))
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(normal), 3))
  return g
}

/** Position, rotation (Euler, radians) and scale as one matrix. */
function trs(p: V3, r: V3 = [0, 0, 0], s: V3 | number = 1): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(...p),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
    typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s),
  )
}

const dist = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/**
 * A frame whose origin is `a` and whose +y runs towards `b` (not scaled: local y is in the
 * same units). Its +z points as nearly towards `face` as it can.
 */
function along(a: V3, b: V3, face: V3 = [0, 0, 1]): THREE.Matrix4 {
  const y = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
  const f = new THREE.Vector3(...face).normalize()
  if (Math.abs(y.dot(f)) > 0.95) {
    if (Math.abs(y.y) > 0.9) f.set(0, 0, 1)
    else f.set(0, 1, 0)
  }
  const x = new THREE.Vector3().crossVectors(y, f).normalize()
  const z = new THREE.Vector3().crossVectors(x, y)
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(a[0], a[1], a[2])
}

/**
 * A shape turned around the y axis: `profile` is [radius, y] pairs with y not going down.
 * Smooth normals; a radius of 0 closes the shape without wasting triangles.
 */
function lathe(profile: [number, number][], sides: number, phase = 0): THREE.BufferGeometry {
  const pn: [number, number][] = profile.map(() => [0, 0])
  for (let i = 0; i < profile.length - 1; i++) {
    const dr = profile[i + 1][0] - profile[i][0]
    const dy = profile[i + 1][1] - profile[i][1]
    const l = Math.hypot(dr, dy)
    if (l === 0) continue
    for (const k of [i, i + 1]) {
      pn[k][0] += dy / l
      pn[k][1] -= dr / l
    }
  }
  const pos: number[] = []
  const nor: number[] = []
  const put = (i: number, j: number) => {
    const a = phase + (j / sides) * Math.PI * 2
    const c = Math.cos(a)
    const s = Math.sin(a)
    const [r, y] = profile[i]
    const l = Math.hypot(pn[i][0], pn[i][1]) || 1
    pos.push(r * c, y, r * s)
    nor.push((pn[i][0] / l) * c, pn[i][1] / l, (pn[i][0] / l) * s)
  }
  for (let i = 0; i < profile.length - 1; i++) {
    for (let j = 0; j < sides; j++) {
      if (profile[i][0] > 0) {
        put(i, j)
        put(i + 1, j)
        put(i, j + 1)
      }
      if (profile[i + 1][0] > 0) {
        put(i, j + 1)
        put(i + 1, j)
        put(i + 1, j + 1)
      }
    }
  }
  return raw(pos, nor)
}

/** A flat polygon (a fan), turned so that it faces `toward`. */
function face(points: V3[], toward: V3): THREE.BufferGeometry {
  const p = points.map((q) => new THREE.Vector3(...q))
  const n = new THREE.Vector3().crossVectors(p[1].clone().sub(p[0]), p[2].clone().sub(p[0])).normalize()
  if (n.dot(new THREE.Vector3(...toward)) < 0) {
    p.reverse()
    n.negate()
  }
  const pos: number[] = []
  const nor: number[] = []
  for (let i = 1; i < p.length - 1; i++) {
    for (const v of [p[0], p[i], p[i + 1]]) {
      pos.push(v.x, v.y, v.z)
      nor.push(n.x, n.y, n.z)
    }
  }
  return raw(pos, nor)
}

/** A flat disc in the xz plane at height y, facing up (`up` 1) or down (-1): sides - 2 triangles. */
function disc(sides: number, r: number, y = 0, up: 1 | -1 = 1, phase = 0): THREE.BufferGeometry {
  const pts: V3[] = []
  for (let j = 0; j < sides; j++) {
    const a = phase + (j / sides) * Math.PI * 2
    pts.push([r * Math.cos(a), y, r * Math.sin(a)])
  }
  return face(pts, [0, up, 0])
}

/** An oval in the xy plane at depth z, facing +z. */
function oval(sides: number, cx: number, cy: number, rx: number, ry: number, z = 0): THREE.BufferGeometry {
  const pts: V3[] = []
  for (let j = 0; j < sides; j++) {
    const a = ((j + 0.5) / sides) * Math.PI * 2
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a), z])
  }
  return face(pts, [0, 0, 1])
}

/** A thin open tube from a to b: 2 triangles per side. */
function rod(kit: Kit, a: V3, b: V3, r: number, colour: string, sides = 3): void {
  kit.add(lathe([[r, 0], [r, dist(a, b)]], sides, Math.PI / 6), colour, along(a, b))
}

/** A flat strip from a to b, seen from both sides (4 triangles); its flat side faces `toward`. */
function blade(kit: Kit, a: V3, b: V3, w: number, colour: string, toward: V3 = [0, 0, 1]): void {
  const l = dist(a, b)
  const pts: V3[] = [[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, l, 0], [-w / 2, l, 0]]
  const m = along(a, b, toward)
  kit.add(face(pts, [0, 0, 1]), colour, m)
  kit.add(face(pts, [0, 0, -1]), colour, m)
}

/** A mallet: a stick from the hand to the head, and a little pointed head (7 or 8 triangles). */
function mallet(kit: Kit, hand: V3, head: V3, stick: string, colour: string, closed: boolean): void {
  blade(kit, hand, head, 0.022, stick, [0, 0.6, 0.8])
  const m = along(lerp(hand, head, 0.86), head)
  kit.add(lathe([[0.05, 0], [0, 0.085]], 3), colour, m)
  if (closed) kit.add(disc(3, 0.05, 0, -1), colour, m)
}

function shade(colour: string, k: number): string {
  return `#${new THREE.Color(colour).multiplyScalar(k).getHexString()}`
}

// ---- A. the music corner in the book room (metres) ----------------------------------------

export interface MusicCornerGeometry {
  wood: THREE.BufferGeometry
  metal: THREE.BufferGeometry
}

/** The corner's bounding box: centred on the origin in x and z, standing on y = 0. */
export const MUSIC_CORNER_SIZE: { width: number; depth: number; height: number } = { width: 0.68, depth: 0.3, height: 1.06 }

// the instrument stand (left) and the music stand (right)
const RACK_X = -0.175
const RACK_Z = 0.025
const RACK_TOP = 0.03
const PEG_SEAT = 0.01
const STAND_X = 0.175
const STAND_Z = -0.03
const DESK_Y = 0.94
const DESK_TILT = 0.3
const DESK_H = 0.21

/** Where a floating note starts: just above the sheet on the music stand. */
export const MUSIC_STAND_TOP: [number, number, number] = [STAND_X, 1.07, STAND_Z - 0.02]

const BODY_SIDES = 12

/** A silver ring around a tube, bevelled into it. */
function ring(metal: Kit, base: THREE.Matrix4, y: number, r: number, h: number): void {
  metal.add(lathe([[r - 0.002, y], [r, y + 0.0015], [r, y + h - 0.0015], [r - 0.002, y + h]], BODY_SIDES), SILVER, base)
}

/** A round key cup lying on a tube of radius `r`, `turn` radians around it from the front. */
function keyCup(metal: Kit, base: THREE.Matrix4, y: number, r: number, size: number, turn = 0): void {
  const m = base.clone().multiply(trs([0, 0, 0], [0, turn, 0])).multiply(trs([0, y, r - 0.001], [Math.PI / 2, 0, 0]))
  metal.add(lathe([[size, 0], [size, 0.0045], [0, 0.0045]], 6), SILVER, m)
}

/** The thin rod the keys hang on. */
function keyRod(metal: Kit, base: THREE.Matrix4, y0: number, y1: number, r: number, turn: number): void {
  const m = base.clone().multiply(trs([0, 0, 0], [0, turn, 0])).multiply(trs([0, 0, r + 0.002]))
  metal.add(lathe([[0.0016, y0], [0.0016, y1]], 4), SILVER, m)
}

/** A clarinet standing on its bell: 0.66 m, origin at the bottom of the bell. */
function cornerClarinet(wood: Kit, metal: Kit, base: THREE.Matrix4): void {
  wood.add(
    lathe(
      [
        [0.03, 0], [0.04, 0.002], [0.04, 0.008], [0.033, 0.035], [0.024, 0.075], [0.0185, 0.105], // the bell
        [0.015, 0.112], [0.0145, 0.52], // the two joints
        [0.0165, 0.525], [0.0172, 0.555], [0.0155, 0.585], // the barrel
        [0.0135, 0.59], [0.0115, 0.635], [0.006, 0.66], [0, 0.66], // the mouthpiece
      ],
      BODY_SIDES,
    ),
    CLARINET_WOOD,
    base,
  )
  wood.add(new THREE.BoxGeometry(0.008, 0.05, 0.002).toNonIndexed(), REED, base.clone().multiply(trs([0, 0.63, 0.0125], [-0.1, 0, 0])))
  ring(metal, base, 0.103, 0.0205, 0.009)
  ring(metal, base, 0.316, 0.0165, 0.008)
  ring(metal, base, 0.518, 0.0182, 0.008)
  ring(metal, base, 0.582, 0.0172, 0.008)
  ring(metal, base, 0.6, 0.0148, 0.013) // the ligature
  const r = 0.0148
  for (const y of [0.16, 0.2, 0.24, 0.36, 0.4, 0.44]) keyCup(metal, base, y, r, 0.0065)
  keyCup(metal, base, 0.14, r, 0.0075, 0.9)
  keyCup(metal, base, 0.475, r, 0.006, -0.9)
  keyRod(metal, base, 0.13, 0.3, r, 0.55)
  keyRod(metal, base, 0.335, 0.5, r, 0.55)
}

/** An oboe standing on its bell: 0.62 m with its reed, origin at the bottom of the bell. */
function cornerOboe(wood: Kit, metal: Kit, base: THREE.Matrix4): void {
  wood.add(
    lathe(
      [
        [0.017, 0], [0.023, 0.002], [0.023, 0.008], [0.02, 0.03], [0.0155, 0.06], [0.0135, 0.085], // the bell
        [0.0125, 0.09], [0.0085, 0.5], // the body, narrowing upwards
        [0.0105, 0.505], [0.0115, 0.525], [0.0095, 0.545], [0.0075, 0.55], [0.0075, 0.553], [0, 0.553], // the top
      ],
      BODY_SIDES,
    ),
    OBOE_WOOD,
    base,
  )
  wood.add(lathe([[0.0028, 0.553], [0.0028, 0.59]], 6), CORK, base)
  wood.add(lathe([[0.0028, 0.59], [0.0055, 0.613], [0.005, 0.62], [0, 0.62]], 4, Math.PI / 4), REED, base.clone().multiply(trs([0, 0, 0], [0, 0, 0], [1, 1, 0.3])))
  const radius = (y: number) => 0.0125 - ((y - 0.09) / 0.41) * 0.004
  ring(metal, base, 0.083, 0.0155, 0.008)
  ring(metal, base, 0.29, 0.0125, 0.008)
  ring(metal, base, 0.497, 0.0108, 0.008)
  for (const y of [0.13, 0.165, 0.2, 0.235, 0.33, 0.365, 0.4, 0.435]) keyCup(metal, base, y, radius(y), 0.005)
  keyCup(metal, base, 0.115, radius(0.115), 0.006, -0.9)
  keyCup(metal, base, 0.455, radius(0.455), 0.005, 0.9)
  keyRod(metal, base, 0.105, 0.27, radius(0.19), 0.6)
  keyRod(metal, base, 0.31, 0.47, radius(0.39), 0.6)
}

export function musicCornerGeometry(): MusicCornerGeometry {
  const wood = new Kit()
  const metal = new Kit()

  // the instrument stand: a wooden base with two pegs
  wood.add(ni(new RoundedBoxGeometry(0.3, RACK_TOP, 0.17, 1, 0.008)), STRING_WOOD, trs([RACK_X, RACK_TOP / 2, RACK_Z]))
  const pegs: [number, (w: Kit, m: Kit, b: THREE.Matrix4) => void][] = [
    [-0.075, cornerClarinet],
    [0.075, cornerOboe],
  ]
  for (const [dx, build] of pegs) {
    wood.add(
      lathe([[0.03, 0], [0.03, PEG_SEAT], [0.011, PEG_SEAT + 0.003], [0.008, 0.085], [0, 0.09]], 8),
      shade(STRING_WOOD, 0.85),
      trs([RACK_X + dx, RACK_TOP, RACK_Z]),
    )
    build(wood, metal, trs([RACK_X + dx, RACK_TOP + PEG_SEAT, RACK_Z]))
  }

  // the lilac ribbon, tied in a bow on the front of the base
  const bow = trs([RACK_X, RACK_TOP + 0.006, RACK_Z + 0.085], [-0.5, 0, 0])
  const ball = (w: number, h: number) => new THREE.SphereGeometry(1, w, h).toNonIndexed()
  for (const s of [-1, 1]) {
    wood.add(ball(6, 4), LILAC, bow.clone().multiply(trs([s * 0.03, 0.004, 0], [0, 0, s * 0.3], [0.03, 0.017, 0.009])))
    wood.add(
      new THREE.BoxGeometry(0.014, 0.034, 0.003).toNonIndexed(),
      shade(LILAC, 0.92),
      trs([RACK_X + s * 0.014, RACK_TOP - 0.008, RACK_Z + 0.0875], [0, 0, s * 0.35]),
    )
  }
  wood.add(ball(5, 3), shade(LILAC, 0.92), bow.clone().multiply(trs([0, 0, 0.002], [0, 0, 0], [0.011, 0.011, 0.009])))

  // the music stand: tripod, pole, tilted desk
  const stand = trs([STAND_X, 0, STAND_Z])
  for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + (k * Math.PI * 2) / 3
    const c = Math.cos(a)
    const s = Math.sin(a)
    const top: V3 = [STAND_X + 0.012 * c, 0.2, STAND_Z + 0.012 * s]
    const foot: V3 = [STAND_X + 0.16 * c, 0.012, STAND_Z + 0.16 * s]
    metal.add(lathe([[0.006, 0], [0.006, dist(top, foot)]], 6), SILVER, along(top, foot))
    wood.add(ball(5, 3), BLACK, trs(foot, [0, 0, 0], 0.012))
  }
  metal.add(lathe([[0.013, 0.17], [0.016, 0.175], [0.016, 0.215], [0.013, 0.22]], 8), SILVER_DARK, stand)
  metal.add(lathe([[0, 0.02], [0.0095, 0.02], [0.0095, 0.62]], 8), SILVER, stand)
  metal.add(lathe([[0.007, 0.62], [0.007, 0.935]], 8), SILVER, stand)
  wood.add(lathe([[0.0095, 0.6], [0.015, 0.605], [0.015, 0.64], [0.0095, 0.645]], 8), BLACK, stand)
  wood.add(ball(5, 3), BLACK, trs([STAND_X + 0.021, 0.622, STAND_Z], [0, 0, 0], 0.009))
  metal.add(new THREE.BoxGeometry(0.03, 0.03, 0.014).toNonIndexed(), SILVER_DARK, trs([STAND_X, 0.93, STAND_Z + 0.005]))

  const desk = trs([STAND_X, DESK_Y, STAND_Z + 0.012], [-DESK_TILT, 0, 0])
  metal.add(ni(new RoundedBoxGeometry(0.3, DESK_H, 0.006, 1, 0.003)), SILVER, desk)
  metal.add(new THREE.BoxGeometry(0.3, 0.01, 0.03).toNonIndexed(), SILVER, desk.clone().multiply(trs([0, -DESK_H / 2, 0.015])))

  // the sheet of music, with two staves and a few notes
  const sheetY = -0.012
  wood.add(new THREE.BoxGeometry(0.2, 0.16, 0.002).toNonIndexed(), CREAM, desk.clone().multiply(trs([0, sheetY, 0.004])))
  const ink = 0.0062
  const strip = (x0: number, x1: number, y0: number, y1: number) =>
    wood.add(face([[x0, y0, ink], [x1, y0, ink], [x1, y1, ink], [x0, y1, ink]], [0, 0, 1]), INK, desk)
  const steps = [-0.009, 0.0045, -0.0045]
  for (const [row, y0] of [sheetY + 0.035, sheetY - 0.04].entries()) {
    for (let l = 0; l < 4; l++) {
      const y = y0 + (l - 1.5) * 0.009
      strip(-0.085, 0.085, y - 0.0006, y + 0.0006)
    }
    for (let n = 0; n < 3; n++) {
      const x = -0.055 + n * 0.05 + row * 0.012
      const y = y0 + steps[(n + row) % 3]
      wood.add(oval(6, x, y, 0.006, 0.0046, ink + 0.0003), INK, desk)
      strip(x + 0.0048, x + 0.006, y, y + 0.024)
    }
  }

  return { wood: wood.merge(), metal: metal.merge() }
}

// ---- B. the garden orchestra (the musician is 1.0 tall) -----------------------------------

// the body is a squashed, smooth 7 x 5 sphere; the eyes and the bow tie sit on its round front
const BODY_C = 0.43
const BODY_S: V3 = [0.9, 0.86, 0.84]

/**
 * One plush musician: 74 triangles, 86 with a cushion. Origin at the bottom centre,
 * facing +z, about 1.0 tall with its ears.
 *
 * UX review (T-0156): rounder and softer, like the flat drawing — a smooth 7 x 5 body (its
 * normals stay smooth), small rounded ears instead of pointed ones, the eyes and bow tie on the
 * round front; the stubby arms went to pay for it (the instrument is held in front anyway).
 */
export function musicianGeometry(tint: string, opts?: { cushion?: string }): THREE.BufferGeometry {
  const kit = new Kit()
  const soft = shade(tint, 0.9)
  kit.add(new THREE.SphereGeometry(0.5, 7, 5).toNonIndexed(), tint, trs([0, BODY_C, 0], [0, 0, 0], BODY_S)) // 56

  // on the round front: the surface sits at z ≈ 0.385 at the eyes' height, ≈ 0.415 at the bow tie's
  const eyes = trs([0, 0.6, 0.392], [-0.42, 0, 0])
  for (const s of [-1, 1]) {
    // a small rounded ear (3), facing forward
    kit.add(oval(5, 0, 0, 0.095, 0.085), soft, trs([s * 0.27, 0.82, 0.08], [-0.3, 0, -s * 0.35]))
    // a big dark eye (4) with a white highlight (1)
    kit.add(oval(6, s * 0.11, 0, 0.068, 0.084), INK, eyes)
    kit.add(face([[s * 0.11 + 0.006, 0.02, 0.006], [s * 0.11 + 0.044, 0.028, 0.006], [s * 0.11 + 0.022, 0.058, 0.006]], [0, 0, 1]), '#ffffff', eyes)
    // half of the bow tie (1)
    kit.add(face([[0, 0, 0], [s * 0.1, 0.055, 0], [s * 0.1, -0.055, 0]], [0, 0, 1]), INK, trs([0, 0.36, 0.425], [0.15, 0, 0]))
  }
  if (opts?.cushion) kit.add(lathe([[0.54, 0], [0.18, 0.09]], 6), opts.cushion) // 12
  return kit.merge()
}

/** A string instrument's body: a flat, waisted shape (24 triangles), its top facing `toward`. */
function fiddle(kit: Kit, a: V3, b: V3, widths: [number, number, number], colour: string, toward: V3): void {
  const l = dist(a, b)
  const profile: [number, number][] = [[0, 0], [widths[0], l * 0.22], [widths[1], l * 0.52], [widths[2], l * 0.76], [0, l]]
  kit.add(lathe(profile, 4, Math.PI / 4), colour, along(a, b, toward).multiply(new THREE.Matrix4().makeScale(1, 1, 0.4)))
}

const HELD: Record<Instrument, (kit: Kit) => void> = {
  // a tall triangular frame beside the musician, in the plane facing the viewer
  harp: (kit) => {
    const z = 0.3
    rod(kit, [0.85, 0, z], [0.85, 1.02, z], 0.03, BRASS)
    rod(kit, [0.88, 1.0, z], [0.4, 0.82, z], 0.03, BRASS)
    kit.add(lathe([[0.035, 0], [0.07, dist([0.42, 0.84, z], [0.82, 0.03, z])]], 3, Math.PI / 6), STRING_WOOD, along([0.42, 0.84, z], [0.82, 0.03, z]))
    for (const x of [0.52, 0.6, 0.68, 0.76]) {
      const top = 0.82 + ((x - 0.4) / 0.48) * 0.18
      const bottom = 0.84 - ((x - 0.42) / 0.4) * 0.81
      blade(kit, [x, bottom, z], [x, top, z], 0.012, CREAM)
    }
  },
  // under the chin, pointing to the musician's left, with a bow across it
  violin: (kit) => {
    const chin: V3 = [-0.06, 0.5, 0.38]
    const scroll: V3 = [0.44, 0.54, 0.86]
    fiddle(kit, chin, lerp(chin, scroll, 0.6), [0.16, 0.11, 0.15], STRING_WOOD, [0, 1, 0])
    rod(kit, lerp(chin, scroll, 0.55), scroll, 0.02, CLARINET_WOOD)
    rod(kit, [-0.1, 0.74, 0.72], [0.34, 0.46, 0.42], 0.012, CREAM)
  },
  // upright between the musician and the viewer, on its endpin
  cello: (kit) => {
    const foot: V3 = [0, 0.1, 0.62]
    const top: V3 = [0, 0.88, 0.48]
    fiddle(kit, foot, lerp(foot, top, 0.6), [0.2, 0.14, 0.17], STRING_WOOD, [0, 0, 1])
    rod(kit, lerp(foot, top, 0.55), top, 0.02, CLARINET_WOOD)
    rod(kit, [0, 0, 0.64], lerp(foot, top, 0.04), 0.008, SILVER)
  },
  // upright beside the musician, taller than the musician
  doubleBass: (kit) => {
    const foot: V3 = [0.42, 0.08, 0.45]
    const top: V3 = [0.33, 1.28, 0.33]
    fiddle(kit, foot, lerp(foot, top, 0.6), [0.27, 0.19, 0.2], BASS_WOOD, [0, 0, 1])
    rod(kit, lerp(foot, top, 0.56), top, 0.024, CLARINET_WOOD)
    rod(kit, [0.42, 0, 0.46], lerp(foot, top, 0.04), 0.01, SILVER)
  },
  // a tilted tray of rainbow bars in front, and two mallets
  glockenspiel: (kit) => {
    const tray = trs([0, 0.34, 0.64], [0.5, 0, 0])
    const d = (x: number) => 0.14 - ((x + 0.3) / 0.6) * 0.05 // the tray narrows to the right
    kit.add(face([[-0.3, 0, d(-0.3)], [0.3, 0, d(0.3)], [0.3, 0, -d(0.3)], [-0.3, 0, -d(-0.3)]], [0, 1, 0]), OBOE_WOOD, tray)
    kit.add(face([[-0.3, 0, d(-0.3)], [0.3, 0, d(0.3)], [0.3, -0.09, d(0.3)], [-0.3, -0.09, d(-0.3)]], [0, 0, 1]), OBOE_WOOD, tray)
    for (const s of [-1, 1]) {
      const e = d(s * 0.3)
      kit.add(face([[s * 0.3, 0, e], [s * 0.3, 0, -e], [s * 0.3, -0.09, -e], [s * 0.3, -0.09, e]], [s, 0, 0]), OBOE_WOOD, tray)
    }
    for (const [i, colour] of [ROSE, BUTTER, MINT, SKY, LILAC].entries()) {
      const x = -0.23 + i * 0.115
      const e = d(x) - 0.02
      kit.add(face([[x - 0.045, 0.014, e], [x + 0.045, 0.014, e], [x + 0.045, 0.014, -e], [x - 0.045, 0.014, -e]], [0, 1, 0]), colour, tray)
    }
    for (const s of [-1, 1]) mallet(kit, [s * 0.24, 0.6, 0.46], [s * 0.11, 0.47, 0.66], CREAM, ROSE, true)
  },
  // one copper kettle drum in front, with a cream head and two mallets
  timpani: (kit) => {
    const drum = trs([0, 0, 0.68])
    kit.add(lathe([[0, 0.02], [0.22, 0.13], [0.28, 0.42]], 6), COPPER, drum)
    kit.add(disc(6, 0.29, 0.42), CREAM, drum)
    for (const s of [-1, 1]) mallet(kit, [s * 0.25, 0.66, 0.44], [s * 0.1, 0.5, 0.64], CLARINET_WOOD, CREAM, false)
  },
  // held forward and a little up, with a flared bell
  trumpet: (kit) => {
    const m = along([0, 0.47, 0.38], [0, 0.53, 0.88], [0, 1, 0])
    kit.add(lathe([[0.022, 0], [0.028, 0.34], [0.13, 0.5]], 5), BRASS, m)
    kit.add(disc(5, 0.11, 0.47), BRASS_DARK, m)
    kit.add(new THREE.BoxGeometry(0.06, 0.14, 0.1).toNonIndexed(), BRASS, m.clone().multiply(trs([0, 0.17, -0.06])))
  },
  // a brass coil at the musician's right side, the bell pointing out and down
  frenchHorn: (kit) => {
    kit.add(new THREE.TorusGeometry(0.17, 0.05, 3, 5).toNonIndexed(), BRASS, trs([-0.2, 0.36, 0.47], [0, 0, 0.3]))
    const a: V3 = [-0.3, 0.26, 0.46]
    const b: V3 = [-0.52, 0.16, 0.4]
    kit.add(lathe([[0.04, 0], [0.16, dist(a, b)]], 3, Math.PI / 6), BRASS, along(a, b))
  },
  // big, in front of the body, the bell up
  tuba: (kit) => {
    const a: V3 = [0.2, 0.03, 0.52]
    const b: V3 = [0.3, 0.88, 0.48]
    const m = along(a, b)
    kit.add(lathe([[0, 0], [0.15, 0.08], [0.1, 0.55], [0.24, dist(a, b)]], 5), BRASS, m)
    kit.add(disc(5, 0.2, dist(a, b) - 0.045), BRASS_DARK, m)
    rod(kit, [0.07, 0.18, 0.57], [0.11, 0.52, 0.56], 0.04, BRASS)
  },
  // silver, held sideways to the musician's right
  flute: (kit) => {
    const a: V3 = [0.12, 0.47, 0.42]
    const b: V3 = [-0.6, 0.49, 0.42]
    const l = dist(a, b)
    const m = along(a, b, [0, 0.7, 0.7])
    kit.add(lathe([[0, 0], [0.024, 0], [0.024, l], [0, l]], 5), SILVER, m)
    for (const y of [0.3, 0.42, 0.54]) {
      kit.add(face([[-0.022, y, 0.026], [0.022, y, 0.026], [0.022, y + 0.07, 0.026], [-0.022, y + 0.07, 0.026]], [0, 0, 1]), SILVER_DARK, m)
    }
  },
  // dark, held downward and forward, the bell at the bottom
  clarinet: (kit) => {
    const m = along([0, 0.5, 0.37], [0, 0.08, 0.7], [0, 0.7, 0.7])
    kit.add(lathe([[0.02, 0], [0.036, 0.4]], 5), CLARINET_WOOD, m)
    kit.add(lathe([[0.043, 0.4], [0.043, 0.44]], 5), SILVER, m)
    kit.add(lathe([[0.043, 0.44], [0.1, 0.56]], 5), CLARINET_WOOD, m)
    kit.add(disc(5, 0.088, 0.545), BLACK, m)
  },
  // slimmer and browner than the clarinet, with a reed and a narrow bell
  oboe: (kit) => {
    const m = along([0, 0.5, 0.37], [0, 0.06, 0.69], [0, 0.7, 0.7])
    kit.add(lathe([[0.008, 0], [0.008, 0.08]], 3), REED, m)
    kit.add(lathe([[0.015, 0.08], [0.028, 0.44]], 5), OBOE_WOOD, m)
    kit.add(lathe([[0.028, 0.44], [0.055, 0.54]], 5), OBOE_WOOD, m)
    kit.add(disc(5, 0.048, 0.53), BLACK, m)
    for (const y of [0.2, 0.32]) {
      kit.add(face([[-0.014, y, 0.03], [0.014, y, 0.03], [0.014, y + 0.05, 0.03], [-0.014, y + 0.05, 0.03]], [0, 0, 1]), SILVER, m)
    }
  },
  // a long wooden tube held diagonally at the musician's left, with a silver crook to the mouth
  bassoon: (kit) => {
    const a: V3 = [0.5, 0.03, 0.46]
    const b: V3 = [0.14, 1.1, 0.38]
    const l = dist(a, b)
    const m = along(a, b)
    kit.add(lathe([[0, 0], [0.06, 0.04], [0.045, l - 0.1]], 5), BASSOON_WOOD, m)
    kit.add(lathe([[0.05, l - 0.1], [0.05, l], [0, l]], 5), CREAM, m)
    rod(kit, lerp(a, b, 0.68), [0.02, 0.5, 0.38], 0.012, SILVER)
  },
}

/**
 * The instrument as the musician holds it, already placed in the musician's frame
 * (origin at the musician's bottom centre, facing +z). At most 36 triangles.
 */
export function heldInstrumentGeometry(i: Instrument): THREE.BufferGeometry {
  const kit = new Kit()
  HELD[i](kit)
  return kit.merge()
}
