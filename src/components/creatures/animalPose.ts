import * as THREE from 'three'
import type { SpeciesId } from '#/lib/creatures/species'
import { STAGE_SCALE } from './model'
import type { CreatureStage } from './model'
import { FOX_SIT_TILT } from './models/red-fox'
import { CAPYBARA_SIT_TILT } from './models/capybara'
import { RED_PANDA_SIT_TILT } from './models/red-panda'
import { KOALA_SIT_TILT } from './models/koala'

/**
 * Natural poses for the four-legged animals of T-0148 (Design §3.3, §4.3, §5; D-0114): a sit
 * (the pose the model is built in), a walk with its own gait, a sleep, and small idle motions
 * while sitting (the fox's tail swish and ear twitch, the capybara's slow blink and ear flick).
 *
 * A pose only moves the parts the model already has (body, head, the four legs, the tail, the
 * one ear that moves), so it never costs a draw call or a triangle (Design §7). Outfits sit on
 * anchors inside the body and the head, so they follow. Every other species has no entry here
 * and keeps the generic animation of the scene that draws it.
 */

export type AnimalPose = 'sit' | 'walk' | 'sleep'
export const ANIMAL_POSES: readonly AnimalPose[] = ['sit', 'walk', 'sleep']

type V3 = [number, number, number]

/** The parts a pose moves (all on the root, except `part:ear`, which sits in the head). */
export const POSED_PARTS = ['part:body', 'part:head', 'part:armL', 'part:armR', 'part:legBL', 'part:legBR', 'part:tail', 'part:ear'] as const
type PosedPart = (typeof POSED_PARTS)[number]

interface PartPose {
  /**
   * Where the part's pivot goes, from the body's pivot, in grown-up units; with `carry` it is
   * added to the sit offset turned with the body (so a part attached to the body follows it).
   */
  at?: V3
  carry?: boolean
  /** its rotation (radians, XYZ); without it, the sit rotation */
  r?: V3
}

interface PoseDef {
  /** the body: lifted from the sit (grown-up units) and turned */
  body: { lift: V3; r: V3 }
  /** the neck anchor's extra turn (radians about x), so a neck piece keeps wrapping the neck when the body levels */
  neck?: number
  /** and its shift (body units, grown-up), toward where the head meets the chest in this pose */
  neckAt?: V3
  parts: Partial<Record<Exclude<PosedPart, 'part:body'>, PartPose>>
}

interface GaitDef {
  /** `trot`: diagonal legs together (fox); `plod`: one leg at a time, back left first (capybara) */
  kind: 'trot' | 'plod'
  /** strides a second */
  hz: number
  /** how far a leg swings (radians) */
  swing: number
  /** the body's bounce per step (model units) */
  bounce: number
  /** the body's side-to-side sway (radians) */
  sway: number
  /** the tail's slow sway while walking (radians) */
  tailSway: number
}

interface IdleDef {
  /** tail swish, computer only: every `every` seconds, for `secs` */
  tail?: { every: [number, number]; secs: number }
  /** one ear, `angle` back, for `secs`; never more often than every 8 s on a phone (Design §5) */
  ear: { every: [number, number]; secs: number; angle: number }
  /** the slow blink that replaces the quick one: close, hold, open (seconds), every `every` */
  slowBlink?: { every: [number, number]; close: number; hold: number; open: number }
}

export interface AnimalSpec {
  walk: PoseDef
  sleep: PoseDef
  gait: GaitDef
  idle: IdleDef
}

/** Phone: an ear moves at most once every 8 s (Design §5, Done when 7). */
export const PHONE_EAR_GAP = 8

export const ANIMAL_SPECS: Partial<Record<SpeciesId, AnimalSpec>> = {
  'red-fox': {
    // a light trot: body level, head forward and a little raised, tail held out behind
    walk: {
      body: { lift: [0, 0.17, -0.06], r: [FOX_SIT_TILT, 0, 0] },
      neck: -0.5,
      neckAt: [0, 0.03, -0.06],
      parts: {
        'part:head': { carry: true, at: [0, 0.13, -0.02], r: [0.15, 0, 0] },
        'part:armL': { carry: true, at: [0, 0, 0], r: [0, 0, 0] },
        'part:armR': { carry: true, at: [0, 0, 0], r: [0, 0, 0] },
        'part:legBL': { at: [0.12, -0.02, 0.02], r: [0.05, 0, 0] },
        'part:legBR': { at: [-0.12, -0.02, 0.02], r: [0.05, 0, 0] },
        'part:tail': { at: [0, 0.05, -0.08], r: [-0.25, Math.PI + 0.1, 0] },
      },
    },
    // curled in a ball on its side-front, head on the paws, the tail over the nose
    sleep: {
      body: { lift: [0, -0.03, 0.02], r: [FOX_SIT_TILT, 0, 0.12] },
      neck: -0.4,
      parts: {
        // the head comes round to the +x side (the camera's side), chin on the floor, nose turned toward her
        'part:head': { at: [0.13, -0.15, 0.2], r: [0.15, 1.2, 0] },
        'part:armL': { at: [0.07, -0.03, 0.22], r: [-1.5, 0, 0] },
        'part:armR': { at: [-0.07, -0.03, 0.22], r: [-1.5, 0, 0] },
        'part:legBL': { at: [0.13, -0.08, 0.02], r: [-1.5, 0.2, 0] },
        'part:legBR': { at: [-0.13, -0.08, 0.02], r: [-1.5, -0.2, 0] },
        // the tail sweeps forward along the same side, its cream tip over the nose
        'part:tail': { at: [0.23, -0.05, -0.15], r: [0, 0.5, 0.1] },
      },
    },
    gait: { kind: 'trot', hz: 2.6, swing: 0.5, bounce: 0.02, sway: 0, tailSway: 0.18 },
    idle: {
      tail: { every: [5, 9], secs: 1.2 },
      ear: { every: [6, 10], secs: 0.3, angle: 0.55 },
    },
  },
  capybara: {
    // a slow, calm plod: body level, the head low and steady
    walk: {
      body: { lift: [0, 0.15, -0.06], r: [CAPYBARA_SIT_TILT, 0, 0] },
      neck: -0.5,
      neckAt: [0, 0.06, -0.04],
      parts: {
        'part:head': { carry: true, at: [0, 0.1, -0.02], r: [0.15, 0, 0] },
        'part:armL': { carry: true, at: [0, 0.05, -0.02], r: [0, 0, 0] },
        'part:armR': { carry: true, at: [0, 0.05, -0.02], r: [0, 0, 0] },
        'part:legBL': { at: [0.15, -0.1, 0.03], r: [0.02, 0, 0] },
        'part:legBR': { at: [-0.15, -0.1, 0.03], r: [0.02, 0, 0] },
      },
    },
    // lying flat on its belly, legs tucked under, chin down
    sleep: {
      body: { lift: [0, -0.02, -0.02], r: [CAPYBARA_SIT_TILT, 0, 0] },
      neck: -0.4,
      parts: {
        'part:head': { carry: true, at: [0, -0.16, 0.05], r: [0.3, 0, 0] },
        'part:armL': { carry: true, at: [0, 0.02, 0.04], r: [-1.5, 0, 0] },
        'part:armR': { carry: true, at: [0, 0.02, 0.04], r: [-1.5, 0, 0] },
        'part:legBL': { at: [0.16, -0.08, 0.04], r: [-1.5, 0, 0] },
        'part:legBR': { at: [-0.16, -0.08, 0.04], r: [-1.5, 0, 0] },
      },
    },
    gait: { kind: 'plod', hz: 1.1, swing: 0.32, bounce: 0.006, sway: 0.04, tailSway: 0 },
    idle: {
      ear: { every: [7, 12], secs: 0.25, angle: 0.6 },
      slowBlink: { every: [5, 8], close: 0.5, hold: 0.3, open: 0.5 },
    },
  },
  // Hanna, 29 November 2026: the red panda and the koala as real animals too, the same way
  'red-panda': {
    // an easy amble: body level, head forward, the ringed tail held out behind
    walk: {
      body: { lift: [0, 0.16, -0.06], r: [RED_PANDA_SIT_TILT, 0, 0] },
      neck: -0.5,
      neckAt: [0, 0.03, -0.06],
      parts: {
        'part:head': { carry: true, at: [0, 0.12, -0.02], r: [0.1, 0, 0] },
        'part:armL': { carry: true, at: [0, 0, 0], r: [0, 0, 0] },
        'part:armR': { carry: true, at: [0, 0, 0], r: [0, 0, 0] },
        'part:legBL': { at: [0.12, -0.02, 0.02], r: [0.05, 0, 0] },
        'part:legBR': { at: [-0.12, -0.02, 0.02], r: [0.05, 0, 0] },
        'part:tail': { at: [0, 0.06, -0.08], r: [-0.1, Math.PI + 0.1, 0] },
      },
    },
    // curled in a ball, head down on the paws, the bushy tail wrapped over its face
    sleep: {
      body: { lift: [0, -0.03, 0.02], r: [RED_PANDA_SIT_TILT, 0, 0.12] },
      neck: -0.4,
      parts: {
        'part:head': { at: [0.08, -0.15, 0.15], r: [0.15, 1.2, 0] },
        'part:armL': { at: [0.07, -0.03, 0.22], r: [-1.5, 0, 0] },
        'part:armR': { at: [-0.07, -0.03, 0.22], r: [-1.5, 0, 0] },
        'part:legBL': { at: [0.13, -0.08, 0.02], r: [-1.5, 0.2, 0] },
        'part:legBR': { at: [-0.13, -0.08, 0.02], r: [-1.5, -0.2, 0] },
        // the tail comes round outside the head and lies over the muzzle
        'part:tail': { at: [0.27, 0.0, -0.13], r: [-0.12, 0.3, 0.1] },
      },
    },
    gait: { kind: 'trot', hz: 2.1, swing: 0.42, bounce: 0.015, sway: 0.03, tailSway: 0.14 },
    idle: {
      tail: { every: [6, 10], secs: 1.4 },
      ear: { every: [6, 10], secs: 0.3, angle: 0.5 },
    },
  },
  koala: {
    // a slow plod on all fours: body level, the big head up
    walk: {
      body: { lift: [0, 0.08, -0.04], r: [KOALA_SIT_TILT, 0, 0] },
      neck: -0.5,
      neckAt: [0, 0.03, -0.04],
      parts: {
        'part:head': { carry: true, at: [0, 0.06, -0.04], r: [0.05, 0, 0] },
        // the long front legs reach forward a little, so it walks low and stocky, not on stilts
        'part:armL': { carry: true, at: [0, 0, 0], r: [-0.3, 0, 0] },
        'part:armR': { carry: true, at: [0, 0, 0], r: [-0.3, 0, 0] },
        'part:legBL': { at: [0.15, -0.02, 0.0], r: [0.05, 0, 0] },
        'part:legBR': { at: [-0.15, -0.02, 0.0], r: [0.05, 0, 0] },
      },
    },
    // curled forward hugging its knees, the head resting on them
    sleep: {
      body: { lift: [0, -0.04, 0], r: [0.55, 0, 0] },
      neck: -0.3,
      // under the bowed chin, on the front of the chest
      neckAt: [0, -0.1, 0.13],
      parts: {
        // its cheek on its knees, the head a little to one side
        'part:head': { carry: true, at: [0, -0.17, 0.03], r: [0.7, 0, 0.25] },
        'part:armL': { carry: true, at: [0, -0.03, 0], r: [-1.3, 0, -0.6] },
        'part:armR': { carry: true, at: [0, -0.03, 0], r: [-1.3, 0, 0.6] },
        'part:legBL': { at: [0.13, -0.08, 0.06], r: [-0.75, 0, 0.1] },
        'part:legBR': { at: [-0.13, -0.08, 0.06], r: [-0.75, 0, -0.1] },
      },
    },
    gait: { kind: 'plod', hz: 0.9, swing: 0.3, bounce: 0.008, sway: 0.05, tailSway: 0 },
    idle: {
      ear: { every: [7, 12], secs: 0.3, angle: 0.45 },
      slowBlink: { every: [5, 9], close: 0.6, hold: 0.4, open: 0.6 },
    },
  },
}

export const hasAnimalPoses = (species: SpeciesId): boolean => ANIMAL_SPECS[species] !== undefined

// ---- pure motion curves (tested) --------------------------------------------------------

/** A leg's swing in the gait (radians, + is back) at `phase` (radians of the stride). */
export function legSwing(gait: GaitDef, leg: 'part:armL' | 'part:armR' | 'part:legBL' | 'part:legBR', phase: number): number {
  // trot: front left with back right; plod: back left, front left, back right, front right
  const offset =
    gait.kind === 'trot'
      ? { 'part:armL': 0, 'part:legBR': 0, 'part:armR': Math.PI, 'part:legBL': Math.PI }[leg]
      : { 'part:legBL': 0, 'part:armL': Math.PI / 2, 'part:legBR': Math.PI, 'part:armR': (3 * Math.PI) / 2 }[leg]
  return gait.swing * Math.sin(phase - offset)
}

/** A bump from 0 up to 1 and back to 0 over `secs` (0 outside it). */
function bump(k: number, secs: number): number {
  return k >= 0 && k <= secs ? Math.sin((k / secs) * Math.PI) : 0
}

/** The tail swish `k` seconds after it started: tip up and to the side and back (radians). */
export function tailSwish(idle: IdleDef, k: number): { x: number; y: number } {
  if (!idle.tail) return { x: 0, y: 0 }
  const b = bump(k, idle.tail.secs)
  return { x: -0.25 * b, y: 0.45 * b }
}

/** The ear's turn back `k` seconds after a twitch or flick started (radians). */
export function earTwitch(idle: IdleDef, k: number): number {
  return idle.ear.angle * bump(k, idle.ear.secs)
}

/** How open the eyes are `k` seconds into a slow blink (1 open, 0.1 shut); 1 outside it. */
export function slowBlinkOpen(idle: IdleDef, k: number): number {
  const b = idle.slowBlink
  if (!b || k < 0) return 1
  if (k < b.close) return 1 - 0.9 * (k / b.close)
  if (k < b.close + b.hold) return 0.1
  if (k < b.close + b.hold + b.open) return 0.1 + 0.9 * ((k - b.close - b.hold) / b.open)
  return 1
}

/** Seconds until the next idle motion: within its range, never under 8 s for an ear on a phone. */
export function nextGap(range: [number, number], rand: number, minGap = 0): number {
  const [a, b] = range
  const lo = Math.max(a, minGap)
  const hi = Math.max(b, lo + (b - a))
  return lo + rand * (hi - lo)
}

// ---- the rig ------------------------------------------------------------------------------

interface Rest {
  obj: THREE.Object3D
  pos: THREE.Vector3
  rot: THREE.Euler
}

interface Target {
  pos: THREE.Vector3
  rot: THREE.Euler
}

/** One creature's pose state: its rest (sit) transforms, its targets per pose and its timers. */
export interface AnimalRig {
  spec: AnimalSpec
  parts: Partial<Record<PosedPart, Rest>>
  /** the neck anchor and its sit turn, turned with the pose */
  neck: { obj: THREE.Object3D; x: number; pos: THREE.Vector3 } | null
  /** the body's stage factor, for pose offsets */
  fb: number
  targets: Record<AnimalPose, Partial<Record<PosedPart, Target>>>
  /** how far to lift every part so the pose stands on the floor (it is built standing in the sit) */
  floor: Record<AnimalPose, number>
  /** where it is now (eased toward the pose) */
  now: Partial<Record<PosedPart, Target>>
  pose: AnimalPose
  /** the floor lift now (eased between the poses' floors) */
  lift: number
  /** 0..1: how much of the gait plays (eases in and out with the walk) */
  stride: number
  phase: number
  timers: { tail: number; ear: number; blink: number; tailAt: number; earAt: number; blinkAt: number }
  rand: () => number
}

const tmp = new THREE.Vector3()
const qa = new THREE.Quaternion()

/**
 * The pose rig of a freshly cloned creature (`creatureFor`), or null for a species without
 * poses. `stage` scales the pose offsets as the stage scaled the body.
 */
export function animalRigOf(species: SpeciesId, stage: CreatureStage, root: THREE.Object3D, rand: () => number = Math.random): AnimalRig | null {
  const spec = ANIMAL_SPECS[species]
  if (!spec) return null
  const parts: Partial<Record<PosedPart, Rest>> = {}
  for (const name of POSED_PARTS) {
    const obj = root.getObjectByName(name)
    if (obj) parts[name] = { obj, pos: obj.position.clone(), rot: obj.rotation.clone() }
  }
  const body = parts['part:body']
  if (!body) return null
  const fb = STAGE_SCALE[stage].body
  const targets = { sit: {}, walk: {}, sleep: {} } as AnimalRig['targets']
  for (const [name, rest] of Object.entries(parts) as Array<[PosedPart, Rest]>) targets.sit[name] = { pos: rest.pos.clone(), rot: rest.rot.clone() }
  for (const pose of ['walk', 'sleep'] as const) {
    const def = spec[pose]
    const bodyPos = body.pos.clone().add(tmp.set(...def.body.lift).multiplyScalar(fb))
    const turn = new THREE.Euler(def.body.r[0] - body.rot.x, def.body.r[1] - body.rot.y, def.body.r[2] - body.rot.z)
    qa.setFromEuler(turn)
    targets[pose]['part:body'] = { pos: bodyPos, rot: new THREE.Euler(...def.body.r) }
    for (const [name, rest] of Object.entries(parts) as Array<[PosedPart, Rest]>) {
      if (name === 'part:body') continue
      const p = def.parts[name as Exclude<PosedPart, 'part:body'>]
      if (name === 'part:ear') {
        targets[pose][name] = { pos: rest.pos.clone(), rot: rest.rot.clone() }
        continue
      }
      let pos: THREE.Vector3
      if (!p) pos = rest.pos.clone().sub(body.pos).applyQuaternion(qa).add(bodyPos)
      else if (p.carry) pos = rest.pos.clone().sub(body.pos).applyQuaternion(qa).add(bodyPos).add(tmp.set(...(p.at ?? [0, 0, 0])).multiplyScalar(fb))
      else pos = bodyPos.clone().add(tmp.set(...(p.at ?? [0, 0, 0])).multiplyScalar(fb))
      targets[pose][name] = { pos, rot: p?.r ? new THREE.Euler(...p.r) : rest.rot.clone() }
    }
  }
  const neckObj = root.getObjectByName('neck')
  const ar: AnimalRig = {
    spec,
    parts,
    neck: neckObj ? { obj: neckObj, x: neckObj.rotation.x, pos: neckObj.position.clone() } : null,
    fb,
    targets,
    floor: { sit: 0, walk: 0, sleep: 0 },
    now: {},
    pose: 'sit',
    lift: 0,
    stride: 0,
    phase: 0,
    timers: { tail: 2 + rand() * 4, ear: 3 + rand() * 4, blink: 3 + rand() * 3, tailAt: -1, earAt: -1, blinkAt: -1 },
    rand,
  }
  // each pose stands on the floor: put it in the pose, measure, put it back
  for (const pose of ANIMAL_POSES) {
    setParts(ar, targets[pose], 0)
    root.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(root, true)
    ar.floor[pose] = Number.isFinite(box.min.y) ? -box.min.y : 0
  }
  ar.lift = ar.floor.sit
  setParts(ar, targets.sit, ar.lift)
  for (const [name, t] of Object.entries(targets.sit) as Array<[PosedPart, Target]>) ar.now[name] = { pos: t.pos.clone(), rot: t.rot.clone() }
  return ar
}

function setParts(ar: AnimalRig, ts: Partial<Record<PosedPart, Target>>, lift: number) {
  if (ar.neck) {
    // how far the body is into its pose decides how far the neck anchor turns
    const b = ts['part:body']
    const sitX = ar.targets.sit['part:body']?.rot.x ?? 0
    let turn = 0
    ar.neck.obj.position.copy(ar.neck.pos)
    for (const pose of ['walk', 'sleep'] as const) {
      const span = (ar.targets[pose]['part:body']?.rot.x ?? sitX) - sitX
      if (!b || Math.abs(span) < 1e-6 || ar.pose !== pose) continue
      const k = Math.min(1, Math.max(0, (b.rot.x - sitX) / span))
      turn = (ar.spec[pose].neck ?? 0) * k
      const at = ar.spec[pose].neckAt
      if (at) ar.neck.obj.position.add(tmp.set(...at).multiplyScalar(ar.fb * k))
    }
    ar.neck.obj.rotation.x = ar.neck.x + turn
  }
  for (const [name, t] of Object.entries(ts) as Array<[PosedPart, Target]>) {
    const rest = ar.parts[name]
    if (!rest) continue
    rest.obj.position.copy(t.pos)
    if (name !== 'part:ear') rest.obj.position.y += lift
    rest.obj.rotation.copy(t.rot)
  }
}

export interface AnimalFrame {
  /** seconds on the scene's clock */
  t: number
  /** seconds since the last frame */
  dt: number
  pose: AnimalPose
  /** it is stepping this frame (the gait plays) */
  stepping: boolean
  /** small idle motions may play (sitting, no reduce motion) */
  idle: boolean
  /** a phone: no tail swish, an ear at most every 8 s */
  phone: boolean
  /** reduce motion: snap to the pose, nothing moves by itself */
  reduce: boolean
  /** the right front paw raised by a trick (its whole turn, radians) */
  paw?: { x: number; z: number }
  /** extra turn of the body the scene adds (a bow, a sleepy sway) */
  bodyExtra?: { x: number; z: number }
}

export interface AnimalOut {
  /** the body's bounce this frame (model units, for the holder) */
  bob: number
  /** how open the eyes are for the slow blink (1 when none plays); null: use the quick blink */
  blink: number | null
}

/**
 * Moves the parts into `pose` (eased; snapped with reduce motion), plays the gait while
 * stepping and the idle motions while sitting. Call it last in the frame: the head keeps the
 * turn the scene gave it (mood tilt, a look aside) on top of the pose, through `rig.base.head`.
 */
export function poseAnimal(ar: AnimalRig, f: AnimalFrame, base?: { head: THREE.Euler }): AnimalOut {
  const { spec } = ar
  const d = Math.min(Math.max(f.dt, 0), 0.1)
  const k = f.reduce ? 1 : 1 - Math.exp(-d * 6)
  ar.pose = f.pose
  const target = ar.targets[f.pose]
  for (const [name, t] of Object.entries(target) as Array<[PosedPart, Target]>) {
    const n = ar.now[name]
    if (!n) continue
    n.pos.lerp(t.pos, k)
    n.rot.set(n.rot.x + (t.rot.x - n.rot.x) * k, n.rot.y + (t.rot.y - n.rot.y) * k, n.rot.z + (t.rot.z - n.rot.z) * k)
  }
  const head = ar.parts['part:head']?.obj
  // the turn the scene gave the head this frame, on top of its pose
  const headExtra = head && base ? { x: head.rotation.x - base.head.x, y: head.rotation.y - base.head.y, z: head.rotation.z - base.head.z } : { x: 0, y: 0, z: 0 }
  // the floor under each pose, eased with it
  ar.lift += (ar.floor[f.pose] - ar.lift) * k
  setParts(ar, ar.now, ar.lift)

  // ---- the gait ----
  const walking = f.stepping && f.pose === 'walk' && !f.reduce
  ar.stride += ((walking ? 1 : 0) - ar.stride) * (f.reduce ? 1 : Math.min(1, d * 8))
  if (walking) ar.phase += d * spec.gait.hz * Math.PI * 2
  let bob = 0
  if (ar.stride > 0.001) {
    for (const leg of ['part:armL', 'part:armR', 'part:legBL', 'part:legBR'] as const) {
      const p = ar.parts[leg]
      if (!p) continue
      const s = legSwing(spec.gait, leg, ar.phase) * ar.stride
      p.obj.rotation.x += s
      // a leg swinging forward (a negative turn) lifts its paw a little
      if (s < 0) p.obj.position.y += (-s / spec.gait.swing) * 0.03
    }
    bob = spec.gait.bounce * Math.abs(Math.sin(ar.phase * (spec.gait.kind === 'trot' ? 1 : 2))) * ar.stride
    const tail = ar.parts['part:tail']?.obj
    if (tail) tail.rotation.y += spec.gait.tailSway * Math.sin(ar.phase * 0.5) * ar.stride
  }
  const body = ar.parts['part:body']?.obj
  if (body) {
    body.rotation.x += f.bodyExtra?.x ?? 0
    body.rotation.z += (f.bodyExtra?.z ?? 0) + spec.gait.sway * Math.sin(ar.phase) * ar.stride
  }

  const pawLeg = ar.parts['part:armR']?.obj
  if (f.paw && pawLeg) pawLeg.rotation.set(f.paw.x, pawLeg.rotation.y, f.paw.z)

  // ---- idle motions (sitting only) ----
  let blink: number | null = spec.idle.slowBlink ? 1 : null
  const tm = ar.timers
  const idle = f.idle && !f.reduce && f.pose === 'sit' && !walking
  if (idle) {
    if (spec.idle.tail && !f.phone) {
      if (tm.tailAt < 0 && f.t >= tm.tail) tm.tailAt = f.t
      if (tm.tailAt >= 0) {
        const kk = f.t - tm.tailAt
        const tail = ar.parts['part:tail']?.obj
        const s = tailSwish(spec.idle, kk)
        if (tail) {
          tail.rotation.x += s.x
          tail.rotation.y += s.y
        }
        if (kk > spec.idle.tail.secs) {
          tm.tailAt = -1
          tm.tail = f.t + nextGap(spec.idle.tail.every, ar.rand())
        }
      }
    }
    if (tm.earAt < 0 && f.t >= tm.ear) tm.earAt = f.t
    if (tm.earAt >= 0) {
      const kk = f.t - tm.earAt
      const ear = ar.parts['part:ear']?.obj
      if (ear) ear.rotation.x -= earTwitch(spec.idle, kk)
      if (kk > spec.idle.ear.secs) {
        tm.earAt = -1
        tm.ear = f.t + nextGap(spec.idle.ear.every, ar.rand(), f.phone ? PHONE_EAR_GAP : 0)
      }
    }
  }
  if (spec.idle.slowBlink && !f.reduce) {
    const b = spec.idle.slowBlink
    if (tm.blinkAt < 0 && f.t >= tm.blink) tm.blinkAt = f.t
    if (tm.blinkAt >= 0) {
      const kk = f.t - tm.blinkAt
      blink = slowBlinkOpen(spec.idle, kk)
      if (kk > b.close + b.hold + b.open) {
        tm.blinkAt = -1
        tm.blink = f.t + nextGap(b.every, ar.rand())
      }
    }
  }

  // the head: its pose, plus the turn the scene gave it; the scene's base follows the pose
  if (head) {
    const n = ar.now['part:head']!
    head.rotation.set(n.rot.x + headExtra.x, n.rot.y + headExtra.y, n.rot.z + headExtra.z)
    if (base) base.head.copy(n.rot)
  }
  return { bob, blink }
}

/** Puts a creature straight into a pose, without easing, gait or idle (for stills and tests). */
export function setAnimalPose(ar: AnimalRig, pose: AnimalPose): void {
  for (const [name, t] of Object.entries(ar.targets[pose]) as Array<[PosedPart, Target]>) {
    const n = ar.now[name]
    if (n) {
      n.pos.copy(t.pos)
      n.rot.copy(t.rot)
    }
  }
  ar.lift = ar.floor[pose]
  ar.pose = pose
  ar.stride = 0
  setParts(ar, ar.now, ar.floor[pose])
}

