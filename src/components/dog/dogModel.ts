/**
 * The dog: a small adult golden retriever, as ONE skinned mesh with vertex colours (plus one
 * tiny metal charm on her collar: the round tag, or the gold heart at "best friend"; and, when
 * worn, a bandana in the charm's place and a coat shell skinned to the same bones).
 *
 * Frame: metres, feet on y = 0, facing +z, origin under the body. Her left is +x.
 * The body is lofted from side-profile rings (top line, bottom line, half width), so the
 * silhouette is a real retriever's: deep chest, tuck-up, level topline, a muzzle about as
 * long as the skull. Every pose is made by turning bones; `apply` never adds or removes an
 * object, and puts her lowest point on the ground itself.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { COAT_TRIM, DARTS_BANDANA, OUTFITS } from '#/lib/dog/outfits'
import type { Worn } from '#/lib/dog/outfits'

export type DogQuality = 'low' | 'high'
export type DogPose =
  | 'stand'
  | 'trot'
  | 'sit'
  | 'lie'
  | 'sleep'
  | 'belly'
  | 'bow'
  | 'sitPretty'
  | 'playDead'
  | 'hind'
  | 'paw'
  | 'peekaboo'
  | 'spin'
  | 'shake'
export type DogMouth = 'closed' | 'open' | 'carry'
export type PawVariant = 'paw' | 'highFive' | 'wave'
export interface DogColours {
  coat: string
  feather: string
  nose: string
}
export const DOG_DEFAULT_COLOURS: DogColours = { coat: '#f6eee2', feather: '#fbf7f0', nose: '#8a5a4e' }
export interface DogLook {
  colours?: Partial<DogColours>
  muddy?: boolean
  shiny?: boolean
  bestFriend?: boolean
  /** a pastel scarf in the collar's place for the day (T-0155): its colour */
  scarf?: string
  /** holiday mode (30 November 2026): sunglasses while a holiday is on */
  sunglasses?: boolean
  /** her outfit (3 December 2026, outfits.ts `wornOutfit`): a coat and/or a bandana */
  outfit?: Worn
}
export interface DogFrame {
  pose: DogPose
  /** optional second pose and 0..1 mix, for smooth transitions a→b */
  to?: DogPose
  mix?: number
  /** seconds, drives the loops (trot, spin, hind/dance, wave, shake) */
  t?: number
  paw?: PawVariant
  /** -1..1 */
  headTilt?: number
  earsUp?: number
  eyesClosed?: number
  mouth?: DogMouth
  /** radians; positive yaw turns her head to her left (+x), positive pitch looks down */
  lookYaw?: number
  lookPitch?: number
  /** -1..1: leans to her left (+x) when positive */
  lean?: number
  /** tail wag amplitude 0..1 */
  wag?: number
  /** seconds on the tail's own clock */
  wagT?: number
}
export interface DogRig {
  root: THREE.Group
  setLook(look: DogLook): void
  apply(frame: DogFrame): void
  /** an Object3D in the mouth, moving with the jaw/head: the integrator parents a book/toy here */
  mouth: THREE.Object3D
  /** where hearts/bubbles should float from (above her back); a child of `root` */
  top: THREE.Object3D
  dispose(): void
}

type V3 = THREE.Vector3
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

// ---- skeleton ------------------------------------------------------------------------------

const BONES = [
  'root', 'hips', 'spine', 'chest', 'neck', 'head', 'jaw', 'earL', 'earR', 'eyeL', 'eyeR',
  'tail1', 'tail2', 'tail3', 'tail4',
  'armL', 'foreL', 'pawL', 'armR', 'foreR', 'pawR',
  'thighL', 'shinL', 'metaL', 'footL', 'thighR', 'shinR', 'metaR', 'footR',
] as const
type BoneName = (typeof BONES)[number]
const NB = BONES.length
const BI = Object.fromEntries(BONES.map((n, i) => [n, i])) as Record<BoneName, number>

/** [parent, rest position in the standing dog]. Every bone's rest rotation is the identity. */
const REST: Record<BoneName, [BoneName | null, number, number, number]> = {
  root: [null, 0, 0, 0],
  hips: ['root', 0, 0.27, -0.17],
  spine: ['hips', 0, 0.275, -0.09],
  chest: ['spine', 0, 0.27, -0.01],
  neck: ['chest', 0, 0.3, 0.115],
  head: ['neck', 0, 0.405, 0.165],
  jaw: ['head', 0, 0.378, 0.214],
  earL: ['head', 0.054, 0.452, 0.198],
  earR: ['head', -0.054, 0.452, 0.198],
  eyeL: ['head', 0.028, 0.42, 0.236], // replaced by the measured eye centre
  eyeR: ['head', -0.028, 0.42, 0.236],
  tail1: ['hips', 0, 0.272, -0.235],
  tail2: ['tail1', 0, 0.262, -0.285],
  tail3: ['tail2', 0, 0.248, -0.335],
  tail4: ['tail3', 0, 0.24, -0.385],
  armL: ['chest', 0.055, 0.23, 0.075],
  foreL: ['armL', 0.055, 0.155, 0.058],
  pawL: ['foreL', 0.055, 0.048, 0.06],
  armR: ['chest', -0.055, 0.23, 0.075],
  foreR: ['armR', -0.055, 0.155, 0.058],
  pawR: ['foreR', -0.055, 0.048, 0.06],
  thighL: ['hips', 0.058, 0.25, -0.165],
  shinL: ['thighL', 0.058, 0.16, -0.125],
  metaL: ['shinL', 0.058, 0.088, -0.2],
  footL: ['metaL', 0.058, 0.03, -0.195],
  thighR: ['hips', -0.058, 0.25, -0.165],
  shinR: ['thighR', -0.058, 0.16, -0.125],
  metaR: ['shinR', -0.058, 0.088, -0.2],
  footR: ['metaR', -0.058, 0.03, -0.195],
}

// ---- geometry builder ----------------------------------------------------------------------

const ROLE = { coat: 0, gold: 1, feather: 2, nose: 3, eye: 4, collar: 5, pink: 6, white: 7, mouth: 8, ear: 9, rim: 10, noseEdge: 11 } as const
type Role = number
type W = Array<[number, number]>

function wt(...a: Array<BoneName | number>): W {
  const out: W = []
  for (let i = 0; i < a.length; i += 2) out.push([BI[a[i] as BoneName], a[i + 1] as number])
  return out
}

interface Ring {
  c: V3
  /** half axis towards the "top" of the ring */
  a: V3
  /** half axis to the side */
  b: V3
  w: W
  top: Role
  bot: Role
  mud: number
  mudBot: number
}

/** A ring from the side profile: top point (z, y), bottom point (z, y), half width. */
function pr(x0: number, tz: number, ty: number, bz: number, by: number, hw: number, w: W, top: Role, bot: Role, mud = 0, mudBot = 0): Ring {
  return {
    c: v3(x0, (ty + by) / 2, (tz + bz) / 2),
    a: v3(0, (ty - by) / 2, (tz - bz) / 2),
    b: v3(hw, 0, 0),
    w, top, bot, mud, mudBot,
  }
}

function smooth(x: number, lo: number, hi: number): number {
  const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}

function cr(p0: V3, p1: V3, p2: V3, p3: V3, u: number): V3 {
  const u2 = u * u
  const u3 = u2 * u
  const f = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3)
  return v3(f(p0.x, p1.x, p2.x, p3.x), f(p0.y, p1.y, p2.y, p3.y), f(p0.z, p1.z, p2.z, p3.z))
}

function mixW(a: W, b: W, u: number): W {
  const m = new Map<number, number>()
  for (const [i, w] of a) m.set(i, (m.get(i) ?? 0) + w * (1 - u))
  for (const [i, w] of b) m.set(i, (m.get(i) ?? 0) + w * u)
  return [...m.entries()].filter(([, w]) => w > 1e-4)
}

/** The ring a fraction `u` of the way from ring `i` to ring `i + 1`, on a smooth curve. */
function sampleRing(rings: Ring[], i: number, u: number): Ring {
  const n = rings.length
  const r0 = rings[Math.max(0, i - 1)]
  const r1 = rings[i]
  const r2 = rings[Math.min(n - 1, i + 1)]
  const r3 = rings[Math.min(n - 1, i + 2)]
  const near = u < 0.5 ? r1 : r2
  return {
    c: cr(r0.c, r1.c, r2.c, r3.c, u),
    a: cr(r0.a, r1.a, r2.a, r3.a, u),
    b: cr(r0.b, r1.b, r2.b, r3.b, u),
    w: mixW(r1.w, r2.w, u),
    top: near.top,
    bot: near.bot,
    mud: r1.mud + (r2.mud - r1.mud) * u,
    mudBot: r1.mudBot + (r2.mudBot - r1.mudBot) * u,
  }
}

function refine(rings: Ring[], sub: number): Ring[] {
  if (sub <= 1) return rings
  const out: Ring[] = []
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sub; k++) out.push(sampleRing(rings, i, k / sub))
  out.push(rings[rings.length - 1])
  return out
}

class Builder {
  pos: number[] = []
  idx: number[] = []
  ra: number[] = []
  rb: number[] = []
  rt: number[] = []
  mud: number[] = []
  si: number[] = []
  sw: number[] = []

  vert(p: V3, w: W, a: Role, b: Role, t: number, mud: number): number {
    const n = this.pos.length / 3
    this.pos.push(p.x, p.y, p.z)
    this.ra.push(a)
    this.rb.push(b)
    this.rt.push(t)
    this.mud.push(Math.min(1, mud))
    const s = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4)
    let sum = 0
    for (const [, x] of s) sum += x
    for (let k = 0; k < 4; k++) {
      this.si.push(s[k] ? s[k][0] : 0)
      this.sw.push(s[k] ? s[k][1] / sum : 0)
    }
    return n
  }

  loft(src: Ring[], radial: number, sub: number, capStart?: V3 | null, capEnd?: V3 | null, capStartRole?: Role, capEndRole?: Role) {
    const rings = refine(src, sub)
    const t0 = rings.length > 1 ? rings[1].c.clone().sub(rings[0].c) : (capEnd ?? rings[0].c).clone().sub(capStart ?? rings[0].c)
    const right = rings[0].a.clone().cross(rings[0].b).dot(t0) > 0
    const start: number[] = []
    for (const r of rings) {
      start.push(this.pos.length / 3)
      for (let j = 0; j < radial; j++) {
        const ang = (j / radial) * Math.PI * 2
        const co = Math.cos(ang)
        const p = r.c.clone().addScaledVector(r.a, co).addScaledVector(r.b, Math.sin(ang))
        this.vert(p, r.w, r.bot, r.top, smooth(co, -0.6, 0.6), r.mud + r.mudBot * (1 - smooth(co, -0.55, 0.25)))
      }
    }
    const tri = (a: number, b: number, c: number) => (right ? this.idx.push(a, b, c) : this.idx.push(a, c, b))
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < radial; j++) {
        const j1 = (j + 1) % radial
        const a = start[i] + j
        const b = start[i] + j1
        const c = start[i + 1] + j
        const d = start[i + 1] + j1
        tri(a, b, c)
        tri(b, d, c)
      }
    }
    if (capStart) {
      const r = rings[0]
      const role = capStartRole ?? r.top
      const cv = this.vert(capStart, r.w, capStartRole ?? r.bot, role, 0.5, r.mud + r.mudBot * 0.5)
      for (let j = 0; j < radial; j++) tri(cv, start[0] + ((j + 1) % radial), start[0] + j)
    }
    if (capEnd) {
      const r = rings[rings.length - 1]
      const s = start[rings.length - 1]
      const role = capEndRole ?? r.top
      const cv = this.vert(capEnd, r.w, capEndRole ?? r.bot, role, 0.5, r.mud + r.mudBot * 0.5)
      for (let j = 0; j < radial; j++) tri(cv, s + j, s + ((j + 1) % radial))
    }
  }

  /** An ellipsoid; `axis` runs back to front, `roles(k)` colours ring k (0 = back cap). */
  ellipsoid(centre: V3, axis: V3, up: V3, rx: number, ry: number, rz: number, n: number, radial: number, w: W, roles: (k: number) => Role) {
    const side = up.clone().cross(axis).normalize()
    const rings: Ring[] = []
    for (let k = 1; k < n; k++) {
      const th = (Math.PI * k) / n
      const role = roles(k)
      rings.push({
        c: centre.clone().addScaledVector(axis, -rz * Math.cos(th)),
        a: up.clone().multiplyScalar(ry * Math.sin(th)),
        b: side.clone().multiplyScalar(rx * Math.sin(th)),
        w, top: role, bot: role, mud: 0, mudBot: 0,
      })
    }
    this.loft(rings, radial, 1, centre.clone().addScaledVector(axis, -rz), centre.clone().addScaledVector(axis, rz), roles(0), roles(n))
  }
}

// ---- the dog's shape -----------------------------------------------------------------------

const { coat: C, gold: G, feather: F, nose: N } = ROLE

function torsoRings(): Ring[] {
  // a level topline from the croup to the withers, a deep chest with the breastbone forward, a
  // soft tuck-up hidden a little by her belly fringe, and a thick, well-coated neck
  return [
    pr(0, -0.243, 0.283, -0.247, 0.218, 0.03, wt('hips', 1), G, C),
    pr(0, -0.222, 0.297, -0.228, 0.186, 0.058, wt('hips', 1), G, C),
    pr(0, -0.17, 0.304, -0.165, 0.172, 0.074, wt('hips', 1), G, C, 0, 0.4),
    pr(0, -0.1, 0.306, -0.1, 0.172, 0.069, wt('hips', 0.4, 'spine', 0.6), G, F, 0, 0.9),
    pr(0, -0.03, 0.308, -0.035, 0.148, 0.08, wt('spine', 0.5, 'chest', 0.5), G, F, 0, 0.9),
    pr(0, 0.03, 0.312, 0.03, 0.127, 0.087, wt('chest', 1), G, C, 0, 0.9),
    pr(0, 0.075, 0.318, 0.1, 0.128, 0.083, wt('chest', 1), G, F, 0, 0.8),
    pr(0, 0.103, 0.337, 0.155, 0.16, 0.073, wt('chest', 0.8, 'neck', 0.2), G, F, 0, 0.3),
    pr(0, 0.122, 0.37, 0.188, 0.24, 0.066, wt('chest', 0.4, 'neck', 0.6), G, F),
    pr(0, 0.135, 0.405, 0.2, 0.314, 0.063, wt('neck', 1), C, F),
    pr(0, 0.146, 0.435, 0.197, 0.365, 0.055, wt('neck', 0.55, 'head', 0.45), C, F),
    pr(0, 0.16, 0.448, 0.2, 0.39, 0.043, wt('head', 1), C, C),
  ]
}

/**
 * Her head, side on (3 December 2026, a retriever's head): a broad, gently rounded skull, a soft
 * stop at the eyes, and a medium muzzle that tapers a little to the nose, about as long as the
 * skull. The top is a touch more golden, the muzzle's underside lighter.
 */
function headRings(): Ring[] {
  const h = wt('head', 1)
  return [
    pr(0, 0.146, 0.452, 0.152, 0.392, 0.034, h, G, C),
    pr(0, 0.168, 0.465, 0.17, 0.372, 0.056, h, G, C),
    pr(0, 0.196, 0.468, 0.198, 0.366, 0.063, h, G, C),
    pr(0, 0.224, 0.461, 0.224, 0.367, 0.057, h, C, C),
    pr(0, 0.244, 0.449, 0.244, 0.373, 0.046, h, C, F),
    pr(0, 0.261, 0.438, 0.261, 0.379, 0.037, h, C, F),
    // the upper lips hang a little over the lower jaw, as a retriever's soft flews do
    pr(0, 0.288, 0.433, 0.288, 0.378, 0.031, h, C, F),
    pr(0, 0.31, 0.429, 0.31, 0.381, 0.027, h, C, F),
  ]
}

function jawRings(): Ring[] {
  const j = wt('jaw', 1)
  const M = ROLE.mouth
  return [
    pr(0, 0.222, 0.388, 0.222, 0.36, 0.03, j, M, F),
    pr(0, 0.256, 0.39, 0.258, 0.366, 0.024, j, M, F),
    pr(0, 0.281, 0.392, 0.281, 0.373, 0.019, j, M, F),
    pr(0, 0.295, 0.394, 0.295, 0.379, 0.013, j, M, F),
  ]
}

/** A plumed tail: round over the bone, with the feathering hanging below it in a soft fan. */
function tailRings(): Ring[] {
  return [
    pr(0, -0.225, 0.292, -0.225, 0.25, 0.022, wt('hips', 1), G, C),
    pr(0, -0.258, 0.289, -0.258, 0.238, 0.022, wt('tail1', 1), G, F),
    pr(0, -0.29, 0.285, -0.29, 0.222, 0.023, wt('tail1', 0.5, 'tail2', 0.5), G, F),
    pr(0, -0.335, 0.277, -0.335, 0.204, 0.021, wt('tail2', 0.5, 'tail3', 0.5), G, F),
    pr(0, -0.382, 0.268, -0.382, 0.206, 0.016, wt('tail3', 0.5, 'tail4', 0.5), C, F),
    pr(0, -0.418, 0.259, -0.418, 0.226, 0.009, wt('tail4', 1), F, F),
  ]
}

/**
 * Leg rings run from the body to the paw; "top" of a ring is its front, "bottom" its back. The
 * first ring sits inside the body, so the shoulder and thigh grow out of it without a ledge; the
 * backs of the forearm and the thigh reach further back: her feathering and her "trousers".
 */
function frontLegRings(s: 1 | -1): Ring[] {
  const x = 0.055 * s
  const L = s > 0 ? 'L' : 'R'
  const arm = `arm${L}` as BoneName
  const fore = `fore${L}` as BoneName
  const paw = `paw${L}` as BoneName
  return [
    pr(x * 0.78, 0.112, 0.255, 0.04, 0.262, 0.024, wt('chest', 1), C, C),
    pr(x * 0.93, 0.112, 0.2, 0.03, 0.208, 0.028, wt(arm, 1), C, C),
    pr(x, 0.086, 0.155, 0.01, 0.17, 0.026, wt(arm, 0.5, fore, 0.5), C, F, 0.15),
    pr(x, 0.08, 0.1, 0.012, 0.118, 0.02, wt(fore, 1), C, F, 0.8),
    pr(x, 0.078, 0.05, 0.034, 0.064, 0.018, wt(fore, 0.5, paw, 0.5), C, F, 1),
    pr(x, 0.092, 0.022, 0.044, 0.025, 0.022, wt(paw, 1), C, C, 1),
    pr(x, 0.096, 0.005, 0.046, 0.005, 0.023, wt(paw, 1), C, C, 1),
  ]
}

function hindLegRings(s: 1 | -1): Ring[] {
  const x = 0.058 * s
  const L = s > 0 ? 'L' : 'R'
  const thigh = `thigh${L}` as BoneName
  const shin = `shin${L}` as BoneName
  const meta = `meta${L}` as BoneName
  const foot = `foot${L}` as BoneName
  return [
    pr(x * 0.8, -0.105, 0.272, -0.215, 0.272, 0.03, wt('hips', 0.5, thigh, 0.5), C, C),
    pr(x * 0.93, -0.092, 0.21, -0.232, 0.212, 0.03, wt(thigh, 1), C, F),
    pr(x, -0.09, 0.158, -0.214, 0.162, 0.027, wt(thigh, 0.5, shin, 0.5), C, F, 0.1),
    pr(x, -0.135, 0.115, -0.216, 0.13, 0.021, wt(shin, 1), C, F, 0.6),
    pr(x, -0.18, 0.08, -0.226, 0.09, 0.018, wt(shin, 0.5, meta, 0.5), C, F, 1),
    pr(x, -0.183, 0.045, -0.218, 0.05, 0.016, wt(meta, 1), C, C, 1),
    pr(x, -0.155, 0.022, -0.212, 0.025, 0.021, wt(meta, 0.3, foot, 0.7), C, C, 1),
    pr(x, -0.15, 0.005, -0.21, 0.005, 0.022, wt(foot, 1), C, C, 1),
  ]
}

/** Soft drop ears, set at eye level on the side of the skull, hanging close to the cheek to the jaw line. */
function earRings(s: 1 | -1): Ring[] {
  const w = wt(s > 0 ? 'earL' : 'earR', 1)
  const mk = (x: number, y: number, z: number, hw: number, ax: number, ay: number): Ring => ({
    c: v3(x * s, y, z), a: v3(ax * s, ay, 0), b: v3(0, 0, hw), w, top: ROLE.ear, bot: ROLE.ear, mud: 0, mudBot: 0,
  })
  return [
    mk(0.045, 0.455, 0.194, 0.015, 0.006, 0.006),
    mk(0.058, 0.448, 0.197, 0.025, 0.0075, 0.003),
    mk(0.066, 0.428, 0.202, 0.031, 0.007, 0.001),
    mk(0.069, 0.403, 0.207, 0.031, 0.0065, 0),
    mk(0.068, 0.381, 0.21, 0.025, 0.006, 0),
    mk(0.065, 0.366, 0.211, 0.014, 0.005, 0),
  ]
}

interface Detail { sub: number; torso: number; head: number; leg: number; tail: number; ear: number; small: number; nSmall: number; stride: number }
const DETAIL: Record<DogQuality, Detail> = {
  low: { sub: 2, torso: 14, head: 12, leg: 8, tail: 6, ear: 6, small: 6, nSmall: 4, stride: 3 },
  high: { sub: 3, torso: 22, head: 20, leg: 14, tail: 10, ear: 10, small: 10, nSmall: 6, stride: 7 },
}

/** Sturdier legs: wider, and a little deeper front to back. */
function thicken(rings: Ring[]): Ring[] {
  rings.forEach((r, i) => {
    if (i === 0) return
    r.b.multiplyScalar(1.18)
    r.a.multiplyScalar(1.1)
  })
  return rings
}

interface Built { b: Builder; eye: [V3, V3]; charm: V3 }

function buildShape(d: Detail): Built {
  const b = new Builder()
  const torso = torsoRings()
  b.loft(torso, d.torso, d.sub, v3(0, 0.25, -0.252), null)
  const head = headRings()
  b.loft(head, d.head, d.sub, v3(0, 0.422, 0.139), v3(0, 0.409, 0.318))
  b.loft(jawRings(), Math.max(6, d.head - 4), d.sub, v3(0, 0.373, 0.215), v3(0, 0.385, 0.3), undefined, F)
  b.loft(tailRings(), d.tail, d.sub, null, v3(0, 0.243, -0.44), undefined, F)
  for (const s of [1, -1] as const) {
    b.loft(thicken(frontLegRings(s)), d.leg, d.sub, null, v3(0.055 * s, 0, 0.07), undefined, N)
    b.loft(thicken(hindLegRings(s)), d.leg, d.sub, null, v3(0.058 * s, 0, -0.18), undefined, N)
    b.loft(earRings(s), d.ear, d.sub, null, v3(0.063 * s, 0.359, 0.211))
  }
  // her nose: a broad dark leather tip, wider than tall, with darker nostril edges below
  b.ellipsoid(v3(0, 0.416, 0.316), v3(0, -0.25, 0.97).normalize(), v3(0, 0.97, 0.25).normalize(), 0.0155, 0.0115, 0.0115, d.nSmall, d.small + 2, wt('head', 1), (k) => (k <= d.nSmall / 2 ? ROLE.noseEdge : N))
  // the fluffy ruff on her chest, a little fuller and lower than her collar
  b.ellipsoid(v3(0, 0.212, 0.138), v3(0, -0.4, 0.92).normalize(), v3(0, 0.92, 0.4).normalize(), 0.064, 0.078, 0.028, d.nSmall, d.small + 2, wt('chest', 0.75, 'neck', 0.25), () => F)
  b.ellipsoid(v3(0, 0.386, 0.266), v3(0, 0, 1), v3(0, 1, 0), 0.012, 0.004, 0.028, d.nSmall, d.small, wt('jaw', 1), () => ROLE.pink)
  // eyes: kind dark-brown almonds at the stop, set wide on the broad skull, looking forward and a
  // touch out, the outer corner a little higher, each with a small highlight
  const at = sampleRing(head, 3, 0.55)
  const eyes: V3[] = []
  for (const s of [1, -1] as const) {
    const ang = 1.0
    const radial = at.a.clone().multiplyScalar(Math.cos(ang)).addScaledVector(at.b, Math.sin(ang) * s)
    const p = at.c.clone().add(radial)
    const n = radial.clone().normalize().add(v3(0, 0, 1.05)).normalize()
    const r = 0.0102
    const centre = p.addScaledVector(n, -r * 0.42)
    eyes.push(centre)
    const up = v3(0, 1, 0).addScaledVector(n, -n.y).normalize().applyAxisAngle(n, -0.2 * s)
    const w = wt(s > 0 ? 'eyeL' : 'eyeR', 1)
    b.ellipsoid(centre, n, up, r * 1.32, r * 0.78, r * 0.9, d.nSmall, d.small + 2, w, (k) => (k <= d.nSmall / 2 ? ROLE.rim : ROLE.eye))
    const glint = centre.clone().addScaledVector(n, r * 0.7).addScaledVector(up, r * 0.3).add(v3(0.002, 0, 0))
    b.ellipsoid(glint, n, up, r * 0.3, r * 0.28, r * 0.2, 2, 4, w, () => ROLE.white)
  }
  // collar: a band that follows the neck
  const band: Ring[] = []
  for (const [u, k] of [[0.36, 1.05], [0.5, 1.11], [0.64, 1.05]] as const) {
    const r = sampleRing(torso, 8, u)
    r.a.multiplyScalar(k)
    r.b.multiplyScalar(k + 0.03)
    r.top = r.bot = ROLE.collar
    band.push(r)
  }
  b.loft(band, d.torso, 1)
  const throat = sampleRing(torso, 8, 0.5)
  const charm = throat.c.clone().addScaledVector(throat.a, -1.13)
  return { b, eye: [eyes[0], eyes[1]], charm }
}

/**
 * Her coat (the raincoat or the Christmas sweater, 3 December 2026): a shell lofted a little
 * outside her body from the hips to the base of her neck, skinned to the same bones so it moves
 * with every pose. Colours are set per vertex by ring (`ring`), so one mesh serves both coats.
 */
function buildCoat(d: Detail): { b: Builder; ring: number[]; rings: number } {
  const b = new Builder()
  const src = torsoRings()
    .slice(2, 9)
    .map((r, i, all) => {
      // a touch wider at the ends, so the hems sit on the fur
      const k = 1.08 + (i === 0 || i === all.length - 1 ? 0.03 : 0)
      return { ...r, a: r.a.clone().multiplyScalar(k), b: r.b.clone().multiplyScalar(k + 0.04) }
    })
  const radial = Math.max(10, d.torso - 2)
  b.loft(src, radial, d.sub)
  const rings = b.pos.length / 3 / radial
  const ring = Array.from({ length: b.pos.length / 3 }, (_, i) => Math.floor(i / radial))
  return { b, ring, rings }
}

/**
 * Her bandana (3 December 2026): a little folded kerchief hanging from the collar, two triangles
 * meeting in a fold down the middle, and a tiny dartboard target on the fold (shown on darts days,
 * in the bandana's own colour otherwise). In the neck bone's space about the charm's spot.
 */
function bandanaGeometry(): { geo: THREE.BufferGeometry; parts: number[] } {
  const pos: number[] = []
  const parts: number[] = [] // 0 cloth, 1 the target's ring, 2 its bull
  const add = (x: number, y: number, z: number, part: number) => {
    pos.push(x, y, z)
    parts.push(part)
  }
  // the cloth: top left, the fold's top, top right, the tip
  const TL = [-0.044, 0.014, -0.008]
  const TM = [0, 0.01, 0.012]
  const TR = [0.044, 0.014, -0.008]
  const TIP = [0, -0.05, -0.002]
  for (const p of [TL, TM, TIP, TM, TR, TIP]) add(p[0], p[1], p[2], 0)
  // the target: a ring of 8 and a bull of 6, facing forward and a little up, on the fold
  const centre = new THREE.Vector3(0, -0.014, 0.013)
  const n = new THREE.Vector3(0, 0.23, 1).normalize()
  const side = new THREE.Vector3(1, 0, 0)
  const up = n.clone().cross(side).negate()
  const disc = (r: number, segs: number, lift: number, part: number) => {
    const c = centre.clone().addScaledVector(n, lift)
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2
      const a1 = ((i + 1) / segs) * Math.PI * 2
      const p0 = c.clone().addScaledVector(side, Math.cos(a0) * r).addScaledVector(up, Math.sin(a0) * r)
      const p1 = c.clone().addScaledVector(side, Math.cos(a1) * r).addScaledVector(up, Math.sin(a1) * r)
      add(c.x, c.y, c.z, part)
      add(p0.x, p0.y, p0.z, part)
      add(p1.x, p1.y, p1.z, part)
    }
  }
  disc(0.011, 8, 0, 1)
  disc(0.0045, 6, 0.0008, 2)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3))
  geo.computeVertexNormals()
  return { geo, parts }
}

// ---- poses ---------------------------------------------------------------------------------

/** Euler angles per bone (x, y, z), then one extra number: a lift off the ground (the dance hop). */
const PN = NB * 3 + 1
type Setter = (n: BoneName, x?: number, y?: number, z?: number) => void
type Both = (base: 'arm' | 'fore' | 'paw' | 'thigh' | 'shin' | 'meta' | 'foot', x?: number, y?: number, z?: number) => void

/**
 * One leg's step at phase `ph` (radians): where the foot is, from -1 (back) to 1 (forward), and
 * how high it is lifted. The foot swings forward in the air for the first 42 % of the step, then
 * stays planted and moves back at an even speed (no skating), ending in a push-off.
 */
function step(ph: number): { x: number; lift: number; push: number } {
  const SWING = 0.42
  const u = (((ph + Math.PI / 2) / (Math.PI * 2)) % 1 + 1) % 1
  if (u < SWING) {
    const k = u / SWING
    return { x: -Math.cos(Math.PI * k), lift: Math.sin(Math.PI * k), push: 0 }
  }
  const k = (u - SWING) / (1 - SWING)
  return { x: 1 - 2 * k, lift: 0, push: smooth(k, 0.7, 1) }
}

/**
 * Her trot: diagonal pairs (left front with right hind, then right front with left hind), each
 * hind foot leaving a moment before its front partner, as a real dog's does.
 */
function gait(S: Setter, p: number, amp: number) {
  const leg = (L: 'L' | 'R', front: boolean, ph: number) => {
    const { x, lift, push } = step(ph)
    if (front) {
      // reach forward from the shoulder, fold the wrist under in the air, and roll over the toes
      S(`arm${L}`, (-0.42 * x - 0.1 * lift) * amp)
      S(`fore${L}`, (-0.8 * lift + 0.12 * push) * amp)
      S(`paw${L}`, (1.05 * lift - 0.25 * push) * amp)
    } else {
      // the hind leg drives back further than it reaches, bending at stifle and hock in the air
      S(`thigh${L}`, (-0.36 * x + 0.06) * amp)
      S(`shin${L}`, (0.7 * lift + 0.1 * push) * amp)
      S(`meta${L}`, (-0.55 * lift - 0.12 * push) * amp)
      S(`foot${L}`, 0.3 * lift * amp)
    }
  }
  const lead = 0.25
  leg('L', true, p)
  leg('R', false, p + lead)
  leg('R', true, p + Math.PI)
  leg('L', false, p + Math.PI + lead)
}

/** How she carries her tail at rest: hanging from the croup, with a soft upward curve to the tip. */
function tailCarry(S: Setter, lift = 0) {
  S('tail1', -0.42 + lift)
  S('tail2', -0.1)
  S('tail3', 0.14)
  S('tail4', 0.2)
}

function sitBase(S: Setter, both: Both, hip: number) {
  S('hips', hip)
  S('spine', -0.1)
  S('chest', -0.1)
  both('thigh', -1.68 - hip)
  both('shin', 1.59)
  both('meta', -1.22)
  both('foot', 1.1)
  const body = hip - 0.2
  both('arm', 0.1 - body)
  both('fore', -0.15)
  // her neck a little forward, her face level: a relaxed, attentive sit
  S('neck', -body * 0.5 + 0.38)
  S('head', -body * 0.5 - 0.38)
  S('tail1', -hip * 0.85)
  S('tail2', 0.1)
}

function lieBase(S: Setter, both: Both) {
  both('arm', 0.3)
  both('fore', -1.87)
  both('paw', 0.55)
  both('thigh', -0.65, 0, 0.12)
  both('shin', 1.0)
  both('meta', -1.66)
  both('foot', 1.1)
  S('tail1', -0.25)
}

function poseInto(out: Float32Array, pose: DogPose, t: number, paw: PawVariant) {
  out.fill(0)
  const S: Setter = (n, x = 0, y = 0, z = 0) => {
    const i = BI[n] * 3
    out[i] += x
    out[i + 1] += y
    out[i + 2] += z
  }
  const both: Both = (base, x = 0, y = 0, z = 0) => {
    S(`${base}L` as BoneName, x, y, z)
    S(`${base}R` as BoneName, x, -y, -z)
  }
  switch (pose) {
    case 'stand':
      tailCarry(S)
      break
    case 'trot': {
      const p = (t / 0.5) * Math.PI * 2
      gait(S, p, 1)
      // a slight head nod twice a stride (her head dips as each pair lands), the shoulders and
      // hips rolling gently against each other, and her ears and tail swinging along
      const bob = Math.sin(2 * p + 0.6)
      S('neck', 0.05 * bob)
      S('head', -0.025 * bob)
      S('hips', 0, 0.025 * Math.sin(p), 0.03 * Math.sin(p + 0.25))
      S('spine', 0, 0.03 * Math.sin(p), -0.05 * Math.sin(p + 0.25))
      S('chest', 0, 0, 0.02 * Math.sin(p))
      S('earL', 0.12 * Math.sin(2 * p - 0.4), 0, 0.06 * (1 + Math.sin(2 * p - 0.9)))
      S('earR', 0.12 * Math.sin(2 * p - 0.4), 0, -0.06 * (1 + Math.sin(2 * p - 0.9)))
      tailCarry(S, 0.38)
      S('tail1', 0, 0.1 * Math.sin(p), 0)
      out[PN - 1] = 0.006 * (1 + Math.sin(2 * p))
      break
    }
    case 'sit':
      sitBase(S, both, -0.6)
      break
    case 'sitPretty':
      sitBase(S, both, -1.0)
      S('tail1', 0.28)
      S('tail2', 0.18)
      both('arm', -0.8)
      both('fore', -0.9)
      both('paw', 1.5)
      break
    case 'paw': {
      sitBase(S, both, -0.6)
      S('chest', 0, 0, 0.05)
      if (paw === 'paw') {
        S('armL', -0.9)
        S('foreL', -0.5)
        S('pawL', 0.8)
      } else {
        const wv = paw === 'wave' ? Math.sin(t * 9) : 0
        S('armL', -1.6, 0, 0.2 * wv)
        S('foreL', -1.35 + 0.25 * wv)
        S('pawL', 1.1)
      }
      break
    }
    case 'lie':
      // a relaxed down: front legs straight out in front, her hips rolled onto her right side
      // with both hind legs out to her left, the top one forward; chest and head stay upright
      lieBase(S, both)
      S('hips', 0, 0.1, 0.5)
      S('spine', 0, -0.05, -0.32)
      S('chest', 0, -0.05, -0.16)
      S('thighL', -0.3, 0, -0.38)
      S('shinL', 0.1)
      S('metaL', 0.25)
      S('thighR', 0.15, 0, 0.22)
      S('shinR', 0.15)
      S('tail1', -0.1, 0.35, 0)
      S('tail2', 0, 0.25, 0)
      both('arm', -0.25)
      both('fore', 0.35)
      both('paw', -0.2)
      break
    case 'peekaboo':
      lieBase(S, both)
      S('chest', 0.1)
      S('neck', 1.45)
      S('head', -0.95)
      both('arm', -0.8)
      both('fore', 0.2, 0, -0.7)
      both('paw', 1.35)
      break
    case 'sleep':
      lieBase(S, both)
      S('hips', 0, -0.7, 0)
      S('spine', 0, 0.55, 0)
      S('chest', 0.1, 0.55, 0)
      S('neck', 1.25, 0.55, 0)
      S('head', -0.95, 0.75, 0.25)
      S('tail1', -0.1, -0.75, 0)
      S('tail2', 0, -0.65, 0)
      S('tail3', 0, -0.6, 0)
      S('tail4', 0, -0.5, 0)
      break
    case 'belly':
      S('root', 0, 0, Math.PI)
      S('spine', 0, 0.1, 0)
      S('chest', 0, 0.1, 0)
      both('arm', -0.5, 0, 0.3)
      both('fore', -1.3)
      both('paw', 1.3)
      both('thigh', -0.5, 0, 0.45)
      both('shin', 1.3)
      both('meta', -0.7)
      S('neck', 1.3, 0.2, 0)
      S('head', -0.9, 0, 0.3)
      S('tail1', -0.2, 0.2, 0)
      break
    case 'playDead':
      S('root', 0, 0, Math.PI / 2)
      S('spine', 0.06)
      S('neck', 0.35, -0.3, 0)
      S('head', -0.1, -0.15, 0)
      S('armL', -0.35, 0, 0.22)
      S('foreL', -0.7)
      S('pawL', 0.7)
      S('armR', -0.15, 0, 0.05)
      S('foreR', -0.4)
      S('pawR', 0.5)
      S('thighL', -0.2, 0, 0.18)
      S('shinL', 0.5)
      S('metaL', -0.3)
      S('thighR', 0.15, 0, 0.05)
      S('shinR', 0.3)
      S('metaR', -0.2)
      S('tail1', 0, 0, 0)
      break
    case 'bow':
      S('hips', 0.45)
      both('thigh', -0.45)
      both('arm', -0.15)
      both('fore', -1.8)
      both('paw', 0.55)
      S('neck', -0.75)
      S('head', -0.1)
      S('tail1', 0.5)
      S('tail2', 0.25)
      S('tail3', 0.2)
      break
    case 'hind': {
      S('hips', -1.25)
      S('spine', -0.1, 0, 0.07 * Math.sin(t * 3.5))
      S('chest', -0.1)
      both('thigh', 1.0)
      both('shin', 0.35)
      both('meta', -0.1)
      const pd = 0.3 * Math.sin(t * 7)
      S('armL', 0.5 + pd)
      S('armR', 0.5 - pd)
      both('fore', -0.9)
      both('paw', 1.2)
      S('neck', 0.7)
      S('head', 0.7)
      S('tail1', 0.7)
      S('root', 0, 0.3 * Math.sin(t * 2.2), 0)
      out[PN - 1] = 0.018 * Math.abs(Math.sin(t * 7))
      break
    }
    case 'spin': {
      const turn = (t / 1.1) % 1
      S('root', 0, turn * Math.PI * 2, 0)
      S('spine', 0, 0.28, 0)
      S('chest', 0, 0.28, 0)
      S('neck', 0, 0.3, 0)
      S('head', 0, 0.2, 0)
      S('tail1', 0.2, -0.3, 0)
      gait(S, (t / 0.36) * Math.PI * 2, 0.6)
      break
    }
    case 'shake': {
      const w = t * 24
      const a = 0.2 * Math.sin(w)
      const c = 0.2 * Math.sin(w - 1) - 0.1 * Math.sin(w)
      S('spine', 0, 0, a)
      S('chest', 0, 0, c)
      S('armL', 0, 0, 0.06 - (a + c))
      S('armR', 0, 0, -0.06 - (a + c))
      both('thigh', 0, 0, 0.06)
      S('neck', 0.15, 0, 0.2 * Math.sin(w - 1.6))
      S('head', 0, 0, 0.35 * Math.sin(w - 2.2))
      S('earL', 0, 0, 0.35 * (1 + Math.sin(w - 2.8)))
      S('earR', 0, 0, -0.35 * (1 - Math.sin(w - 2.8)))
      S('tail1', 0, 0.3 * Math.sin(w - 0.5), 0)
      S('tail3', 0, 0.3 * Math.sin(w - 1.5), 0)
      break
    }
  }
}

function heartGeometry(): THREE.BufferGeometry {
  const k = 0.011
  const s = new THREE.Shape()
  s.moveTo(0, -k)
  s.bezierCurveTo(k * 1.5, -k * 0.1, k * 1.1, k * 1.15, 0, k * 0.45)
  s.bezierCurveTo(-k * 1.1, k * 1.15, -k * 1.5, -k * 0.1, 0, -k)
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false, curveSegments: 5 })
  g.translate(0, 0, -0.002)
  return g
}

const MUD = '#7a6a58'
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

export function buildDog(quality: DogQuality, look?: DogLook): DogRig {
  const d = DETAIL[quality]
  const { b, eye, charm } = buildShape(d)
  const nv = b.pos.length / 3

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3))
  const colour = new THREE.Float32BufferAttribute(new Float32Array(nv * 3), 3)
  geo.setAttribute('color', colour)
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(b.si, 4))
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(b.sw, 4))
  geo.setIndex(b.idx)
  geo.computeVertexNormals()

  // bones
  const rest: V3[] = BONES.map((n) => v3(REST[n][1], REST[n][2], REST[n][3]))
  rest[BI.eyeL].copy(eye[0])
  rest[BI.eyeR].copy(eye[1])
  const parent: number[] = BONES.map((n) => (REST[n][0] ? BI[REST[n][0] as BoneName] : -1))
  const local: V3[] = rest.map((p, i) => (parent[i] < 0 ? p.clone() : p.clone().sub(rest[parent[i]])))
  const bones = BONES.map((n, i) => {
    const bone = new THREE.Bone()
    bone.name = n
    bone.position.copy(local[i])
    return bone
  })
  bones.forEach((bone, i) => {
    if (parent[i] >= 0) bones[parent[i]].add(bone)
  })

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 })
  const mesh = new THREE.SkinnedMesh(geo, material)
  mesh.name = 'dog'
  mesh.castShadow = true
  mesh.frustumCulled = false
  const root = new THREE.Group()
  root.name = 'dog-rig'
  root.add(bones[0])
  root.add(mesh)
  root.updateMatrixWorld(true)
  const skeleton = new THREE.Skeleton(bones)
  mesh.bind(skeleton)

  // the charm on her collar: a round tag, or the gold heart at "best friend"
  const tagGeo = new THREE.CylinderGeometry(0.0105, 0.0105, 0.003, quality === 'low' ? 10 : 16)
  tagGeo.rotateX(Math.PI / 2)
  const tagMat = new THREE.MeshStandardMaterial({ color: '#efe9f8', roughness: 0.35, metalness: 0.45 })
  const heartGeo = heartGeometry()
  const heartMat = new THREE.MeshStandardMaterial({ color: '#e2b53c', roughness: 0.3, metalness: 0.6, emissive: '#5a3f08', emissiveIntensity: 0.35 })
  const tag = new THREE.Mesh(tagGeo, tagMat)
  tag.name = 'dog-tag'
  const heart = new THREE.Mesh(heartGeo, heartMat)
  heart.name = 'dog-heart'
  const charmAt = charm.clone().sub(rest[BI.neck]).add(v3(0, -0.012, 0.006))
  tag.position.copy(charmAt)
  heart.position.copy(charmAt)
  bones[BI.neck].add(tag, heart)

  // a little black bow tie on her concert days (Hanna, 5 December 2026): two soft wings and a knot
  // on the collar in the charm's place; its own small mesh, no body change, hidden until worn
  const bowParts: THREE.BufferGeometry[] = []
  const bowSeg = quality === 'low' ? 8 : 12
  for (const s of [-1, 1]) bowParts.push(new THREE.SphereGeometry(0.011, bowSeg, 6).scale(1.25, 0.85, 0.45).rotateZ(s * 0.18).translate(s * 0.012, 0, 0))
  bowParts.push(new THREE.SphereGeometry(0.0055, bowSeg, 6).scale(1, 1.1, 0.8).translate(0, 0, 0.002))
  for (const p of bowParts) for (const name of Object.keys(p.attributes)) if (name !== 'position' && name !== 'normal') p.deleteAttribute(name)
  const bowGeo = mergeGeometries(bowParts.map((p) => (p.index ? p.toNonIndexed() : p)), false)!
  for (const p of bowParts) p.dispose()
  const bowMat = new THREE.MeshStandardMaterial({ color: '#26212b', roughness: 0.45 })
  const bowTie = new THREE.Mesh(bowGeo, bowMat)
  bowTie.name = 'dog-bow-tie'
  bowTie.position.copy(charm).sub(rest[BI.neck]).add(v3(0, 0.004, 0.01))
  bowTie.castShadow = true
  bowTie.visible = false
  bones[BI.neck].add(bowTie)

  // holiday sunglasses (30 November 2026): two dark round lenses and a bridge, on the head, hidden until a holiday
  const glasses = new THREE.Group()
  glasses.name = 'dog-sunglasses'
  const lensR = 0.0165
  const lensGeo = new THREE.CylinderGeometry(lensR, lensR, 0.004, quality === 'low' ? 12 : 20)
  lensGeo.rotateX(Math.PI / 2)
  const lensMat = new THREE.MeshStandardMaterial({ color: '#1f1b24', roughness: 0.15, metalness: 0.4 })
  const frameMat = new THREE.MeshStandardMaterial({ color: '#e98fa6', roughness: 0.45 })
  const headAt = rest[BI.head]
  for (const e of [eye[0], eye[1]]) {
    const lens = new THREE.Mesh(lensGeo, lensMat)
    lens.position.copy(e).sub(headAt).add(v3(0, 0.002, 0.012))
    glasses.add(lens)
  }
  const gap = Math.abs(eye[0].x - eye[1].x) - lensR * 2
  const bridgeGeo = new THREE.BoxGeometry(Math.max(0.004, gap + 0.004), 0.004, 0.004)
  const bridge = new THREE.Mesh(bridgeGeo, frameMat)
  bridge.position.copy(eye[0]).add(eye[1]).multiplyScalar(0.5).sub(headAt).add(v3(0, 0.006, 0.012))
  glasses.add(bridge)
  glasses.visible = false
  bones[BI.head].add(glasses)

  // a little Piet cap on 5 December (Hanna, 5 December 2026): a soft beret tipped to one side with
  // a feather, on her head between her ears; hidden until worn. Its own small mesh, no body change.
  const capParts: THREE.BufferGeometry[] = []
  const capSeg = quality === 'low' ? 10 : 16
  const capColour = (g: THREE.BufferGeometry, hex: string) => {
    const c = new THREE.Color(hex)
    const n = g.getAttribute('position').count
    const a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(a, 3))
    return g.index ? g.toNonIndexed() : g
  }
  capParts.push(capColour(new THREE.SphereGeometry(0.034, capSeg, 8).scale(1, 0.34, 1).rotateZ(-0.22), '#7b5ea7'))
  capParts.push(capColour(new THREE.CylinderGeometry(0.03, 0.031, 0.007, capSeg).translate(0, -0.006, 0), '#f5d76e'))
  capParts.push(capColour(new THREE.ConeGeometry(0.006, 0.06, 6).rotateZ(0.75).rotateX(-0.25).translate(-0.03, 0.02, -0.006), '#fffaf0'))
  for (const p of capParts) for (const name of Object.keys(p.attributes)) if (name !== 'position' && name !== 'color') p.deleteAttribute(name)
  const capGeo = mergeGeometries(capParts, false)!
  for (const p of capParts) p.dispose()
  capGeo.computeVertexNormals()
  const pietCap = new THREE.Mesh(capGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }))
  pietCap.name = 'dog-piet-cap'
  pietCap.position.copy(eye[0]).add(eye[1]).multiplyScalar(0.5).sub(headAt).add(v3(0.004, 0.05, -0.03))
  pietCap.rotation.x = -0.25
  pietCap.castShadow = true
  pietCap.visible = false
  bones[BI.head].add(pietCap)

  // her outfits (3 December 2026): the bandana on the collar in the charm's place, and one coat
  // shell for the raincoat and the Christmas sweater; both hidden until worn
  const kerchief = bandanaGeometry()
  const bandanaMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide })
  const bandana = new THREE.Mesh(kerchief.geo, bandanaMat)
  bandana.name = 'dog-bandana'
  bandana.position.copy(charm).sub(rest[BI.neck])
  bandana.visible = false
  bones[BI.neck].add(bandana)
  const coatShape = buildCoat(d)
  const coatGeo = new THREE.BufferGeometry()
  coatGeo.setAttribute('position', new THREE.Float32BufferAttribute(coatShape.b.pos, 3))
  const coatColour = new THREE.Float32BufferAttribute(new Float32Array(coatShape.b.pos.length), 3)
  coatGeo.setAttribute('color', coatColour)
  coatGeo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(coatShape.b.si, 4))
  coatGeo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(coatShape.b.sw, 4))
  coatGeo.setIndex(coatShape.b.idx)
  coatGeo.computeVertexNormals()
  const coatMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })
  const coat = new THREE.SkinnedMesh(coatGeo, coatMat)
  coat.name = 'dog-coat'
  coat.castShadow = true
  coat.frustumCulled = false
  coat.visible = false
  root.add(coat)
  root.updateMatrixWorld(true)
  coat.bind(skeleton, mesh.bindMatrix)

  const mouth = new THREE.Object3D()
  mouth.name = 'dog-mouth'
  mouth.position.set(0, 0.011, 0.068)
  bones[BI.jaw].add(mouth)
  const top = new THREE.Object3D()
  top.name = 'dog-top'
  root.add(top)

  // ---- colours ----
  const pal = Array.from({ length: 12 }, () => new THREE.Color())
  const mud = new THREE.Color(MUD)
  const apricot = new THREE.Color('#e2b98a')
  const darkRim = new THREE.Color('#2a1f1a')
  const hsl = { h: 0, s: 0, l: 0 }
  function setLook(l: DogLook = {}) {
    const c = { ...DOG_DEFAULT_COLOURS, ...(l.colours ?? {}) }
    pal[ROLE.coat].set(c.coat)
    pal[ROLE.coat].getHSL(hsl)
    // her saddle, the top of her head and her tail: a soft gold over the white-gold, so she reads
    // as a light golden and not as white
    pal[ROLE.gold].setHSL(hsl.h, Math.min(1, hsl.s + 0.14), Math.max(0, hsl.l - 0.06))
    // ears: a warmer golden apricot than the body
    pal[ROLE.ear].set(c.coat).lerp(apricot, 0.55)
    pal[ROLE.feather].set(c.feather)
    // the nose leather: her nose colour, a little deeper, with darker nostrils
    pal[ROLE.nose].set(c.nose).multiplyScalar(0.72)
    pal[ROLE.noseEdge].set(c.nose).multiplyScalar(0.42)
    pal[ROLE.rim].set(c.nose).lerp(darkRim, 0.85)
    pal[ROLE.eye].set('#3a2014')
    // a bandana takes the charm's place (and colours the collar); a coat goes over her back
    const o = l.outfit ?? {}
    const neckCloth = o.bowTie ? undefined : o.darts ? DARTS_BANDANA.colour : o.bandana
    pal[ROLE.collar].set(neckCloth ?? l.scarf ?? '#c8b1ee')
    pal[ROLE.pink].set('#ee9aa8')
    pal[ROLE.white].set('#ffffff')
    pal[ROLE.mouth].set('#8d7378') // lips: a grey-pink, a little darker than her muzzle
    const arr = colour.array as Float32Array
    const muddy = l.muddy === true
    for (let i = 0; i < nv; i++) {
      const a = pal[b.ra[i]]
      const bb = pal[b.rb[i]]
      const t = b.rt[i]
      let r = a.r + (bb.r - a.r) * t
      let g = a.g + (bb.g - a.g) * t
      let bl = a.b + (bb.b - a.b) * t
      if (muddy && b.mud[i] > 0) {
        const m = b.mud[i] * 0.92
        r += (mud.r - r) * m
        g += (mud.g - g) * m
        bl += (mud.b - bl) * m
      }
      arr[i * 3] = r
      arr[i * 3 + 1] = g
      arr[i * 3 + 2] = bl
    }
    colour.needsUpdate = true
    material.roughness = l.shiny ? 0.42 : 0.86
    material.metalness = l.shiny ? 0.06 : 0
    bandana.visible = !!neckCloth
    heart.visible = !neckCloth && l.bestFriend === true
    tag.visible = !neckCloth && !heart.visible && !o.bowTie
    bowTie.visible = o.bowTie === true
    if (o.bowTie) heart.visible = false
    glasses.visible = l.sunglasses === true
    pietCap.visible = o.pietCap === true
    if (neckCloth) {
      const cloth = new THREE.Color(neckCloth)
      const ring = o.darts ? new THREE.Color(DARTS_BANDANA.ring) : cloth
      const bull = o.darts ? new THREE.Color(DARTS_BANDANA.bull) : cloth
      const ca = kerchief.geo.getAttribute('color') as THREE.BufferAttribute
      kerchief.parts.forEach((part, i) => {
        const c = part === 0 ? cloth : part === 1 ? ring : bull
        ca.setXYZ(i, c.r, c.g, c.b)
      })
      ca.needsUpdate = true
    }
    coat.visible = !!o.coat
    if (o.coat) {
      const sweater = o.coat === 'sweater'
      const main = new THREE.Color(OUTFITS.find((x) => x.letter === (sweater ? 'x' : 'r'))!.colour)
      const trim = new THREE.Color(sweater ? COAT_TRIM.xCuff : COAT_TRIM.r)
      const stripe = new THREE.Color(COAT_TRIM.x)
      const last = coatShape.rings - 1
      const ca = coatColour.array as Float32Array
      coatShape.ring.forEach((r, i) => {
        const hem = r === 0 || r === last
        // the sweater: mint cuffs and two white knitted stripes; the raincoat: deeper yellow hems
        const band = sweater && !hem && (Math.abs(r / last - 0.35) < 0.05 || Math.abs(r / last - 0.65) < 0.05)
        const c = hem ? trim : band ? stripe : main
        ca[i * 3] = c.r
        ca[i * 3 + 1] = c.g
        ca[i * 3 + 2] = c.b
      })
      coatColour.needsUpdate = true
      coatMat.roughness = sweater ? 0.95 : 0.35
    }
  }
  setLook(look)

  // ---- ground samples: a spread of body vertices, with their offsets from each bone ----
  const skip = new Set<number>([BI.tail2, BI.tail3, BI.tail4, BI.earL, BI.earR])
  const sBone: number[] = []
  const sWeight: number[] = []
  const sOff: number[] = []
  for (let i = 0; i < nv; i += 1) {
    const low = b.pos[i * 3 + 1] < 0.012 // always the soles
    if (!low && i % d.stride !== 0) continue
    if (skip.has(b.si[i * 4])) continue
    for (let k = 0; k < 4; k++) {
      const bi = b.si[i * 4 + k]
      sBone.push(bi)
      sWeight.push(b.sw[i * 4 + k])
      sOff.push(b.pos[i * 3] - rest[bi].x, b.pos[i * 3 + 1] - rest[bi].y, b.pos[i * 3 + 2] - rest[bi].z)
    }
  }
  const nSamples = sBone.length / 4

  // ---- per-frame state ----
  const EA = new Float32Array(PN)
  const EB = new Float32Array(PN)
  const QA = BONES.map(() => new THREE.Quaternion())
  const QB = BONES.map(() => new THREE.Quaternion())
  const M = BONES.map(() => new THREE.Matrix4())
  const scale = BONES.map(() => v3(1, 1, 1))
  const eul = new THREE.Euler()
  const q = new THREE.Quaternion()
  const tmp = new THREE.Matrix4()
  const toQuats = (e: Float32Array, out: THREE.Quaternion[]) => {
    for (let i = 0; i < NB; i++) {
      eul.set(e[i * 3], e[i * 3 + 1], e[i * 3 + 2], i === 0 ? 'YXZ' : 'XYZ')
      out[i].setFromEuler(eul)
    }
  }
  const post = (n: BoneName, x: number, y: number, z: number) => {
    eul.set(x, y, z, 'YXZ')
    QA[BI[n]].multiply(q.setFromEuler(eul))
  }
  const share = (f: DogFrame, mix: number, ...poses: DogPose[]) =>
    (poses.includes(f.pose) ? 1 - mix : 0) + (f.to && poses.includes(f.to) ? mix : 0)

  function apply(f: DogFrame) {
    const t = f.t ?? 0
    const pawV = f.paw ?? 'paw'
    poseInto(EA, f.pose, t, pawV)
    toQuats(EA, QA)
    let lift = EA[PN - 1]
    const mix = f.to && f.to !== f.pose ? clamp01(f.mix ?? 0) : 0
    if (mix > 0 && f.to) {
      poseInto(EB, f.to, t, pawV)
      toQuats(EB, QB)
      for (let i = 0; i < NB; i++) QA[i].slerp(QB[i], mix)
      lift += (EB[PN - 1] - lift) * mix
    }
    // overlays
    const yaw = f.lookYaw ?? 0
    const pitch = f.lookPitch ?? 0
    const lean = f.lean ?? 0
    const tilt = f.headTilt ?? 0
    // lying down, looking down lowers her chin onto the ground between her paws
    const wl = pitch > 0 ? share(f, mix, 'lie') : 0
    post('neck', pitch * (0.55 + 1.45 * wl), yaw * 0.5, -lean * 0.08)
    post('head', pitch * (0.45 - 2.5 * wl), yaw * 0.5, tilt * 0.45 - lean * 0.15)
    if (lean !== 0) post('root', 0, 0, -lean * 0.09)
    const jaw = f.mouth === 'open' ? 0.4 : f.mouth === 'carry' ? 0.2 : 0
    if (jaw) post('jaw', jaw, 0, 0)
    const up = clamp01(f.earsUp ?? 0)
    if (up) {
      post('earL', -0.4 * up, 0, 0.4 * up)
      post('earR', -0.4 * up, 0, -0.4 * up)
    }
    const wag = clamp01(f.wag ?? 0)
    if (wag) {
      const ph = (f.wagT ?? t) * 11
      // on her side the tail thumps up off the floor instead of sweeping through it
      const side = share(f, mix, 'playDead')
      const sw = (lag: number) => {
        const x = Math.sin(ph - lag)
        return x * (1 - side) - Math.abs(x) * side
      }
      // a soft S-curve: the base leads, each joint follows a little later, so the plume flows
      // after the swing instead of the tail moving as one stiff stick; a happy tail lifts a bit
      post('tail1', 0.24 * wag * (1 - side), 0.42 * wag * sw(0), 0)
      post('tail2', 0.04 * wag * (1 - side), 0.36 * wag * sw(0.6), 0)
      post('tail3', 0, 0.32 * wag * sw(1.2), 0)
      post('tail4', 0, 0.3 * wag * sw(1.8), 0)
    }
    const closed = clamp01(Math.max(f.eyesClosed ?? 0, share(f, mix, 'sleep', 'playDead')))
    scale[BI.eyeL].y = scale[BI.eyeR].y = 1 - 0.86 * closed

    // forward kinematics in the rig's own space, to find the ground
    for (let i = 0; i < NB; i++) {
      tmp.compose(local[i], QA[i], scale[i])
      if (parent[i] < 0) M[i].copy(tmp)
      else M[i].multiplyMatrices(M[parent[i]], tmp)
    }
    let minY = Infinity
    for (let s = 0; s < nSamples; s++) {
      let y = 0
      for (let k = 0; k < 4; k++) {
        const j = s * 4 + k
        const w = sWeight[j]
        if (w === 0) continue
        const e = M[sBone[j]].elements
        y += w * (e[1] * sOff[j * 3] + e[5] * sOff[j * 3 + 1] + e[9] * sOff[j * 3 + 2] + e[13])
      }
      if (y < minY) minY = y
    }
    const rootY = lift - minY
    for (let i = 0; i < NB; i++) {
      bones[i].quaternion.copy(QA[i])
      bones[i].scale.copy(scale[i])
    }
    bones[0].position.set(0, rootY, 0)
    const ce = M[BI.chest].elements
    const he = M[BI.hips].elements
    top.position.set((ce[12] + he[12]) / 2, Math.max(ce[13], he[13]) + rootY + 0.14, (ce[14] + he[14]) / 2)
  }
  apply({ pose: 'stand' })

  return {
    root,
    setLook,
    apply,
    mouth,
    top,
    dispose() {
      geo.dispose()
      material.dispose()
      tagGeo.dispose()
      tagMat.dispose()
      heartGeo.dispose()
      heartMat.dispose()
      lensGeo.dispose()
      lensMat.dispose()
      frameMat.dispose()
      bridgeGeo.dispose()
      capGeo.dispose()
      bowGeo.dispose()
      bowMat.dispose()
      ;(pietCap.material as THREE.Material).dispose()
      kerchief.geo.dispose()
      bandanaMat.dispose()
      coatGeo.dispose()
      coatMat.dispose()
      skeleton.dispose()
    },
  }
}
