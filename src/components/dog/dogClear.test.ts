import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { TRICK_NAMES } from '#/lib/dog/friendship'
import type { Trick } from '#/lib/dog/friendship'
import { CASE } from '#/lib/bookcase'
import { wallFront } from '#/lib/roomWall'
import { SHELF } from '#/lib/shelfLayout'
import { BEDTIME_SPOTS_BUILT_IN, pillowPieces, trayPieces } from '../BedtimeCorner'
import { mergePainted } from '../CosyExtras'
import { LAMP_AT, LAMP_SHADE, LAMP_SHADE_Y, lampFoot, lampScale } from '../RoomExtras'
import { BASKET_TURN, BUILT_IN_PROPS, TUB_AT_BASKET, basketHome, dogMove, settle } from './DogInRoom'
import type { DogPlace } from './DogInRoom'
import { supportByPose } from './dogGround'
import { buildDog } from './dogModel'
import type { DogFrame } from './dogModel'
import { buildBasket, buildTub } from './dogProps'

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
