/**
 * The dog's things: basket (with cushion, leash and the paw-print tag), bowl, toys, ball, the
 * book she carries, and the transient tub, brush and biscuit. Each is ONE mesh with vertex
 * colours, so each is one draw call. Metres, standing on y = 0, centred on the origin.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { DogQuality } from './dogModel'
import { ball, cushion, cyl, mergePainted, sheet } from '../soft'
import type { Piece } from '../soft'
import { WEAVE_BANDS, WEAVE_TURNS, weaveTextures } from './wicker'

/** Draw calls and triangles of what is visible, counted like `renderer.info`. */
export function dogDrawCost(root: THREE.Object3D, shadows: boolean): { calls: number; triangles: number } {
  let calls = 0
  let triangles = 0
  root.traverseVisible((o) => {
    const any = o as THREE.Object3D & { isSprite?: boolean; isPoints?: boolean; isMesh?: boolean }
    if (any.isSprite) {
      calls++
      triangles += 2
    } else if (any.isPoints) calls++
    else if (any.isMesh) {
      const m = o as THREE.Mesh
      const g = m.geometry
      const t = (g.index ? g.index.count : g.attributes.position.count) / 3
      const k = shadows && m.castShadow ? 2 : 1
      calls += k
      triangles += t * k
    }
  })
  return { calls, triangles }
}

const LILAC = '#c8b1ee'
const MINT = '#a6dfc4'
const BABY_BLUE = '#a8cbf2'
const PINK = '#f4b6cf'
const BUTTER = '#f2dc8e'
const WICKER_DARK = '#a97c41'
const GOLD = '#e2b53c'

type Shade = string | ((x: number, y: number, z: number, i: number) => string | THREE.Color)

/** Gives a geometry one colour (or a colour per vertex) and moves it into place. */
function part(g: THREE.BufferGeometry, shade: Shade, pos?: [number, number, number], rot?: [number, number, number], scale?: [number, number, number]): THREE.BufferGeometry {
  if (scale) g.scale(scale[0], scale[1], scale[2])
  if (rot) {
    g.rotateX(rot[0])
    g.rotateY(rot[1])
    g.rotateZ(rot[2])
  }
  if (pos) g.translate(pos[0], pos[1], pos[2])
  const p = g.attributes.position
  const out = new Float32Array(p.count * 3)
  const c = new THREE.Color()
  if (typeof shade === 'string') c.set(shade)
  for (let i = 0; i < p.count; i++) {
    if (typeof shade !== 'string') c.set(shade(p.getX(i), p.getY(i), p.getZ(i), i))
    out[i * 3] = c.r
    out[i * 3 + 1] = c.g
    out[i * 3 + 2] = c.b
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3))
  return g
}

function join(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(parts, false)
  for (const p of parts) p.dispose()
  if (!g) throw new Error('dogProps: parts could not be merged')
  g.clearGroups()
  return g
}

function solid(parts: THREE.BufferGeometry[], name: string, roughness = 0.8): THREE.Mesh {
  const mesh = new THREE.Mesh(join(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness }))
  mesh.name = name
  return mesh
}

const pts = (a: Array<[number, number]>) => a.map(([r, y]) => new THREE.Vector2(r, y))

export interface BasketRig {
  root: THREE.Group
  setEmptyTag(show: boolean): void
  /** where she lies, local to root */
  bed: THREE.Vector3
  dispose(): void
}

/** Oval woven basket, about 0.50 × 0.38 m, the rim 0.12 m high and lower at the front (+z). */
export function buildBasket(quality: DogQuality): BasketRig {
  const low = quality === 'low'
  const RX = 0.25
  const RZ = 0.19
  /** oval, and the rim dips at the front so she can step in */
  const round = (a: number, k: number, y: number): [number, number, number] => {
    const front = Math.max(0, Math.sin(a))
    return [Math.cos(a) * RX * k, y > 0.03 ? y * (1 - 0.4 * front ** 3 * Math.min(1, y / 0.05)) : y, Math.sin(a) * RZ * k]
  }
  // three smooth bands with the drawn weave on them (wicker.ts): the outside, the round rim and the inside
  const { coils, rim, plain } = WEAVE_BANDS
  const seg = low ? 28 : 60
  const RIM = { k: 0.962, y: 0.108, r: 0.0125 }
  const rimAt = (t: number): [number, number] => [RIM.k + (Math.cos(t) * RIM.r) / 0.22, RIM.y + Math.sin(t) * RIM.r]
  const tall = 0.104
  const steps = low ? 6 : 10
  const bands: Array<{ profile: Array<[number, number]>; v: (i: number, y: number) => number }> = [
    { profile: [[0.885, 0], [0.945, 0.04], [0.975, 0.075], [0.985, tall]], v: (_i, y) => coils[0] + (coils[1] - coils[0]) * Math.min(1, y / tall) },
    { profile: Array.from({ length: steps + 1 }, (_, i) => rimAt(-0.9 + ((Math.PI + 1.8) * i) / steps)), v: (i) => rim[0] + ((rim[1] - rim[0]) * i) / steps },
    { profile: [[0.93, tall], [0.915, 0.07], [0.88, 0.03]], v: (_i, y) => coils[0] + (coils[1] - coils[0]) * Math.min(1, y / tall) },
  ]
  const weave: number[] = []
  const base: Piece[] = [
    ...bands.map(({ profile, v }): Piece => {
      const rows = profile.length - 1
      for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) weave.push((j / seg) * WEAVE_TURNS, v(i, profile[i][1]))
      return {
        geometry: sheet(seg, rows, (a, i) => {
          const [k, y] = profile[Math.round(i * rows)]
          return round(-a * 2 * Math.PI, k, y)
        }),
        color: '#ffffff',
        shade: (_c, _x, y) => 0.9 + y * 1.5,
      }
    }),
    // a flat floor under a puffy cushion with a button
    { geometry: new THREE.CircleGeometry(1, low ? 16 : 24), color: WICKER_DARK, position: [0, 0.006, 0], rotation: [-Math.PI / 2, 0, 0], scale: [RX * 0.9, RZ * 0.9, 1] },
    { geometry: cushion(RX * 1.78, 0.064, RZ * 1.74, low ? 12 : 32, low ? 5 : 12, 2.3), color: '#cdbce9', position: [0, 0.045, 0], shade: (_c, x, y, z) => 0.92 + 2.2 * y + 0.03 * Math.sin(x * 320) * Math.sin(z * 270) },
    { geometry: ball(0.009, 8, 5), color: '#a88fd2', position: [0, 0.076, 0], scale: [1, 0.35, 1] },
  ]
  // the folded lilac leash over the rim at her right, with a small gold clasp
  for (const dz of [-0.022, 0, 0.022]) base.push({ geometry: new THREE.TorusGeometry(0.028, 0.0065, low ? 5 : 8, low ? 6 : 14, Math.PI), color: LILAC, position: [-RX * 0.955, 0.1, -0.02 + dz] })
  base.push({ geometry: cyl(0.007, 0.007, 0.03, 8), color: GOLD, position: [-RX * 0.955 - 0.028, 0.085, 0.002] })
  // the gold paw-print tag on the front of the rim: last in the index, so it can be left out
  const tz = RZ * 1.0 + 0.004
  const ty = 0.05
  const disc = (r: number, x: number, y: number, z: number, color: string): Piece => ({ geometry: ball(r, low ? 7 : 14, low ? 3 : 8), color, position: [x, y, z], scale: [1, 1, 0.24], rotation: [-0.25, 0, 0] })
  const tagParts = [
    disc(0.0215, 0, ty, tz, GOLD),
    disc(0.0078, 0, ty - 0.005, tz + 0.005, '#96691a'),
    disc(0.0042, -0.0095, ty + 0.005, tz + 0.004, '#96691a'),
    disc(0.0042, 0, ty + 0.0105, tz + 0.003, '#96691a'),
    disc(0.0042, 0.0095, ty + 0.005, tz + 0.004, '#96691a'),
  ]
  const baseGeo = mergePainted(base)
  const baseCount = baseGeo.index ? baseGeo.index.count : 0
  const geo = join([baseGeo, mergePainted(tagParts)])
  // the woven bands come first; everything else lies on the picture's plain band
  const uv = new Float32Array(geo.attributes.position.count * 2)
  for (let i = 1; i < uv.length; i += 2) uv[i] = plain
  uv.set(weave)
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  const fullCount = geo.index ? geo.index.count : 0
  const material = new THREE.MeshStandardMaterial({ ...weaveTextures(low), vertexColors: true, roughness: 0.9 })
  const mesh = new THREE.Mesh(geo, material)
  mesh.name = 'dog-basket'
  mesh.castShadow = true
  mesh.receiveShadow = true
  const root = new THREE.Group()
  root.name = 'dog-basket-rig'
  root.add(mesh)
  return {
    root,
    setEmptyTag(show) {
      geo.setDrawRange(0, show ? fullCount : baseCount)
    },
    bed: new THREE.Vector3(0, 0.072, 0),
    dispose() {
      geo.dispose()
      material.dispose()
    },
  }
}

/** A mint bowl with water in it. */
export function buildBowl(quality: DogQuality): THREE.Mesh {
  const seg = quality === 'low' ? 16 : 28
  const bowl = part(
    new THREE.LatheGeometry(pts([[0.001, 0], [0.07, 0], [0.076, 0.008], [0.064, 0.04], [0.06, 0.045], [0.055, 0.04], [0.05, 0.012], [0.001, 0.01]]), seg),
    MINT,
  )
  const water = part(new THREE.CircleGeometry(0.054, seg), '#d6effa', [0, 0.031, 0], [-Math.PI / 2, 0, 0])
  return solid([bowl, water], 'dog-bowl', 0.5)
}

/** Her toys lying together: a pink rope toy, a baby-blue plush bone and a butter-yellow duck. */
/** Toys found on walks (T-0155 Design §3), by the letters of `TOYS` in walks.ts, with their pastel. */
const FOUND_COLOUR: Record<string, string> = {
  a: '#f6e3a1', b: '#c8b1ee', c: '#f4b6cf', d: '#a8cbf2', e: '#f6c6a8', f: '#f6c6a8',
  g: '#a6dfc4', h: '#f6e3a1', i: '#f6c6a8', j: '#c8b1ee', k: '#a8cbf2', l: '#a6dfc4',
}
/** where the found toys lie, in front of the starters (local to the toys) */
const FOUND_SPOTS: Array<[number, number]> = [[-0.2, 0.2], [0.02, 0.26], [0.22, 0.18], [-0.08, 0.34], [0.14, 0.36]]

/** One found toy: a simple low shape in its pastel (a few dozen triangles). */
function foundToy(letter: string, at: [number, number], low: boolean): THREE.BufferGeometry[] {
  const c = FOUND_COLOUR[letter] ?? LILAC
  const s = low ? 7 : 10
  const h = low ? 5 : 7
  const [x, z] = at
  switch (letter) {
    case 'd': // frisbee
      return [part(new THREE.CylinderGeometry(0.045, 0.05, 0.01, s + 3, 1), c, [x, 0.005, z])]
    case 'e': // bone toy
    case 'g': // knotted sock
    case 'l': // little dragon
      return [part(new THREE.CapsuleGeometry(0.016, 0.06, 2, s), c, [x, 0.017, z], [0, 0.5, Math.PI / 2])]
    case 'f': // plush carrot
      return [part(new THREE.ConeGeometry(0.02, 0.08, s, 1), c, [x, 0.02, z], [0, 0, Math.PI / 2]), part(new THREE.ConeGeometry(0.012, 0.025, 4, 1), '#a6dfc4', [x - 0.05, 0.02, z], [0, 0, -Math.PI / 2])]
    case 'h': // plush star
      return [part(new THREE.ConeGeometry(0.032, 0.02, 5, 1), c, [x, 0.01, z])]
    case 'k': // plush fish
      return [part(new THREE.SphereGeometry(0.025, s, h), c, [x, 0.02, z], undefined, [1.5, 0.8, 0.7]), part(new THREE.ConeGeometry(0.018, 0.025, 4, 1), c, [x + 0.045, 0.02, z], [0, 0, Math.PI / 2])]
    default: // duck, rope, bunny, hedgehog, soft ball: a soft round toy
      return [part(new THREE.SphereGeometry(0.026, s, h), c, [x, 0.024, z], undefined, [1, 0.9, 1])]
  }
}

/**
 * The toys by her basket. `found`: toys found on walks (newest last; at most five shown, three on
 * an upright phone, chosen by the caller); `envelope`: a small lilac envelope by the basket while a
 * postcard waits unseen (T-0155 Design §2). All in this one mesh, so they cost no draw call.
 */
/** The postcard envelope's size (width, height) in metres: bigger than before, so it reads at 1280×800 and at 390. */
export const ENVELOPE_SIZE: [number, number] = [0.16, 0.11]
/** How far it is stood up from lying flat (radians): nearly upright, leaning back a little against the case. */
export const ENVELOPE_LEAN = 1.45
/** its turn: square to the room, so no corner reaches forward */
export const ENVELOPE_YAW = 0
/**
 * Its centre in the toys' own space on an upright phone (the toys lie 0.42 right of and 0.06 in
 * front of the basket's centre there): stood up against the basket's right-hand side, between the
 * basket and the bowl, just behind the bowl. Lying in front of the front rim it was cut off by the
 * bottom of the screen at 1280×800 (T-0155 second review); standing here its top is level with the
 * basket's back rim. On a computer the basket stands where the armchair stood and the envelope
 * has its own spot (DogInRoom's DESK_PROPS).
 */
export const ENVELOPE_AT: [number, number, number] = [-0.1, (ENVELOPE_SIZE[1] / 2) * Math.sin(ENVELOPE_LEAN) + 0.004, -0.28]

/** Whether a point in the toys' own space is on the envelope (for a tap: it opens her panel at the postcard). */
export function onEnvelope(p: { x: number; z: number }, at: readonly [number, number] = [ENVELOPE_AT[0], ENVELOPE_AT[2]]): boolean {
  return Math.abs(p.x - at[0]) < ENVELOPE_SIZE[0] / 2 + 0.01 && Math.abs(p.z - at[1]) < ENVELOPE_SIZE[1] / 2 + 0.01
}

export function buildToys(quality: DogQuality, count = 3, extra: { found?: string[]; envelope?: boolean; envelopeAt?: readonly [number, number] } = {}): THREE.Mesh {
  const n = Math.min(3, Math.max(1, Math.round(count)))
  const s = quality === 'low' ? 8 : 14
  const h = quality === 'low' ? 6 : 10
  const parts: THREE.BufferGeometry[] = []
  // rope toy: a twisted rope with a knot at each end
  const rope = (g: THREE.BufferGeometry, shade: Shade, pos: [number, number, number], rot?: [number, number, number], sc?: [number, number, number]) => {
    const p = part(g, shade, pos, rot, sc)
    p.rotateY(0.5)
    p.translate(-0.13, 0, 0.03)
    return p
  }
  const stripe: Shade = (x) => (Math.floor((x + 1) * 55) % 2 === 0 ? PINK : '#fbe3ee')
  parts.push(rope(new THREE.CylinderGeometry(0.012, 0.012, 0.13, s, quality === 'low' ? 6 : 12), stripe, [0, 0.014, 0], [0, 0, Math.PI / 2]))
  for (const sx of [-1, 1]) {
    parts.push(rope(new THREE.SphereGeometry(0.02, s, h), PINK, [sx * 0.06, 0.02, 0]))
    parts.push(rope(new THREE.ConeGeometry(0.014, 0.03, s, 1, true), '#fbe3ee', [sx * 0.09, 0.016, 0], [0, 0, sx * (Math.PI / 2)]))
  }
  if (n >= 2) {
    // plush bone
    const bone = (g: THREE.BufferGeometry, pos: [number, number, number], rot?: [number, number, number], sc?: [number, number, number]) => {
      const p = part(g, BABY_BLUE, pos, rot, sc)
      p.rotateY(-0.7)
      // clear of the bookcase's plinth behind it (T-0285)
      p.translate(0.12, 0, -0.006)
      return p
    }
    parts.push(bone(new THREE.CapsuleGeometry(0.015, 0.08, 3, s), [0, 0.017, 0], [0, 0, Math.PI / 2], [1, 1, 1.15]))
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(bone(new THREE.SphereGeometry(0.019, s, h), [sx * 0.05, 0.018, sz * 0.014], undefined, [1, 0.9, 1]))
  }
  if (n >= 3) {
    // squeaky duck
    const duck = (g: THREE.BufferGeometry, shade: string, pos: [number, number, number], rot?: [number, number, number], sc?: [number, number, number]) => {
      const p = part(g, shade, pos, rot, sc)
      p.rotateY(0.6)
      p.translate(0.01, 0, 0.14)
      return p
    }
    parts.push(duck(new THREE.SphereGeometry(0.034, s + 2, h), BUTTER, [0, 0.027, 0], undefined, [0.95, 0.8, 1.25]))
    parts.push(duck(new THREE.SphereGeometry(0.023, s, h), BUTTER, [0, 0.062, 0.026]))
    parts.push(duck(new THREE.ConeGeometry(0.02, 0.035, s, 1), BUTTER, [0, 0.04, -0.045], [-1.0, 0, 0], [0.8, 1, 0.5]))
    parts.push(duck(new THREE.SphereGeometry(0.011, s, 4), '#f4a66a', [0, 0.058, 0.05], undefined, [1.1, 0.45, 1.2]))
    for (const sx of [-1, 1]) parts.push(duck(new THREE.SphereGeometry(0.0035, 5, 3), '#3a2a22', [sx * 0.012, 0.07, 0.043]))
  }
  const low = quality === 'low'
  ;(extra.found ?? []).slice(-FOUND_SPOTS.length).forEach((l, i) => parts.push(...foundToy(l, FOUND_SPOTS[i], low)))
  if (extra.envelope) {
    // stood up against the basket's right-hand side, between the basket and the bowl, facing the
    // room, so it is seen whole at 1280×800 and at 390 (T-0155 second review)
    const ey = ENVELOPE_AT[1]
    const [ex, ez] = extra.envelopeAt ?? [ENVELOPE_AT[0], ENVELOPE_AT[2]]
    parts.push(part(new THREE.BoxGeometry(ENVELOPE_SIZE[0], 0.008, ENVELOPE_SIZE[1]), '#efe6fc', [ex, ey, ez], [ENVELOPE_LEAN, ENVELOPE_YAW, 0]))
    // the lilac flap: a diamond on its front face
    const flap = new THREE.BoxGeometry(ENVELOPE_SIZE[0] * 0.7, 0.003, ENVELOPE_SIZE[1] * 0.7 * 0.7)
    flap.rotateY(Math.PI / 4)
    flap.translate(0, 0.0055, 0)
    parts.push(part(flap, LILAC, [ex, ey, ez], [ENVELOPE_LEAN, ENVELOPE_YAW, 0]))
  }
  return solid(parts, 'dog-toys', 0.9)
}

/** A mint tennis ball with a pale seam, radius 0.035, centred on its own origin so it can roll. */
export function buildBall(quality: DogQuality): THREE.Mesh {
  const g = new THREE.SphereGeometry(0.035, quality === 'low' ? 14 : 24, quality === 'low' ? 10 : 16)
  const seam = new THREE.Color('#f4fbf7')
  const mint = new THREE.Color(MINT)
  const c = new THREE.Color()
  part(g, (x, y, z) => {
    const lat = Math.asin(Math.max(-1, Math.min(1, y / 0.035)))
    const lon = Math.atan2(z, x)
    const d = Math.abs(lat - 0.62 * Math.sin(2 * lon))
    return c.copy(mint).lerp(seam, 1 - Math.min(1, Math.max(0, (d - 0.08) / 0.14)))
  })
  return solid([g], 'dog-ball', 0.95)
}

/**
 * The book she carries: 0.16 wide (x), 0.03 thick (y), 0.11 deep (z), lying flat across her
 * mouth. Its origin is where her teeth hold it, so parent it under `rig.mouth` as it is.
 */
export function buildCarriedBook(colour: string): THREE.Mesh {
  const cover = part(new THREE.BoxGeometry(0.16, 0.03, 0.11), colour, [0, 0.004, 0.03])
  const pages = part(new THREE.BoxGeometry(0.162, 0.022, 0.1), '#f6efe0', [0, 0.004, 0.037])
  const mesh = solid([cover, pages], 'dog-book', 0.75)
  return mesh
}

/** How high the tub's floor is, inside. */
export const TUB_FLOOR = 0.02
/** A baby-blue oval tub with water and suds, big enough for her to stand in (0.66 × 0.42 m). */
export function buildTub(quality: DogQuality): THREE.Mesh {
  const seg = quality === 'low' ? 20 : 32
  const RX = 0.21
  const RZ = 0.33
  const wall = part(
    new THREE.LatheGeometry(pts([[0.001, 0.004], [0.84, 0], [0.9, 0.012], [0.98, 0.14], [1.0, 0.155], [0.975, 0.165], [0.94, 0.155], [0.86, 0.025], [0.001, TUB_FLOOR]]), seg),
    BABY_BLUE,
    undefined,
    undefined,
    [RX, 1, RZ],
  )
  wall.computeVertexNormals()
  const water = part(new THREE.CircleGeometry(0.92, seg), '#dcf1fb', [0, 0.085, 0], [-Math.PI / 2, 0, 0], [RX, RZ, 1])
  const parts = [wall, water]
  const suds: Array<[number, number, number]> = [[0.12, 0.26, 0.03], [-0.1, 0.24, 0.035], [0.14, -0.2, 0.03], [-0.13, -0.24, 0.028], [-0.15, 0.02, 0.026], [0.02, -0.28, 0.03]]
  for (const [x, z, r] of suds) parts.push(part(new THREE.SphereGeometry(r, 7, 5), '#ffffff', [x, 0.09, z], undefined, [1, 0.7, 1]))
  return solid(parts, 'dog-tub', 0.45)
}

/** A pastel-pink grooming brush, bristles down, the handle along +z. */
export function buildBrush(): THREE.Mesh {
  return solid(
    [
      part(new THREE.SphereGeometry(1, 12, 8), PINK, [0, 0.022, 0], undefined, [0.03, 0.01, 0.045]),
      part(new THREE.CapsuleGeometry(0.009, 0.06, 3, 8), PINK, [0, 0.022, 0.07], [Math.PI / 2, 0, 0]),
      part(new THREE.CylinderGeometry(0.024, 0.022, 0.014, 12, 1), '#fbf3e6', [0, 0.008, 0], undefined, [1, 1, 1.5]),
    ],
    'dog-brush',
    0.6,
  )
}

/** A bone-shaped biscuit, about 5 cm long, lying flat. */
export function buildBiscuit(): THREE.Mesh {
  const BISCUIT = '#d9a86c'
  const parts = [part(new THREE.BoxGeometry(0.036, 0.009, 0.014), BISCUIT, [0, 0.0045, 0])]
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(part(new THREE.CylinderGeometry(0.0085, 0.0085, 0.009, 10), BISCUIT, [sx * 0.019, 0.0045, sz * 0.0065]))
  return solid(parts, 'dog-biscuit', 0.95)
}
