import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { TRICK_NAMES } from '#/lib/dog/friendship'
import type { Trick } from '#/lib/dog/friendship'
import { CASE } from '#/lib/bookcase'
import { wallFront } from '#/lib/roomWall'
import { SHELF } from '#/lib/shelfLayout'
import { BEDTIME_SPOTS_BUILT_IN, BEDTIME_SPOTS_PHONE, pillowPieces, trayPieces } from '../BedtimeCorner'
import { mergePainted } from '../CosyExtras'
import { LAMP_AT, LAMP_SHADE, LAMP_SHADE_Y, lampFoot, lampScale } from '../RoomExtras'
import { BASKET_BACK_PHONE, BASKET_TURN, BUILT_IN_PROPS, DUR, PHONE_PROPS, PHONE_SCALE, TUB_AT_BASKET, basketHome, bedIn, dogMove, dogStep, settle } from './DogInRoom'
import type { DogPlace } from './DogInRoom'
import { supportByPose } from './dogGround'
import { buildDog } from './dogModel'
import type { DogFrame, DogPose } from './dogModel'
import { TUB_FLOOR, buildBasket, buildTub } from './dogProps'

/**
 * Beside the computer's alcove (D-0166) her dog has little floor: everything she does, by day and in
 * the evening, clear of the pillow with its book, the tea tray, the lamp, the case and the wall. The
 * tester found her standing in the pillow at every trick from 19:00 on (T-0285, 30 December 2026).
 */
const FRONT = SHELF.depth / 2
const WALL = wallFront(true)
const rig = buildDog('high')
const lows = supportByPose(rig, ['stand', 'trot', 'sit', 'lie', 'sleep', 'belly', 'bow', 'sitPretty', 'playDead', 'hind', 'paw', 'peekaboo', 'spin', 'shake'])
const bed = buildBasket('high').bed.y

/** every third corner of her felt, in a frame, set down at `target` */
function felt(frame: DogFrame, target: THREE.Vector3, turn: number, home: THREE.Vector3): THREE.Vector3[] {
  rig.apply(frame)
  rig.root.position.set(0, 0, 0)
  rig.root.rotation.set(0, 0, 0)
  rig.root.updateMatrixWorld(true)
  const s = settle(lows, frame, turn, Math.max(0, 1 - target.distanceTo(home) / 0.15), bed)
  const place = new THREE.Matrix4().compose(new THREE.Vector3(target.x + s.x, s.y, target.z + s.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3().setScalar(s.size))
  const out: THREE.Vector3[] = []
  rig.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.visible) return
    const skinned = o instanceof THREE.SkinnedMesh ? o : null
    skinned?.skeleton.update()
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i += 3) {
      const v = new THREE.Vector3()
      if (skinned) skinned.getVertexPosition(i, v)
      else v.fromBufferAttribute(p, i)
      out.push(v.applyMatrix4(o.matrixWorld).applyMatrix4(place))
    }
  })
  return out
}

type Act = Parameters<typeof dogMove>[0]
const ACTS: Act[] = [
  ...(Object.keys(TRICK_NAMES) as Trick[]).map((trick): Act => ({ kind: 'trick', trick })),
  { kind: 'logged' },
  { kind: 'book' },
  { kind: 'arrive' },
  { kind: 'perk' },
  { kind: 'cheer', big: true },
  { kind: 'pet', roll: true },
  ...(['wash', 'brush', 'biscuit', 'fetch'] as const).map((action): Act => ({ kind: 'care', action })),
]
const IDLES: DogFrame[] = [{ pose: 'sleep' }, { pose: 'lie', lookPitch: 0.8 }, { pose: 'sit', lookYaw: -0.8, earsUp: 0.3 }]

for (const width of [1.11, 1.26])
  describe(`her dog beside the alcove, a case ${width} m wide`, () => {
    const side = width / 2
    const home = new THREE.Vector3(...basketHome(side, FRONT, true))
    const at = BUILT_IN_PROPS
    const [lx, , lz] = LAMP_AT(side, FRONT, true)
    const tray = new THREE.Box3().setFromObject(new THREE.Mesh(mergePainted(trayPieces(BEDTIME_SPOTS_BUILT_IN.tray, true)))).translate(home)
    const [px, pz] = [home.x + BEDTIME_SPOTS_BUILT_IN.pillow[0], home.z + BEDTIME_SPOTS_BUILT_IN.pillow[1]]
    const sleepRead = new THREE.Box3().setFromObject(new THREE.Mesh(mergePainted(pillowPieces(BEDTIME_SPOTS_BUILT_IN.pillow, '#345').slice(1)))).translate(home)
    it('checks the whole sleep read on the pillow, not only its ribbon', () => expect(sleepRead.max.x - sleepRead.min.x).toBeGreaterThan(0.12))
    const place = (inside: boolean, still = false): DogPlace => ({ rest: home, home, out: home.clone().add(new THREE.Vector3(at.out[0], 0, at.out[1])), at, still, inside, idle: IDLES[0], tubAtBasket: true, atOche: false, hasBook: true })
    /** what she stands in, or null */
    const inThing = (v: THREE.Vector3, evening: boolean): string | null => {
      if (v.z < WALL && v.x < -side) return `the wall, ${(WALL - v.z).toFixed(3)}`
      if (v.z < FRONT + CASE.plinth.out && v.x >= -side) return 'the case'
      const k = lampScale(true)
      const d = Math.hypot(v.x - lx, v.z - lz)
      if (d < (v.y < 0.02 * k ? lampFoot(true) : v.y < 1.11 * k ? 0.012 * k : 0)) return 'the lamp'
      // the pole is thinner than the felt's corners are apart: a hand's breadth of air round it
      if (d < 0.02 && v.y < (LAMP_SHADE_Y - LAMP_SHADE.h / 2) * k) return 'the lamp’s pole'
      if (!evening) return null
      if (tray.containsPoint(v)) return 'the tray'
      if (((v.x - px) / 0.13) ** 2 + ((v.y - 0.045) / 0.045) ** 2 + ((v.z - pz) / 0.095) ** 2 < 1) return 'the pillow'
      return sleepRead.containsPoint(v) ? 'the sleep read' : null
    }
    const check = (frame: DogFrame, target: THREE.Vector3, turn: number, evening: boolean, what: string) => {
      const hits = new Map<string, number>()
      for (const v of felt(frame, target, turn, home)) {
        const hit = inThing(v, evening)
        if (hit) hits.set(hit, (hits.get(hit) ?? 0) + 1)
      }
      expect([...hits].map(([h, n]) => `${what} in ${h} (${n})`)).toEqual([])
    }

    for (const evening of [false, true]) {
      const hour = evening ? 'in the evening' : 'by day'
      it(`rests clear of everything ${hour}`, () => {
        for (const idle of IDLES) for (const t of [0, 1, 2, 3]) check({ ...idle, breathe: 1, wag: 0.3, t, wagT: t }, home, 0.35, evening, `${idle.pose} at rest`)
      })
      it.each(ACTS.map((a) => [`${a.kind} ${'trick' in a ? a.trick : 'action' in a ? a.action : ''}`, a] as const))(`%s, clear of everything ${hour}`, (name, a) => {
        for (const still of [false, true])
          for (let k = 0.02; k < 1; k += 0.06) {
            const m = dogMove(a, k, k * 3, place(evening, still))
            check(m.frame, m.target, m.facing, evening, `${name} at ${k.toFixed(2)}`)
          }
      })
    }

    it('the tub stands in the basket’s place, clear of the wall, the lamp and her evening things', () => {
      const mesh = buildTub('high')
      const m = new THREE.Matrix4().makeRotationY(BASKET_TURN).scale(new THREE.Vector3().setScalar(TUB_AT_BASKET)).setPosition(home)
      const p = mesh.geometry.attributes.position
      for (let i = 0; i < p.count; i++) expect(inThing(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m), true)).toBe(null)
    })

    it('the book she brings lies clear of the basket and her evening things', () => {
      for (const dx of [-0.1, 0, 0.1]) for (const dz of [-0.1, 0, 0.1]) {
        const v = new THREE.Vector3(home.x + at.book[0] + dx, 0.016, home.z + at.book[1] + dz)
        expect(inThing(v, true)).toBe(null)
      }
    })
  })

/** Her frames one after another as the room plays them, so what lies between two poses is seen too (T-0314). */
describe('on her way home beside the alcove, by day', () => {
  const side = 0.6
  const home = new THREE.Vector3(...basketHome(side, FRONT, true))
  const [lx, , lz] = LAMP_AT(side, FRONT, true)
  const out = home.clone().add(new THREE.Vector3(BUILT_IN_PROPS.out[0], 0, BUILT_IN_PROPS.out[1]))
  const low = buildDog('low')
  let skin: THREE.SkinnedMesh | null = null
  low.root.traverse((o) => void (o instanceof THREE.SkinnedMesh && !skin && (skin = o)))
  const mesh = skin as unknown as THREE.SkinnedMesh

  const play = (a: Act, idle: DogFrame, dt: number) => {
    const pos = home.clone()
    let turn = 0.35
    let was: DogPose = idle.pose
    let near = Infinity
    let back = Infinity
    const poses: DogPose[] = []
    for (let t = 0; t < DUR[a.kind] + 1.5; t += dt) {
      const k = t / DUR[a.kind]
      const to = k <= 1 ? dogMove(a, k, t, { rest: home, home, out, at: BUILT_IN_PROPS, still: false, inside: false, idle, tubAtBasket: true, atOche: false, hasBook: true }) : { target: home, facing: 0.35, frame: idle }
      const step = dogStep(pos, turn, to, k <= 1, was, dt, t)
      const s = settle(lows, step.frame, turn, Math.max(0, 1 - pos.distanceTo(home) / 0.15), bed)
      turn = step.turn
      was = step.frame.pose
      if (k > 1) poses.push(was)
      low.apply({ ...step.frame, t, wagT: t })
      low.root.position.set(pos.x + s.x, s.y, pos.z + s.z)
      low.root.rotation.set(0, turn, 0)
      low.root.scale.setScalar(s.size)
      low.root.updateMatrixWorld(true)
      mesh.skeleton.update()
      const v = new THREE.Vector3()
      for (let i = 0; i < mesh.geometry.attributes.position.count; i += 2) {
        mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld)
        near = Math.min(near, Math.hypot(v.x - lx, v.z - lz))
        back = Math.min(back, v.z)
      }
    }
    return { near, back, poses }
  }

  it.each(ACTS.map((a) => [`${a.kind} ${'trick' in a ? a.trick : 'action' in a ? a.action : ''}`, a] as const))('%s: never through the lamp’s pole or the wall', (_name, a) => {
    // the pole is 8 mm thick to each side, its little ring 12
    for (const idle of IDLES) for (const dt of [1 / 30, 0.1]) {
      const { near, back } = play(a, idle, dt)
      expect(near, idle.pose).toBeGreaterThan(0.012)
      expect(back, idle.pose).toBeGreaterThan(WALL)
    }
  })

  it('she lies down once she is home, and logging pages never makes her get up from her sleep', () => {
    const { poses } = play({ kind: 'trick', trick: 'sit' }, { pose: 'sleep' }, 1 / 30)
    expect(poses[0]).not.toBe('sleep')
    expect(poses.at(-1)).toBe('sleep')
    expect(new Set(play({ kind: 'logged' }, { pose: 'sleep' }, 1 / 30).poses)).toEqual(new Set(['sleep']))
  })
})

describe('her dog on an upright phone in the evening (T-0314)', () => {
  // everything in the basket's own space, which is drawn smaller as a whole
  const home = new THREE.Vector3()
  const at = PHONE_PROPS
  const [px, pz] = BEDTIME_SPOTS_PHONE.pillow
  const boxOf = (pieces: Parameters<typeof mergePainted>[0]) => new THREE.Box3().setFromObject(new THREE.Mesh(mergePainted(pieces)))
  const tray = boxOf(trayPieces(BEDTIME_SPOTS_PHONE.tray, true))
  const read = boxOf(pillowPieces(BEDTIME_SPOTS_PHONE.pillow, '#345').slice(1))
  const caseAt = -BASKET_BACK_PHONE / PHONE_SCALE
  const inThing = (v: THREE.Vector3) => {
    // the plinth low down; higher up the tip of her tail may wave before the books, a finger's breadth over the edge
    if (v.z < (v.y < SHELF.base / PHONE_SCALE ? caseAt + CASE.plinth.out / PHONE_SCALE : caseAt - 0.025)) return 'the case'
    if (tray.containsPoint(v)) return 'the tray'
    if (((v.x - px) / 0.13) ** 2 + ((v.y - 0.045) / 0.045) ** 2 + ((v.z - pz) / 0.095) ** 2 < 1) return 'the pillow'
    return read.containsPoint(v) ? 'the sleep read' : null
  }
  it.each(ACTS.map((a) => [`${a.kind} ${'trick' in a ? a.trick : 'action' in a ? a.action : ''}`, a] as const))('%s, clear of the pillow, its book, the tray and the case', (name, a) => {
    const place: DogPlace = { rest: home, home, out: new THREE.Vector3(at.out[0], 0, at.out[1]), at, still: false, inside: true, idle: IDLES[0], tubAtBasket: true, atOche: false, hasBook: true }
    for (let k = 0.02; k < 1; k += 0.06) {
      const m = dogMove(a, k, k * 3, place)
      const hit = felt(m.frame, m.target, m.facing, home).map(inThing).find(Boolean)
      expect(hit, `${name} at ${k.toFixed(2)}`).toBeUndefined()
    }
  })
  it('the tub in the basket’s place stands clear of them too', () => {
    const p = buildTub('low').geometry.attributes.position
    const m = new THREE.Matrix4().makeRotationY(BASKET_TURN).scale(new THREE.Vector3().setScalar(TUB_AT_BASKET))
    for (let i = 0; i < p.count; i++) expect(inThing(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m))).toBe(null)
  })
})

describe('her bath in the basket’s place (T-0314)', () => {
  it('she stands on the tub’s floor, her paws under the water and inside the tub', () => {
    const f: DogFrame = { pose: 'stand', wag: 0.6 }
    const s = settle(lows, f, 0.35, 1, bedIn(bed, true))
    rig.apply(f)
    rig.root.position.set(s.x, s.y, s.z)
    rig.root.rotation.set(0, 0.35, 0)
    rig.root.scale.setScalar(s.size)
    rig.root.updateMatrixWorld(true)
    const floor = TUB_FLOOR * TUB_AT_BASKET
    const water = 0.085 * TUB_AT_BASKET
    let lowest = Infinity
    rig.root.traverse((o) => {
      if (!(o instanceof THREE.SkinnedMesh)) return
      o.skeleton.update()
      const v = new THREE.Vector3()
      for (let i = 0; i < o.geometry.attributes.position.count; i++) {
        o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld)
        lowest = Math.min(lowest, v.y)
        if (v.y > water) continue
        // in the tub's own frame: inside its wall
        v.applyAxisAngle(new THREE.Vector3(0, 1, 0), -BASKET_TURN).divideScalar(TUB_AT_BASKET)
        expect((v.x / 0.21) ** 2 + (v.z / 0.33) ** 2).toBeLessThan(0.95 ** 2)
      }
    })
    rig.root.scale.setScalar(1)
    expect(lowest).toBeGreaterThanOrEqual(floor)
    expect(lowest).toBeLessThan(water - 0.03)
    expect(bedIn(bed, false)).toBe(bed)
  })
})

it('sitting up in her basket she presses into the cushion, so her paws touch it (T-0287)', () => {
  const y = (pose: 'sit' | 'stand') => settle(lows, { pose }, 0.35, 1, bed).y + lows[pose].low * settle(lows, { pose }, 0.35, 1, bed).size
  expect(y('stand') - y('sit')).toBeCloseTo(0.014, 5)
})
