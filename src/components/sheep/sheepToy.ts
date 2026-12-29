import * as THREE from 'three'
import type { CreaturePalette } from '#/lib/creatures/species'
import type { SheepKind } from '#/lib/garden/sheep'
import { STANDING } from '#/lib/night/flockMoves'
import type { SheepMove } from '#/lib/night/flockMoves'
import { creatureMaterials, finishCreature, front, group, mesh, sphere } from '../creatures/model'
import type { CreatureQuality } from '../creatures/model'
import { feltCreature, feltEyes, feltLeg, feltNose, feltPatch, feltSmile, feltThread } from '../creatures/felt'

/**
 * The sheep as a round 3D toy (T-0276, D-0153): one model with five kinds, from the creatures' own
 * felt recipe. It faces +z and stands on y = 0. Every picture of a sheep in the app is rendered
 * from it (`sheepStills.ts`), so raise `SHEEP_VERSION` and render again after any change here.
 */

export type SheepPose = 'stand' | 'graze' | 'lie' | 'sleep'
/** 1 open, 0.5 half shut (as they stand at night), 0 asleep */
export type SheepEyes = 0 | 0.5 | 1
type V3 = [number, number, number]

/** body = the wool, belly = the face, accent = the legs, accent2 = the kind's own extra */
const TOY: Record<SheepKind, CreaturePalette> = {
  white: { body: '#fffaf0', belly: '#f3d3bb', accent: '#a37a66', accent2: '#e8a0b4', eye: '#17110f', nose: '#6b4540' },
  lilac: { body: '#c3a6f0', belly: '#fae8e2', accent: '#8b70bd', accent2: '#e8a0b4', eye: '#17110f', nose: '#6a4a70' },
  starry: { body: '#3a4aa0', belly: '#ecdff2', accent: '#2e3a80', accent2: '#ffd95e', eye: '#17110f', nose: '#4d4470' },
  black: { body: '#26242e', belly: '#e6cdbd', accent: '#26242e', accent2: '#e8a0b4', eye: '#17110f', nose: '#54403f' },
  pyjamas: { body: '#fffaf0', belly: '#f3d3bb', accent: '#a37a66', accent2: '#8dbbf2', eye: '#17110f', nose: '#6b4540' },
}
/** cheeks and the inside of the ears; the pyjamas' second stripe; the pompom */
const ROSY = '#eea79c'
const STRIPE = '#fbf7f0'
const POM = '#f2a3b8'

/** n directions spread evenly over a ball (Fibonacci), as the wool's puffs */
function puffs(n: number): THREE.Vector3[] {
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n
    const a = i * 2.39996
    const r = Math.sqrt(1 - y * y)
    return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
  })
}
/** Smooth wool: one ball whose surface swells into `n` soft round puffs. No separate balls, so no seams and no fraying. */
function wool(rx: number, ry: number, rz: number, n: number, swell: number, w: number, h: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, w, h)
  const at = puffs(n)
  const width = 2.1 / Math.sqrt(n)
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize()
    // a soft minimum of the distances, so the folds between two puffs stay round
    let sum = 0
    for (const c of at) sum += Math.exp(-20 * v.distanceTo(c))
    const near = Math.max(0, -Math.log(sum) / 20)
    const k = Math.max(0, 1 - (near / width) ** 2)
    const r = 1 - swell + swell * 2 * Math.sqrt(k)
    p.setXYZ(i, v.x * r * rx, v.y * r * ry, v.z * r * rz)
  }
  g.computeVertexNormals()
  // the ball's seam and poles: one normal for vertices in the same place
  const nor = g.attributes.normal
  const same = new Map<string, number[]>()
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`
    same.set(key, [...(same.get(key) ?? []), i])
  }
  for (const ids of same.values()) {
    if (ids.length < 2) continue
    v.set(0, 0, 0)
    for (const i of ids) v.add(new THREE.Vector3().fromBufferAttribute(nor, i))
    v.normalize()
    for (const i of ids) nor.setXYZ(i, v.x, v.y, v.z)
  }
  return g
}

const starShape = (r: number) => {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5
    const d = i % 2 ? r * 0.52 : r
    if (i) s.lineTo(Math.cos(a) * d, Math.sin(a) * d)
    else s.moveTo(Math.cos(a) * d, Math.sin(a) * d)
  }
  s.closePath()
  return s
}

function buildSheep(kind: SheepKind, q: CreatureQuality): THREE.Group {
  const m = creatureMaterials({ palette: TOY[kind], stage: 'grown', quality: q })
  // a few more colours than a palette has, painted like any slot
  const paint = (hex: string) => {
    const c = m.accent2.clone()
    c.color.set(hex)
    c.userData.slot = 'accent2'
    return c
  }
  const hi = q === 'high'
  const pj = kind === 'pyjamas'
  const root = feltCreature(new THREE.Group())

  // ---- body: a round ball of soft wool, pivot in its middle
  const bc: V3 = [0, 0.35, -0.12]
  const body = group('part:body', bc)
  const R: V3 = [0.29, 0.268, 0.3]
  if (!pj) body.add(mesh(wool(...R, 22, 0.12, hi ? 44 : 24, hi ? 32 : 16), m.body))
  else {
    // the pyjama top: a smooth ball in soft stripes, with a wool ruff at the neck and a wool behind
    const bands = 9
    for (let i = 0; i < bands; i++) {
      const g = new THREE.SphereGeometry(1, hi ? 24 : 14, hi ? 3 : 2, 0, Math.PI * 2, (Math.PI * i) / bands, Math.PI / bands)
      g.rotateX(Math.PI / 2)
      body.add(mesh(g, i % 2 ? paint(STRIPE) : m.accent2, [0, 0, 0], [0, 0, 0], [R[0] * 0.99, R[1] * 0.99, R[2]]))
    }
    body.add(mesh(wool(0.2, 0.19, 0.09, 14, 0.12, hi ? 24 : 14, hi ? 14 : 8), m.body, [0, 0.07, 0.235], [-0.35, 0, 0]))
  }
  // the little tail
  body.add(mesh(sphere(0.075, 'S', q), m.body, [0, 0.06, -0.31], [0.5, 0, 0], [0.85, 1.15, 0.9]))
  if (kind === 'starry') {
    // gold felt stars lying flat on the wool
    const g = () => new THREE.ExtrudeGeometry(starShape(0.058), { depth: 0.012, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 })
    const spots: Array<[number, number, number]> = [[-1.0, 0.08, 1.15], [-1.35, 0.62, 0.85], [-1.75, -0.02, 0.8], [-2.5, 0.35, 1], [1.0, 0.08, 1.15], [1.35, 0.62, 0.85], [1.75, -0.02, 0.8], [2.5, 0.35, 1]]
    for (const [yaw, up, s] of spots) {
      const n = new THREE.Vector3(Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up) - 0.25).normalize()
      const st = mesh(g(), m.accent2, [n.x * R[0] * 1.1, n.y * R[1] * 1.1, n.z * R[2] * 1.1], [0, 0, 0], [s, s, 1])
      st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)
      body.add(st)
    }
  }
  root.add(body)

  // ---- head: big and round, as big as the body; pivot at the neck
  const head = group('part:head', [0, 0.435, 0.13])
  const hc: V3 = [0, 0.13, 0.1]
  const hr: V3 = [0.248, 0.228, 0.215]
  head.add(mesh(sphere(1, 'L', q), m.belly, hc, [0, 0, 0], hr))
  const paintM = { ...m, accent2: paint(ROSY) }
  const onFace = (x: number, y: number, lift = 0): V3 => [x, y, front(hc, hr, x, y) + lift]
  // a short soft muzzle in the face's own colour
  head.add(mesh(sphere(0.1, 'M', q), m.belly, onFace(0, 0.055, -0.045), [0, 0, 0], [1.12, 0.78, 0.8]))
  head.add(feltNose(m, q, [0, 0.088, front(hc, hr, 0, 0.088) + 0.035], 0.026))
  head.add(feltSmile(m, q, [0, 0.045, front(hc, hr, 0, 0.045) + 0.036], 0.064, -0.12))
  // a rosy cheek
  for (const s of [-1, 1]) head.add(feltPatch(paintM, 'accent2', q, { c: hc, r: hr, x: s * 0.158, y: 0.062 }, { size: 0.034, stretch: [1.15, 0.85], flat: 0.3, sink: 0.004 }))
  // the wool cap: a soft fluffy crown over the top and back of the head
  head.add(mesh(wool(0.252, 0.19, 0.225, 16, 0.14, hi ? 36 : 18, hi ? 24 : 12), m.body, [0, 0.232, -0.012], [-0.62, 0, 0]))
  // the forelock: one soft puff over the forehead
  head.add(mesh(sphere(0.075, 'M', q), m.body, [0.015, 0.325, 0.19], [0.3, 0, 0], [1.3, 0.85, 0.85]))
  // floppy ears, out to the sides and a little down
  for (const s of [-1, 1]) {
    const ear = group(s < 0 ? 'part:ear' : 'ear', [s * 0.215, 0.185, 0.075], [0.1, s * -0.25, s * -0.42])
    ear.add(mesh(sphere(0.085, 'M', q), m.belly, [s * 0.075, 0, 0], [0, 0, 0], [1.25, 0.62, 0.48]))
    ear.add(mesh(sphere(0.052, 'S', q), paint(ROSY), [s * 0.082, -0.002, 0.026], [0, 0, 0], [1.2, 0.55, 0.4]))
    head.add(ear)
  }
  // the eyes, with an eyelid that can close over each
  const [ex, ey, er] = [0.103, 0.142, 0.05]
  const ez = front(hc, hr, ex, ey) - 0.012
  head.add(feltEyes(group('part:eyes', [0, ey, 0]), m, q, { x: ex, z: ez, r: er }))
  // shut: a soft lid the size of the eye with the lash line under it
  const lids = group('part:lids', [0, ey, 0])
  for (const s of [-1, 1]) {
    lids.add(mesh(sphere(er * 1.12, 'S', q), m.belly, [s * ex, 0, ez - 0.012], [0, s * 0.35, 0], [1.05, 0.95, 0.66]))
    const c = new THREE.CatmullRomCurve3([-1, -0.5, 0, 0.5, 1].map((u) => new THREE.Vector3(s * ex + u * er * 0.95, -0.006 - (1 - u * u) * 0.02, ez + 0.022 - Math.abs(u) * 0.012 - s * u * 0.016)))
    lids.add(feltThread(m, 'nose', c, hi ? 10 : 6, 0.0065))
  }
  head.add(lids)
  // half shut: the same lid cut to the upper half, tipped down over the eye
  const half = group('part:half', [0, ey, 0])
  for (const s of [-1, 1]) {
    const lid = new THREE.SphereGeometry(er * 1.14, hi ? 12 : 8, hi ? 5 : 3, 0, Math.PI * 2, 0, Math.PI / 2)
    half.add(mesh(lid, m.belly, [s * ex, 0.021, ez], [-0.05, s * 0.35, s * -0.14], [1.05, 1.08, 0.86]))
    half.add(mesh(sphere(er * 0.24, 'XS', q), m.glint, [s * (ex - er * 0.3), -er * 0.22, ez + er * 0.68]))
  }
  head.add(half)
  if (pj) {
    // the nightcap: a striped cone flopping to one side, a white brim and a pink pompom
    const cap = group('cap', [0.03, 0.375, 0.0], [-0.28, 0, -0.2])
    cap.scale.setScalar(0.86)
    const pts = [[0, 0, 0], [0.005, 0.1, -0.01], [0.05, 0.19, -0.02], [0.14, 0.225, -0.01], [0.215, 0.17, 0.02]].map((p) => new THREE.Vector3(...(p as V3)))
    const curve = new THREE.CatmullRomCurve3(pts)
    const radius = (t: number) => 0.165 * (1 - t) ** 0.85 + 0.028
    const seg = hi ? 16 : 10
    const steps = hi ? 16 : 8
    const frames = curve.computeFrenetFrames(steps, false)
    for (let i = 0; i < steps; i++) {
      const pos: number[] = []
      const idx: number[] = []
      for (const j of [i, i + 1]) {
        const c = curve.getPointAt(j / steps)
        for (let k = 0; k <= seg; k++) {
          const a = (k / seg) * Math.PI * 2
          const r = radius(j / steps)
          const p = c.clone().addScaledVector(frames.normals[j], Math.cos(a) * r).addScaledVector(frames.binormals[j], Math.sin(a) * r)
          pos.push(p.x, p.y, p.z)
        }
      }
      for (let k = 0; k < seg; k++) idx.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1)
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setIndex(idx)
      g.computeVertexNormals()
      cap.add(mesh(g, Math.floor((i / steps) * 6) % 2 ? paint(STRIPE) : m.accent2))
    }
    cap.add(mesh(new THREE.TorusGeometry(0.172, 0.036, hi ? 8 : 5, hi ? 20 : 12), paint(STRIPE), [0, 0, 0], [Math.PI / 2, 0, 0]))
    cap.add(mesh(sphere(0.052, 'M', q), paint(POM), [0.23, 0.135, 0.03]))
    head.add(cap)
  }
  root.add(head)

  // ---- legs: four short stubs with round feet
  for (const [name, x, z] of [['part:armL', 0.125, 0.05], ['part:armR', -0.125, 0.05], ['part:legBL', 0.135, -0.27], ['part:legBR', -0.135, -0.27]] as const) {
    const leg = group(name, [x, 0.17, z])
    feltLeg(leg, m, q, { r: 0.07, length: 0.13, paw: 'accent' })
    leg.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material === m.body) o.material = pj ? m.accent2 : m.accent
    })
    root.add(leg)
  }
  return root
}

/** The finished sheep, standing with its eyes open. Its eyes, lids and legs stay parts of their own, so `poseSheep` can move them. */
export function makeSheep(kind: SheepKind, q: CreatureQuality): THREE.Group {
  const root = finishCreature(buildSheep(kind, q), q)
  root.name = `sheep:${kind}`
  poseSheep(root, 'stand', 1)
  return root
}

const LEGS = ['part:armL', 'part:armR', 'part:legBL', 'part:legBR'] as const
const PARTS = ['part:body', 'part:head', 'part:ear', ...LEGS] as const
/** where a folded leg lies, how it is turned and how big it stays */
const TUCKED: ReadonlyArray<V3> = [[0.11, 0.06, 0.12], [-0.11, 0.06, 0.12], [0.19, 0.06, -0.16], [-0.19, 0.06, -0.16]]
const FOLDED = { turn: -1.5, scale: 0.84 }

/** Puts a sheep in a pose, from whatever pose it was in. */
export function poseSheep(root: THREE.Group, pose: SheepPose, eyes: SheepEyes): void {
  const down = pose === 'lie' || pose === 'sleep' ? 1 : 0
  moveSheep(root, { ...STANDING, eyes, graze: pose === 'graze' ? 1 : 0, front: down, back: down, sleep: pose === 'sleep' ? 1 : 0 })
}

const mix = (a: number, b: number, u: number) => a + (b - a) * u

/** Puts a sheep anywhere between its poses, breathing, looking about or running (`flockMoves.ts`). */
export function moveSheep(root: THREE.Group, m: SheepMove): void {
  const p = (name: string) => root.getObjectByName(name)!
  p('part:lids').visible = m.eyes === 0
  p('part:half').visible = m.eyes === 0.5
  p('part:eyes').visible = m.eyes > 0
  // back to how it was built first, so one pose never adds to another
  const [body, head, ear, ...legs] = PARTS.map((name) => {
    const o = p(name)
    const home = (o.userData.home ??= { at: o.position.clone(), turn: o.rotation.clone() }) as { at: THREE.Vector3; turn: THREE.Euler }
    o.position.copy(home.at)
    o.rotation.copy(home.turn)
    o.scale.setScalar(1)
    return o
  })
  // down on its tummy: the body sinks and spreads a little, the front feet peep out, the hind ones
  // tuck in; on the way the side whose legs fold first is the lowest
  const lie = (m.front + m.back) / 2
  body.position.y -= 0.115 * lie
  body.scale.set(mix(1, 1.08, lie), mix(1, 0.9, lie), mix(1, 1.05, lie))
  body.rotation.x = 0.06 * m.graze + 0.28 * (m.front - m.back)
  head.position.y -= 0.14 * m.graze + 0.115 * m.front + 0.085 * m.sleep
  head.position.z += 0.07 * m.graze + 0.05 * m.sleep
  head.rotation.set(0.36 * m.graze + 0.12 * m.sleep + 0.12 * (m.front - m.back), m.look, -0.14 * m.sleep)
  ear.rotation.z += m.ear
  legs.forEach((leg, i) => {
    const u = i < 2 ? m.front : m.back
    const [x, y, z] = TUCKED[i]
    leg.position.set(mix(leg.position.x, x, u), mix(leg.position.y, y, u), mix(leg.position.z, z, u))
    leg.rotation.x = FOLDED.turn * u + m.legs[i]
    leg.scale.setScalar(mix(1, FOLDED.scale, u))
  })
  // a breath lifts the wool a little and the head with it
  const air = 0.015 * m.breath
  body.scale.x *= 1 + air
  body.scale.y *= 1 + air
  head.position.y += 0.2 * air
  root.scale.set(1 + 0.06 * m.squash, 1 - 0.12 * m.squash, 1 + 0.06 * m.squash)
}
