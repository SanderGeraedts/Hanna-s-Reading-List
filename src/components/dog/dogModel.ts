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
  /** 0..1: how much she breathes (a slow swell of her middle, slower asleep); 0 keeps her still */
  breathe?: number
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
  // her middle swells a little with each breath (scaled, never turned)
  'breath',
] as const
type BoneName = (typeof BONES)[number]
const NB = BONES.length
const BI = Object.fromEntries(BONES.map((n, i) => [n, i])) as Record<BoneName, number>

/**
 * [parent, rest position in the standing dog]. Every bone's rest rotation is the identity.
 * The felt toy's proportions (5 December 2026): short stubby legs, a round body, and a big
 * round head sitting right on it, with a very short neck.
 */
const REST: Record<BoneName, [BoneName | null, number, number, number]> = {
  root: [null, 0, 0, 0],
  hips: ['root', 0, 0.195, -0.12],
  spine: ['hips', 0, 0.2, -0.03],
  chest: ['spine', 0, 0.205, 0.05],
  neck: ['chest', 0, 0.25, 0.09],
  head: ['neck', 0, 0.29, 0.13],
  jaw: ['head', 0, 0.32, 0.265],
  earL: ['head', 0.135, 0.46, 0.13],
  earR: ['head', -0.135, 0.46, 0.13],
  eyeL: ['head', 0.074, 0.408, 0.27], // replaced by the measured eye centre
  eyeR: ['head', -0.074, 0.408, 0.27],
  tail1: ['hips', 0, 0.238, -0.19],
  tail2: ['tail1', 0, 0.25, -0.24],
  tail3: ['tail2', 0, 0.264, -0.285],
  tail4: ['tail3', 0, 0.278, -0.325],
  armL: ['chest', 0.062, 0.16, 0.07],
  foreL: ['armL', 0.062, 0.095, 0.073],
  pawL: ['foreL', 0.062, 0.032, 0.078],
  armR: ['chest', -0.062, 0.16, 0.07],
  foreR: ['armR', -0.062, 0.095, 0.073],
  pawR: ['foreR', -0.062, 0.032, 0.078],
  thighL: ['hips', 0.07, 0.165, -0.125],
  shinL: ['thighL', 0.07, 0.095, -0.13],
  metaL: ['shinL', 0.07, 0.06, -0.135],
  footL: ['metaL', 0.07, 0.03, -0.13],
  thighR: ['hips', -0.07, 0.165, -0.125],
  shinR: ['thighR', -0.07, 0.095, -0.13],
  metaR: ['shinR', -0.07, 0.06, -0.135],
  footR: ['metaR', -0.07, 0.03, -0.13],
  breath: ['spine', 0, 0.2, -0.03],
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
  /** per vertex: 1 where the surface is glossy (eyes, nose), 0 for felt */
  gl: number[] = []
  /** the gloss of the vertices being added */
  gloss = 0

  vert(p: V3, w: W, a: Role, b: Role, t: number, mud: number): number {
    const n = this.pos.length / 3
    this.pos.push(p.x, p.y, p.z)
    this.ra.push(a)
    this.rb.push(b)
    this.rt.push(t)
    this.mud.push(Math.min(1, mud))
    this.gl.push(this.gloss)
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

// ---- the dog's shape: a chibi felt toy (Hanna, 5 December 2026) --------------------------
//
// The felt-toy recipe of the creatures (`../creatures/felt.ts`), as one skinned mesh: a round
// loaf of a body, a big round head about as big as the body with a cream lower face and a short
// cream muzzle, a small dark rounded nose and a tiny smile, big glossy black eyes with a white
// highlight (glossy: the felt material reads a per-vertex gloss), soft floppy rounded drop ears in
// a warmer apricot, a fluffy cream chest, short stubby legs with rounded paws, and a fluffy
// plume of a tail with a cream tip. Smooth rounded shapes only.

const { coat: C, gold: G, feather: F } = ROLE

/** The whole felt toy is drawn at this size (her shape below is in its own units, scaled once). */
const FELT_SCALE = 0.9
/**
 * Her light felt's own glow (5 December 2026): felt lighter than `from` (linear luminance) starts
 * to glow a share of its colour, all of `lift` from `to`, so the white-gold coat stays white-gold
 * in the room's warm light. Her default coat (#f6eee2) is about 0.86; a golden coat (#d9a05b) 0.41.
 */
export const LIGHT_FELT = { from: 0.55, to: 0.8, lift: 0.18 }
/** The body's loaf: back to front, centre `zc`, half length `L`. */
const BODY = { zc: -0.03, L: 0.175, y: 0.205, hh: 0.095, hw: 0.108 }
/** The big round head: centre and radii. */
const HEAD = { c: v3(0, 0.4, 0.15), rx: 0.158, ry: 0.145, rz: 0.145 }
/** A superellipse: how wide a rounded loaf is a fraction `u` (-1..1) along it. */
const loaf = (u: number, p: number) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), p)), 1 / p)

function bodyRing(u: number, scale = 1): Ring {
  const { zc, L, y, hh, hw } = BODY
  const k = loaf(u, 2.4)
  const z = zc + u * L
  const yc = y + 0.012 * u
  const h = hh * (1 + 0.06 * u) * k * scale
  // back to front: the hips, the middle (with the breathing bone), the chest
  const f = Math.min(1, Math.max(0, -u / 0.45))
  const g = Math.min(1, Math.max(0, u / 0.45))
  const w = u < -0.45 ? wt('hips', 1) : u < 0 ? wt('hips', f, 'spine', 1 - f, 'breath', 0.6 * (1 - f)) : u < 0.45 ? wt('spine', 1 - g, 'chest', g, 'breath', 0.6 * (1 - g)) : wt('chest', 1)
  return pr(0, z, yc + h, z, yc - h, hw * k * scale, w, G, F, 0, 0.45)
}

const BODY_U = [-0.985, -0.9, -0.75, -0.5, -0.22, 0, 0.22, 0.5, 0.75, 0.9, 0.985]

function torsoRings(): Ring[] {
  return BODY_U.map((u) => bodyRing(u))
}

/** The head, back to front: a round ball, a touch more golden on top. */
function headRings(): Ring[] {
  const h = wt('head', 1)
  const { c, rx, ry, rz } = HEAD
  return [-0.97, -0.85, -0.6, -0.3, 0, 0.3, 0.6, 0.85, 0.97].map((v) => {
    const k = Math.sqrt(1 - v * v)
    const z = c.z + v * rz
    return pr(0, z, c.y + ry * k, z, c.y - ry * k, rx * k, h, G, C)
  })
}

/** A fluffy plume of a tail from the croup, fattest in the middle, with a cream tip. */
function tailRings(): Ring[] {
  const t = (z: number, y: number, r: number, w: W, top: Role, bot: Role) => pr(0, z, y + r, z, y - r, r * 0.9, w, top, bot)
  return [
    t(-0.16, 0.235, 0.028, wt('hips', 1), G, C),
    t(-0.205, 0.24, 0.034, wt('tail1', 1), G, C),
    t(-0.245, 0.252, 0.046, wt('tail1', 0.5, 'tail2', 0.5), G, C),
    t(-0.29, 0.266, 0.052, wt('tail2', 0.5, 'tail3', 0.5), G, F),
    t(-0.33, 0.278, 0.046, wt('tail3', 0.5, 'tail4', 0.5), F, F),
    t(-0.362, 0.286, 0.032, wt('tail4', 1), F, F),
  ]
}

/** A stubby leg tube down its bones (a ring per point), its top hidden in the body, its foot in the paw. */
function legRings(x: number, pts: Array<[number, number, W]>, r: number): Ring[] {
  return pts.map(([y, z, w], i) => {
    const rr = r * (i === 0 ? 1.15 : 1)
    return pr(x, z + rr * 1.05, y, z - rr * 1.05, y, rr, w, C, C, i >= pts.length - 2 ? 1 : 0.6)
  })
}

/**
 * How finely she is made. `face`/`nFace` are her cheeks and eyes, seen up close: on a computer
 * they get more segments than her other round parts, and her body a little fewer along its
 * length (`torsoSub`), so close-ups are smooth within the same budget (5 December 2026).
 */
interface Detail { sub: number; torsoSub: number; coatSub: number; legSub: number; torso: number; head: number; leg: number; tail: number; ear: number; small: number; nSmall: number; part: number; nPart: number; face: number; nFace: number; stride: number }
const DETAIL: Record<DogQuality, Detail> = {
  low: { sub: 2, torsoSub: 2, coatSub: 1, legSub: 1, torso: 12, head: 12, leg: 8, tail: 8, ear: 8, small: 8, nSmall: 5, part: 9, nPart: 6, face: 10, nFace: 6, stride: 3 },
  high: { sub: 3, torsoSub: 2, coatSub: 2, legSub: 2, torso: 22, head: 28, leg: 12, tail: 14, ear: 12, small: 11, nSmall: 7, part: 14, nPart: 8, face: 24, nFace: 11, stride: 7 },
}

/**
 * The collar: where her head meets her body, the band runs round her neck at an angle. Her neck
 * there is deeper behind than in front and narrow at the sides, so the band's middle sits a little
 * back (`back`, against the band's "front" direction) and it hugs her all round instead of
 * floating in front of her chest and out at her sides (Hanna, 9 December 2026).
 */
const COLLAR = { c: v3(0, 0.272, 0.118), n: v3(0, 0.86, 0.5).normalize(), back: 0.018, front: 0.092, side: 0.072 }
/** The collar band's middle: `COLLAR.c` moved back by `COLLAR.back`. */
const collarCentre = () => COLLAR.c.clone().addScaledVector(v3(0, -COLLAR.n.z, COLLAR.n.y), -COLLAR.back)

interface Built { b: Builder; eye: [V3, V3]; eyeR: number; charm: V3 }

function buildShape(d: Detail): Built {
  const b = new Builder()
  const fwd = v3(0, 0, 1)
  const up = v3(0, 1, 0)
  // ---- body, chest ruff, haunches ----
  const { zc, L, y: by } = BODY
  b.loft(torsoRings(), d.torso, d.torsoSub, v3(0, by - 0.012, zc - L), v3(0, by + 0.012, zc + L))
  // the fluffy cream chest: a big soft ruff under the chin and a smaller tuft below it
  const ruffAxis = v3(0, -0.45, 0.9).normalize()
  const ruffUp = v3(0, 0.9, 0.45).normalize()
  b.ellipsoid(v3(0, 0.235, 0.118), ruffAxis, ruffUp, 0.084, 0.082, 0.05, d.nPart, d.part, wt('chest', 0.7, 'neck', 0.3), () => F)
  b.ellipsoid(v3(0, 0.17, 0.122), ruffAxis, ruffUp, 0.06, 0.05, 0.04, d.nSmall, d.small, wt('chest', 1), () => F)
  for (const s of [1, -1] as const) {
    const thigh = s > 0 ? 'thighL' : 'thighR'
    // the round felt haunch over each hind leg
    b.ellipsoid(v3(0.072 * s, 0.17, -0.12), fwd, up, 0.05, 0.072, 0.074, d.nPart, d.part, wt(thigh, 0.8, 'hips', 0.2), (k) => (k < d.nPart / 2 ? C : C))
  }
  // ---- legs: stubby tubes with round paws ----
  for (const s of [1, -1] as const) {
    const L1 = s > 0 ? 'L' : 'R'
    const arm = `arm${L1}` as BoneName
    const fore = `fore${L1}` as BoneName
    const paw = `paw${L1}` as BoneName
    const x = 0.062 * s
    b.loft(legRings(x, [
      [0.2, 0.07, wt('chest', 0.55, arm, 0.45)],
      [0.14, 0.072, wt(arm, 1)],
      [0.095, 0.073, wt(arm, 0.5, fore, 0.5)],
      [0.06, 0.074, wt(fore, 1)],
      [0.032, 0.076, wt(fore, 0.5, paw, 0.5)],
    ], 0.034), d.leg, d.legSub)
    const pawAtF = b.mud.length
    b.ellipsoid(v3(x, 0.022, 0.088), fwd, up, 0.041, 0.024, 0.049, d.nSmall, d.small, wt(paw, 1), () => F)
    b.mud.fill(1, pawAtF) // muddy paws on rainy walks
    const thigh = `thigh${L1}` as BoneName
    const shin = `shin${L1}` as BoneName
    const meta = `meta${L1}` as BoneName
    const foot = `foot${L1}` as BoneName
    const hx = 0.07 * s
    b.loft(legRings(hx, [
      [0.17, -0.125, wt('hips', 0.4, thigh, 0.6)],
      [0.125, -0.128, wt(thigh, 1)],
      [0.09, -0.132, wt(thigh, 0.5, shin, 0.5)],
      [0.06, -0.135, wt(shin, 0.5, meta, 0.5)],
      [0.032, -0.132, wt(meta, 0.5, foot, 0.5)],
    ], 0.035), d.leg, d.legSub)
    const pawAtH = b.mud.length
    b.ellipsoid(v3(hx, 0.022, -0.115), fwd, up, 0.042, 0.024, 0.05, d.nSmall, d.small, wt(foot, 1), () => F)
    b.mud.fill(1, pawAtH) // muddy paws on rainy walks
  }
  // ---- tail ----
  b.loft(tailRings(), d.tail, d.sub, null, v3(0, 0.292, -0.385), undefined, F)
  // ---- head ----
  const head = wt('head', 1)
  const H = HEAD
  b.loft(headRings(), d.head, d.sub, v3(0, H.c.y, H.c.z - H.rz), v3(0, H.c.y, H.c.z + H.rz))
  // the cream lower face, nearly as wide as the head, bulging forward a little
  // (5 December 2026: its lower edge sits up inside the head's ball, so her jaw line under the
  // muzzle is one soft curve and not a double chin)
  b.ellipsoid(v3(0, 0.345, 0.205), fwd, up, 0.142, 0.066, 0.104, d.nFace, d.face, head, () => F)
  // the short rounded muzzle
  b.ellipsoid(v3(0, 0.347, 0.288), fwd, up, 0.056, 0.042, 0.047, d.nSmall, d.small, head, () => F)
  // the mouth inside (seen when she opens it), and her chin and tongue on the jaw: the chin a
  // small tucked-in bump inside the muzzle's outline, so it only shows when she opens her mouth
  b.ellipsoid(v3(0, 0.322, 0.29), fwd, up, 0.03, 0.011, 0.026, 3, d.small, head, () => ROLE.mouth)
  b.ellipsoid(v3(0, 0.322, 0.278), fwd, up, 0.032, 0.014, 0.03, d.nSmall, d.small, wt('jaw', 1), () => F)
  b.ellipsoid(v3(0, 0.322, 0.294), fwd, up, 0.017, 0.006, 0.02, 3, d.small - 2, wt('jaw', 1), () => ROLE.pink)
  // the tiny smile: a stitched "w" under the nose, two little arcs from a short line down
  const stitch = (pts: V3[]) => {
    const rings: Ring[] = pts.map((p) => ({ c: p, a: v3(0, 0.0032, 0), b: v3(0, 0, 0.0032), w: head, top: ROLE.mouth, bot: ROLE.mouth, mud: 0, mudBot: 0 }))
    b.loft(rings, d.small > 8 ? 4 : 3, 1)
  }
  // on the muzzle's front surface: its z for a point (x, y)
  const onMuzzle = (x: number, y: number) => {
    const q = 1 - (x / 0.056) ** 2 - ((y - 0.347) / 0.042) ** 2
    return v3(x, y, 0.288 + 0.047 * Math.sqrt(Math.max(0, q)) + 0.0012)
  }
  stitch([onMuzzle(0, 0.345), onMuzzle(0, 0.336), onMuzzle(0, 0.331)])
  for (const s of [1, -1] as const) {
    const arc: V3[] = []
    for (let i = 0; i <= 4; i++) {
      const a = Math.PI * (i / 4)
      arc.push(onMuzzle(s * (0.0115 - 0.0115 * Math.cos(a)), 0.331 - 0.0085 * Math.sin(a) + 0.003 * (i / 4)))
    }
    stitch(arc)
  }
  // soft floppy rounded drop ears, warmer than her coat, hanging close at the sides of her head;
  // a little thicker than a disc and cupped round the head, so they read as felt ears from any side
  for (const s of [1, -1] as const) {
    const ear = wt(s > 0 ? 'earL' : 'earR', 1)
    const eUp = v3(-0.3 * s, 1, 0).normalize()
    b.ellipsoid(v3(0.162 * s, 0.372, 0.13), v3(0, 0, 1), eUp, 0.034, 0.097, 0.062, d.nPart, d.ear, ear, () => ROLE.ear)
  }
  // ---- the glossy bits: nose and eyes ----
  b.gloss = 1
  b.ellipsoid(v3(0, 0.364, 0.33), v3(0, 0.25, 0.97).normalize(), v3(0, 0.97, -0.25).normalize(), 0.024, 0.017, 0.016, d.nSmall, d.small, head, () => ROLE.nose)
  const eyes: V3[] = []
  const r = 0.035
  for (const s of [1, -1] as const) {
    const ex = 0.074 * s
    const ey = 0.408
    const q = Math.sqrt(Math.max(0, 1 - (ex / H.rx) ** 2 - ((ey - H.c.y) / H.ry) ** 2))
    const surf = v3(ex, ey, H.c.z + H.rz * q)
    const n = v3(ex / H.rx ** 2, (ey - H.c.y) / H.ry ** 2, (surf.z - H.c.z) / H.rz ** 2).normalize()
    // looking forward a little more than the surface faces, so the eyes read from the front
    n.lerp(fwd, 0.35).normalize()
    const centre = surf.clone().addScaledVector(n, -r * 0.22)
    eyes.push(centre)
    const eUp = v3(0, 1, 0).addScaledVector(n, -n.y).normalize()
    const w = wt(s > 0 ? 'eyeL' : 'eyeR', 1)
    b.ellipsoid(centre, n, eUp, r, r * 1.06, r * 0.7, d.nFace, d.face, w, () => ROLE.eye)
    const side = eUp.clone().cross(n).normalize()
    // the highlight: up and toward the nose, just proud of the bead
    const glint = centre.clone().addScaledVector(n, r * 0.62).addScaledVector(eUp, r * 0.4).addScaledVector(side, -s * r * 0.3)
    b.ellipsoid(glint, n, eUp, r * 0.3, r * 0.3, r * 0.14, Math.max(3, d.nSmall - 2), d.small, w, () => ROLE.white)
  }
  b.gloss = 0
  // ---- the collar ----
  const { n } = COLLAR
  const c = collarCentre()
  const front = v3(0, -n.z, n.y)
  const band: Ring[] = []
  for (const [o, k] of [[-0.009, 1], [0, 1.04], [0.009, 1]] as const) {
    band.push({ c: c.clone().addScaledVector(n, o), a: front.clone().multiplyScalar(COLLAR.front * k), b: v3(COLLAR.side * k, 0, 0), w: wt('neck', 0.7, 'chest', 0.3), top: ROLE.collar, bot: ROLE.collar, mud: 0, mudBot: 0 })
  }
  b.loft(band, d.torso, 1)
  // the charm (and a bandana or bow tie in its place) hangs just in front of the band, on her fluffy chest
  const charm = c.clone().addScaledVector(front, COLLAR.front * 1.06 + 0.014)
  return { b, eye: [eyes[0], eyes[1]], eyeR: r, charm }
}

/**
 * Her coat (the raincoat or the Christmas sweater, 3 December 2026): a shell lofted a little
 * outside her body from the hips to the base of her neck, skinned to the same bones so it moves
 * with every pose. Colours are set per vertex by ring (`ring`), so one mesh serves both coats.
 */
function buildCoat(d: Detail): { b: Builder; ring: number[]; rings: number; body: number; collar: number } {
  const b = new Builder()
  // a proper little coat (Hanna, 5 December 2026): from her hips over her back and chest, then up
  // her chest to a turned-up collar just under her own collar, so it reads as a coat, not a band
  const us = [-0.8, -0.55, -0.25, 0.05, 0.35, 0.62]
  const src = us.map((u, i) => bodyRing(u, 1.16 + (i === 0 ? 0.03 : 0)))
  const { n } = COLLAR
  const c = collarCentre()
  const front = v3(0, -n.z, n.y)
  const neck = wt('neck', 0.6, 'chest', 0.4)
  const neckRing = (o: number, k: number, w: W): Ring => ({
    c: c.clone().addScaledVector(n, o),
    // the ring's "top" is the back of her neck, as on the body's rings
    a: front.clone().multiplyScalar(-COLLAR.front * k),
    b: v3(COLLAR.side * k, 0, 0),
    w, top: 0, bot: 0, mud: 0, mudBot: 0,
  })
  // the shoulders, between the chest and the collar
  const chest = bodyRing(0.85, 1.16)
  const collarIn = neckRing(-0.034, 1.2, neck)
  src.push({ ...chest, c: chest.c.clone().lerp(collarIn.c, 0.45), a: chest.a.clone().lerp(collarIn.a, 0.45).multiplyScalar(1.04), b: chest.b.clone().lerp(collarIn.b, 0.45).multiplyScalar(1.06), w: wt('chest', 0.8, 'neck', 0.2) })
  src.push(collarIn)
  // the turned-up collar: out a little, then up to just under her own collar
  src.push(neckRing(-0.022, 1.27, neck))
  src.push(neckRing(-0.012, 1.17, neck))
  const radial = Math.max(10, d.torso - 2)
  b.loft(src, radial, d.coatSub)
  const rings = b.pos.length / 3 / radial
  const ring = Array.from({ length: b.pos.length / 3 }, (_, i) => Math.floor(i / radial))
  // refined ring indices: the end of the body part, and where the turned-up collar starts
  return { b, ring, rings, body: (us.length - 1) * d.coatSub, collar: (src.length - 3) * d.coatSub + 1 }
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
      S(`arm${L}`, (-0.42 * x - 0.3 * lift) * amp)
      S(`fore${L}`, (-1.1 * lift + 0.12 * push) * amp)
      S(`paw${L}`, (1.25 * lift - 0.25 * push) * amp)
    } else {
      // the hind leg drives back further than it reaches, bending at stifle and hock in the air
      S(`thigh${L}`, (-0.36 * x + 0.06 - 0.4 * lift) * amp)
      S(`shin${L}`, (1.4 * lift + 0.1 * push) * amp)
      S(`meta${L}`, (-0.9 * lift - 0.12 * push) * amp)
      S(`foot${L}`, 0.3 * lift * amp)
    }
  }
  const lead = 0.25
  leg('L', true, p)
  leg('R', false, p + lead)
  leg('R', true, p + Math.PI)
  leg('L', false, p + Math.PI + lead)
}

/** How she carries her fluffy tail at rest: out from the croup and curling softly up, like a plush toy's. */
function tailCarry(S: Setter, lift = 0) {
  S('tail1', 0.12 + lift * 0.5)
  S('tail2', 0.22)
  S('tail3', 0.24)
  S('tail4', 0.18)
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

/**
 * Lying down, felt-toy style: her stubby front legs stretched out flat in front, her hind legs
 * tucked forward along her sides, so her round tummy rests on the floor.
 */
export const LIE_TUCK = { arm: 0.5, fore: -0.8, paw: 0.3, turn: -1.3 }
/** Lying awake: what each leg turns further (about x and z), so hips, chest and all four paws come down together (T-0314). */
const LIE_EASE: ReadonlyArray<readonly [BoneName, number, number]> = [
  ['thighL', 0.21, -0.05], ['shinL', -0.16, -0.15], ['metaL', -0.2, 0], ['footL', -0.03, 0.13],
  ['thighR', -0.14, 0.28], ['shinR', -0.16, 0.02], ['metaR', -0.1, 0.04], ['footR', 0.1, -0.18],
  ['armL', 0, 0.27], ['foreL', 0.22, -0.04], ['pawL', 0.1, 0.11],
  ['armR', 0, 0.18], ['foreR', 0.27, 0.22], ['pawR', -0.15, 0],
]

function lieBase(S: Setter, both: Both) {
  both('arm', -1.3)
  both('fore', -0.2)
  both('paw', 1.45)
  both('thigh', -1.3, 0, 0.18)
  both('shin', 0.25)
  both('foot', 1.0)
  S('tail1', -0.25)
}

/**
 * Peekaboo's ear turn (left ear; the right one mirrors it): the turn that swings her hanging ear
 * from its rest forward and in, so it lies over her eye with its flat side to the front, a little
 * off the face. Her ears are stretched a little longer for it (`PEEK_EAR_LONG`, in `apply`).
 */
const PEEK_EAR_LONG = 0.45
const PEEK_EAR = (() => {
  const pivot = v3(REST.earL[1], REST.earL[2], REST.earL[3])
  const hang = v3(0.162, 0.372, 0.13).sub(pivot).normalize()
  const flat0 = v3(1, 0, 0).addScaledVector(hang, -hang.x).normalize()
  const eye = v3(0.074, 0.408, 0.27)
  const over = eye.clone().add(v3(0.45, 0.1, 0.89).normalize().multiplyScalar(0.05)).sub(pivot).normalize()
  const flat1 = v3(0.25, 0.1, 1).normalize()
  flat1.addScaledVector(over, -flat1.dot(over)).normalize()
  const basis = (a: V3, b: V3) => new THREE.Matrix4().makeBasis(a, b, a.clone().cross(b))
  const m = basis(over, flat1).multiply(basis(hang, flat0).transpose())
  const e = new THREE.Euler().setFromRotationMatrix(m, 'XYZ')
  return { x: e.x, y: e.y, z: e.z }
})()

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
      S('neck', 0.09 * bob)
      S('head', -0.045 * bob)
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
      S('hips', 0, 0.1, 0.22)
      S('spine', 0, -0.05, -0.12)
      S('chest', 0, -0.05, -0.08)
      S('thighL', 0.1, 0, 0.25)
      S('thighR', 0.15, 0, 0.12)
      S('tail1', -0.1, 0.45, 0)
      S('tail2', 0, 0.3, 0)
      // (5 December 2026) her front paws drawn in a little and her body turned a touch across her
      // basket, her face still to the room, so her paws stay on the cushion and not over the rim
      both('arm', LIE_TUCK.arm)
      both('fore', LIE_TUCK.fore)
      both('paw', LIE_TUCK.paw)
      S('root', 0, LIE_TUCK.turn, 0)
      S('neck', 0, -LIE_TUCK.turn * 0.6, 0)
      S('head', 0, -LIE_TUCK.turn * 0.4, 0)
      // (T-0314) legs eased out until her tummy and front paws lie on the cushion too: one hind foot pointed
      // down and held all of her 5 cm above it
      for (const [bone, x, z] of LIE_EASE) S(bone, x, 0, z)
      break
    case 'peekaboo':
      // her stubby legs can't reach her eyes, so she pulls her floppy ears over them, her chin
      // low and her front paws drawn in together under it (Hanna, 5 December 2026)
      lieBase(S, both)
      S('neck', 0.35)
      S('head', 0.05)
      both('arm', 0.15, 0, -0.18)
      S('earL', PEEK_EAR.x, PEEK_EAR.y, PEEK_EAR.z)
      S('earR', PEEK_EAR.x, -PEEK_EAR.y, -PEEK_EAR.z)
      break
    case 'sleep':
      lieBase(S, both)
      // curled up in her basket, turned across it (it is wider than deep) with her head to her
      // right, curling round to her left so her face shows in the room: her big head laid on its
      // cheek on her front paws, and her fluffy tail curled round along her side (5 December 2026:
      // curled tighter and turned across, so she fits her basket)
      S('root', 0, -1.25, 0)
      S('hips', 0, -0.75, 0)
      S('spine', 0, 0.5, 0)
      S('chest', 0, 0.5, 0)
      S('neck', 0.95, 0.45, 0)
      S('head', -0.45, 0.3, -0.55)
      both('arm', 0.35)
      S('tail1', -0.3, -1.15, 0)
      S('tail2', 0, -0.95, 0)
      S('tail3', 0, -0.85, 0)
      S('tail4', 0, -0.5, 0)
      break
    case 'belly':
      // on her back, rolled a little to her right, paws curled up; her head lies on its cheek
      // with her face turned to the room (not upside down), her ears splayed on the floor
      S('root', 0, 0, Math.PI * 0.86)
      S('spine', 0, 0.1, 0)
      S('chest', 0, 0.1, 0)
      both('arm', -0.5, 0, 0.3)
      both('fore', -1.3)
      both('paw', 1.3)
      both('thigh', -0.5, 0, 0.45)
      both('shin', 1.3)
      both('meta', -0.7)
      S('neck', 0.35, 0, 0)
      S('head', 0.1, 0, -1.1)
      S('earL', 0, 0, 0.6)
      S('earR', 0, 0, -0.45)
      S('tail1', -0.2, 0.2, 0)
      break
    case 'playDead':
      // flat on her right side, her head on its cheek in line with her body; the upper ear lies
      // close against her head instead of standing off it like a disc
      S('root', 0, 0, Math.PI / 2)
      S('spine', 0.06)
      S('neck', 0.15, -0.05, 0)
      S('head', 0.05, 0, 0)
      S('earL', 0.15, 0, -0.38)
      S('earR', 0, 0, -0.15)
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
  const { b, eye, eyeR: er, charm } = buildShape(d)
  // the felt toy is drawn a little large; she is shrunk to about her old size in the room
  for (let i = 0; i < b.pos.length; i++) b.pos[i] *= FELT_SCALE
  for (const p of [eye[0], eye[1], charm]) p.multiplyScalar(FELT_SCALE)
  const eyeR = er * FELT_SCALE
  const nv = b.pos.length / 3

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3))
  const colour = new THREE.Float32BufferAttribute(new Float32Array(nv * 3), 3)
  geo.setAttribute('color', colour)
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(b.si, 4))
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(b.sw, 4))
  geo.setAttribute('gloss', new THREE.Float32BufferAttribute(b.gl, 1))
  geo.setIndex(b.idx)
  geo.computeVertexNormals()

  // bones
  const rest: V3[] = BONES.map((n) => v3(REST[n][1], REST[n][2], REST[n][3]).multiplyScalar(FELT_SCALE))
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

  // soft matte felt with a pale sheen at the edges, like the felt creatures' (`../creatures/model.ts`)
  const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, metalness: 0, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color('#fbf7f2') })
  // her eyes and nose are glossy beads in the same mesh (one draw call): the felt reads a
  // per-vertex `gloss` that lowers its roughness and takes away the sheen there.
  // Light felt keeps its white (Hanna, 5 December 2026: "she looks beige"): the room's warm light
  // turned her white-gold coat beige, so the very light colours glow a little of their own colour,
  // a touch cooler than the room's light; a darker coat from the picker is left as it is.
  material.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', 'attribute float gloss;\nvarying float vGloss;\n#include <common>')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss = gloss;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', 'varying float vGloss;\n#include <common>')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.18, vGloss);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.sheenColor *= 1.0 - vGloss;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float dogLight = smoothstep( ${LIGHT_FELT.from.toFixed(2)}, ${LIGHT_FELT.to.toFixed(2)}, dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) );
totalEmissiveRadiance += diffuseColor.rgb * vec3( 0.94, 1.0, 1.1 ) * ( ${LIGHT_FELT.lift.toFixed(2)} * dogLight * ( 1.0 - vGloss ) );`,
      )
  }
  material.customProgramCacheKey = () => 'dog-felt-gloss-light'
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
  const tagGeo = new THREE.CylinderGeometry(0.016 * FELT_SCALE, 0.016 * FELT_SCALE, 0.004, quality === 'low' ? 10 : 16)
  tagGeo.rotateX(Math.PI / 2)
  const tagMat = new THREE.MeshStandardMaterial({ color: '#efe9f8', roughness: 0.35, metalness: 0.45 })
  const heartGeo = heartGeometry()
  const heartMat = new THREE.MeshStandardMaterial({ color: '#e2b53c', roughness: 0.3, metalness: 0.6, emissive: '#5a3f08', emissiveIntensity: 0.35 })
  const tag = new THREE.Mesh(tagGeo, tagMat)
  tag.name = 'dog-tag'
  const heart = new THREE.Mesh(heartGeo, heartMat)
  heart.name = 'dog-heart'
  heart.scale.setScalar(1.3)
  const charmAt = charm.clone().sub(rest[BI.neck]).add(v3(0, -0.016, 0.006))
  tag.position.copy(charmAt)
  heart.position.copy(charmAt)
  bones[BI.neck].add(tag, heart)

  // a little black bow tie on her concert days (Hanna, 5 December 2026): two soft wings and a knot
  // on the collar in the charm's place; its own small mesh, no body change, hidden until worn
  const bowParts: THREE.BufferGeometry[] = []
  const bowSeg = quality === 'low' ? 6 : 12
  const bowRings = quality === 'low' ? 4 : 6
  for (const s of [-1, 1]) bowParts.push(new THREE.SphereGeometry(0.011, bowSeg, bowRings).scale(1.25, 0.85, 0.45).rotateZ(s * 0.18).translate(s * 0.012, 0, 0))
  bowParts.push(new THREE.SphereGeometry(0.0055, bowSeg, bowRings).scale(1, 1.1, 0.8).translate(0, 0, 0.002))
  for (const p of bowParts) for (const name of Object.keys(p.attributes)) if (name !== 'position' && name !== 'normal') p.deleteAttribute(name)
  const bowGeo = mergeGeometries(bowParts.map((p) => (p.index ? p.toNonIndexed() : p)), false)!
  for (const p of bowParts) p.dispose()
  const bowMat = new THREE.MeshStandardMaterial({ color: '#26212b', roughness: 0.45 })
  const bowTie = new THREE.Mesh(bowGeo, bowMat)
  bowTie.name = 'dog-bow-tie'
  // sized for the felt toy's round neck, sitting on the collar's front and facing the way it does
  bowTie.position.copy(charm).sub(rest[BI.neck]).add(v3(0, 0.006, 0.008))
  bowTie.rotation.x = 0.5
  bowTie.scale.setScalar(1.7)
  bowTie.castShadow = true
  bowTie.visible = false
  bones[BI.neck].add(bowTie)

  // holiday sunglasses (30 November 2026): two dark round lenses and a bridge, on the head, hidden until a holiday
  const glasses = new THREE.Group()
  glasses.name = 'dog-sunglasses'
  const lensR = eyeR * 1.35
  const lensGeo = new THREE.CylinderGeometry(lensR, lensR, 0.004, quality === 'low' ? 12 : 20)
  lensGeo.rotateX(Math.PI / 2)
  const lensMat = new THREE.MeshStandardMaterial({ color: '#1f1b24', roughness: 0.15, metalness: 0.4 })
  const frameMat = new THREE.MeshStandardMaterial({ color: '#e98fa6', roughness: 0.45 })
  const headAt = rest[BI.head]
  for (const e of [eye[0], eye[1]]) {
    const lens = new THREE.Mesh(lensGeo, lensMat)
    lens.position.copy(e).sub(headAt).add(v3(0, 0.002, 0.024))
    glasses.add(lens)
  }
  const gap = Math.abs(eye[0].x - eye[1].x) - lensR * 2
  const bridgeGeo = new THREE.BoxGeometry(Math.max(0.004, gap + 0.004), 0.004, 0.004)
  const bridge = new THREE.Mesh(bridgeGeo, frameMat)
  bridge.position.copy(eye[0]).add(eye[1]).multiplyScalar(0.5).sub(headAt).add(v3(0, 0.008, 0.03))
  glasses.add(bridge)
  glasses.visible = false
  bones[BI.head].add(glasses)

  // a little Piet cap on 5 December (Hanna, 5 December 2026): a soft beret tipped to one side with
  // a feather, on her head between her ears; hidden until worn. Its own small mesh, no body change.
  const capParts: THREE.BufferGeometry[] = []
  const capSeg = quality === 'low' ? 8 : 16
  const capRings = quality === 'low' ? 5 : 8
  const capColour = (g: THREE.BufferGeometry, hex: string) => {
    const c = new THREE.Color(hex)
    const n = g.getAttribute('position').count
    const a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(a, 3))
    return g.index ? g.toNonIndexed() : g
  }
  capParts.push(capColour(new THREE.SphereGeometry(0.034, capSeg, capRings).scale(1, 0.34, 1).rotateZ(-0.22), '#7b5ea7'))
  capParts.push(capColour(new THREE.CylinderGeometry(0.03, 0.031, 0.007, capSeg).translate(0, -0.006, 0), '#f5d76e'))
  capParts.push(capColour(new THREE.ConeGeometry(0.006, 0.06, 6).rotateZ(0.75).rotateX(-0.25).translate(-0.03, 0.02, -0.006), '#fffaf0'))
  for (const p of capParts) for (const name of Object.keys(p.attributes)) if (name !== 'position' && name !== 'color') p.deleteAttribute(name)
  const capGeo = mergeGeometries(capParts, false)!
  for (const p of capParts) p.dispose()
  capGeo.computeVertexNormals()
  const pietCap = new THREE.Mesh(capGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }))
  pietCap.name = 'dog-piet-cap'
  // on the felt toy's big round head: on its crown, between the ears, sized to the head
  pietCap.position.set(0.016, HEAD.c.y + HEAD.ry + 0.002, HEAD.c.z - 0.012).multiplyScalar(FELT_SCALE).sub(headAt)
  pietCap.rotation.x = -0.18
  pietCap.rotation.z = -0.12
  pietCap.scale.setScalar(2.5)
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
  // sized for her round felt neck
  bandana.scale.setScalar(1.55 * FELT_SCALE)
  bandana.visible = false
  bones[BI.neck].add(bandana)
  const coatShape = buildCoat(d)
  for (let i = 0; i < coatShape.b.pos.length; i++) coatShape.b.pos[i] *= FELT_SCALE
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
  mouth.position.set(0, 0.012, 0.07).multiplyScalar(FELT_SCALE)
  bones[BI.jaw].add(mouth)
  const top = new THREE.Object3D()
  top.name = 'dog-top'
  root.add(top)

  // ---- colours ----
  const pal = Array.from({ length: 12 }, () => new THREE.Color())
  const mud = new THREE.Color(MUD)
  const apricot = new THREE.Color('#e4b07a')
  const darkRim = new THREE.Color('#2a1f1a')
  const hsl = { h: 0, s: 0, l: 0 }
  function setLook(l: DogLook = {}) {
    const c = { ...DOG_DEFAULT_COLOURS, ...(l.colours ?? {}) }
    pal[ROLE.coat].set(c.coat)
    pal[ROLE.coat].getHSL(hsl)
    // her saddle, the top of her head and her tail: a soft gold over the white-gold, so she reads
    // as a light golden and not as white; on a very light coat a clearer gold (5 December 2026)
    const pale = smooth(hsl.l, 0.75, 0.9)
    pal[ROLE.gold].setHSL(hsl.h, Math.min(1, hsl.s + 0.16 + 0.3 * pale), Math.max(0, hsl.l - 0.035 - 0.09 * pale))
    // ears: a warmer golden apricot than the body
    pal[ROLE.ear].set(c.coat).lerp(apricot, 0.55 + 0.17 * pale)
    pal[ROLE.feather].set(c.feather)
    // the small rounded nose button: her nose colour, a good deal deeper
    pal[ROLE.nose].set(c.nose).multiplyScalar(0.5)
    pal[ROLE.noseEdge].set(c.nose).multiplyScalar(0.42)
    pal[ROLE.rim].set(c.nose).lerp(darkRim, 0.85)
    // big glossy black bead eyes
    pal[ROLE.eye].set('#17110f')
    // a bandana takes the charm's place (and colours the collar); a coat goes over her back
    const o = l.outfit ?? {}
    // the bow tie and the Piet cap each take the bandana's place, so a coat, a cloth and a hat never
    // add up past the phone's 8 draw calls (5 December 2026)
    const neckCloth = o.bowTie || o.pietCap ? undefined : o.darts ? DARTS_BANDANA.colour : o.bandana
    pal[ROLE.collar].set(neckCloth ?? l.scarf ?? '#c8b1ee')
    pal[ROLE.pink].set('#ee9aa8')
    pal[ROLE.white].set('#ffffff')
    pal[ROLE.mouth].set(c.nose).multiplyScalar(0.55) // the stitched smile and the mouth inside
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
    material.roughness = l.shiny ? 0.42 : 1
    material.metalness = l.shiny ? 0.06 : 0
    bandana.visible = !!neckCloth
    // the cap day keeps her collar plain too: the cap is the day's one extra (phone budget)
    heart.visible = !neckCloth && !o.pietCap && l.bestFriend === true
    tag.visible = !neckCloth && !heart.visible && !o.bowTie && !o.pietCap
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
      const { body, collar } = coatShape
      const ca = coatColour.array as Float32Array
      coatShape.ring.forEach((r, i) => {
        // the back hem and the turned-up collar
        const hem = r === 0 || r >= collar
        // the sweater: mint cuffs and two white knitted stripes; the raincoat: deeper yellow hems
        const band = sweater && !hem && (Math.abs(r / body - 0.35) < 0.05 || Math.abs(r / body - 0.65) < 0.05)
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
  const skip = new Set<number>([BI.tail2, BI.tail3, BI.tail4])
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
    // breathing: her middle swells a little and settles, slower when she sleeps
    const br = clamp01(f.breathe ?? 0)
    const asleep = share(f, mix, 'sleep')
    const swell = br * (0.5 + 0.5 * Math.sin(t * (2.4 - 0.9 * asleep)))
    scale[BI.breath].set(1 + 0.045 * swell, 1 + 0.06 * swell, 1 + 0.015 * swell)
    scale[BI.eyeL].y = scale[BI.eyeR].y = 1 - 0.86 * closed
    // peekaboo: her ears drawn a little longer, to reach over her eyes
    scale[BI.earL].y = scale[BI.earR].y = 1 + PEEK_EAR_LONG * share(f, mix, 'peekaboo')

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
