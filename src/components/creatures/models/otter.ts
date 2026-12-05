/**
 * Eurasian otter (T-0027 Design §8.7; restyled as a felt toy, Hanna 5 December 2026:
 * `../felt.ts`): the sleek one.
 *
 * Sitting up like a plush toy, paws held together in front of the long cream chest. The
 * felt-toy look of Hanna's reference fox, as an otter: a sleek rounded body, a big round head
 * a little flatter on top, a broad cream muzzle of two whisker pads with stitched whiskers,
 * a dark rounded nose and a tiny smile, big glossy eyes, small round ears low on the sides,
 * darker webbed paws (wide and flat, the toes stitched in) and a thick tapering tail.
 *
 * Primitives (36): body, chest, 2 feet + 4 toe stitches; head, 2 ears + 2 inner ears, 2
 * whisker pads, chin, nose, smile, 4 whiskers; 2 eyes + 2 highlights; 2 arms + 2 webbed paws;
 * tail: 2 tapering segments, joint ball, tip ball.
 * Tagged `detail` (dropped on low): inner ears, whiskers, toe stitches.
 * Tagged `foot`: the feet. No `extra` meshes, no `satin`.
 * Draw calls after the merge: see the model test's log.
 *
 * Its length shows in a taller body under the head, so the head pivot and the eyes sit 0.05
 * higher than the cat's; the ears are low on the sides, so the top of the head is the top of
 * the model.
 */
import * as THREE from 'three'
import { anchor, capsule, creatureMaterials, cylinder, front, group, mesh, orientBetween, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltNose, feltSmile, feltStitch } from '../felt'

type Vec3 = [number, number, number]

export function buildOtter(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'otter'

  // ---- body: pivot at the body centre (0, 0.31, 0); long and sleek -------------------------
  const body = group('part:body', [0, 0.31, 0])
  body.add(mesh(sphere(0.26, 'L', q), m.body, [0, 0.03, 0], [0, 0, 0], [1.0, 1.25, 0.88]))
  // the long cream chest and tummy
  body.add(mesh(sphere(0.18, 'M', q), m.belly, [0, 0.04, 0.16], [0, 0, 0], [0.92, 1.45, 0.56]))
  // wide, flat, darker webbed feet, the toes stitched in
  for (const s of [-1, 1]) {
    const foot = group('foot', [s * 0.15, -0.245, 0.19])
    foot.userData.stageRole = 'foot'
    foot.add(mesh(sphere(0.1, 'M', q), m.accent, [0, 0, 0], [0, 0, 0], [1.2, 0.55, 1.4]))
    for (const x of [-0.035, 0.035]) {
      const toe = feltStitch(m, 'belly', [
        [x, 0.04, 0.07],
        [x * 1.25, 0.012, 0.135],
      ])
      toe.traverse((o) => (o.userData.detail = true))
      foot.add(toe)
    }
    body.add(foot)
  }
  const neck = anchor('neck', 0.17)
  neck.position.set(0, 0.3, 0)
  body.add(neck)
  const back = anchor('back', 0.46)
  back.position.set(0, 0.08, -0.235)
  back.rotation.y = Math.PI
  body.add(back)
  root.add(body)

  // ---- head: big, round and a little flat on top; pivot where head meets body --------------
  const head = group('part:head', [0, 0.61, 0.02])
  const HC: Vec3 = [0, 0.1, 0.01]
  const HR: Vec3 = [0.285, 0.25, 0.25]
  head.add(mesh(sphere(0.27, 'L', q), m.body, HC, [0, 0, 0], [HR[0] / 0.27, HR[1] / 0.27, HR[2] / 0.27]))
  // small round ears low on the sides
  for (const s of [-1, 1]) {
    const ear = group('ear', [s * 0.255, 0.2, -0.03], [0, s * 0.35, 0])
    ear.add(mesh(sphere(0.05, 'S', q), m.body, [0, 0, 0], [0, 0, 0], [1, 1, 0.6]))
    const inner = mesh(sphere(0.029, 'XS', q), m.accent, [0, 0, 0.021], [0, 0, 0], [1, 1, 0.45])
    inner.userData.detail = true
    ear.add(inner)
    head.add(ear)
  }
  // the broad cream muzzle: two round whisker pads and a chin under them
  const onFace = (x: number, y: number, lift = 0): Vec3 => [x, y, front(HC, HR, x, y) + lift]
  for (const s of [-1, 1]) head.add(mesh(sphere(0.07, 'S', q), m.belly, onFace(s * 0.055, 0.03, -0.04), [0, s * 0.3, 0], [1.15, 0.85, 0.85]))
  head.add(mesh(sphere(0.05, 'S', q), m.belly, onFace(0, -0.025, -0.035), [0, 0, 0], [1.2, 0.7, 0.75]))
  // a dark rounded nose on top of the pads, and the tiny smile under it
  head.add(feltNose(m, q, onFace(0, 0.075, 0.014), 0.034))
  head.add(feltSmile(m, q, onFace(0, 0.022, 0.03), 0.048, -0.25))
  // whiskers: two short stitched lines on each pad
  for (const s of [-1, 1])
    for (const y of [0.045, 0.018]) {
      const whisker = feltStitch(m, 'accent', [onFace(s * 0.06, y, 0.028), onFace(s * 0.105, y + (y - 0.03) * 0.6, 0.016)])
      whisker.traverse((o) => (o.userData.detail = true))
      head.add(whisker)
    }
  // eyes: big glossy beads with a white highlight
  const eyes = feltEyes(group('part:eyes', [0, 0.13, 0]), m, q, { x: 0.115, z: front(HC, HR, 0.115, 0.13) - 0.012, r: 0.052 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.255)
  headAnchor.position.set(0, 0.1, 0.01)
  const hat = anchor('hat', 0.3)
  hat.position.set(0, 0.35, 0.01)
  const face = anchor('face', 0.29)
  face.position.set(0, 0.13, 0.25)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- arms: pivot at the shoulders, paws held together in front of the chest ----------
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.19, 0.47, 0.11])
    const limb = group('limb')
    const length = orientBetween(limb, [0, 0, 0], [-s * 0.14, -0.05, 0.17])
    limb.add(mesh(capsule(0.06, length - 0.07, q), m.body))
    // a darker webbed paw: wide and flat
    limb.add(mesh(sphere(0.07, 'S', q), m.accent, [0, length / 2 + 0.01, 0], [0, 0, 0], [1.25, 0.8, 0.8]))
    if (s < 0) {
      const paw = anchor('paw', 0.068)
      paw.position.set(0, length / 2 + 0.03, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- tail: thick at the base, tapering, lying on the floor and curving to +x ---------
  const tail = group('part:tail', [0.06, 0.1, -0.2])
  const joints: Vec3[] = [
    [0, 0, 0],
    [0.22, -0.02, -0.02],
    [0.38, -0.045, 0.15],
  ]
  const radii = [0.1, 0.078, 0.045]
  for (const i of [0, 1]) {
    // laid down with plain yaw and tilt (no roll), so the segment keeps a tight bounding box
    const [ax, ay, az] = joints[i]
    const [bx, by, bz] = joints[i + 1]
    const flat = Math.hypot(bx - ax, bz - az)
    const length = Math.hypot(flat, by - ay)
    tail.add(
      mesh(
        cylinder(radii[i + 1], radii[i], length, q),
        m.body,
        [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2],
        [0, Math.atan2(az - bz, bx - ax), -Math.PI / 2 + Math.atan2(by - ay, flat)],
      ),
    )
  }
  tail.add(mesh(sphere(radii[1], 'M', q), m.body, joints[1]))
  tail.add(mesh(sphere(radii[2], 'S', q), m.body, joints[2]))
  root.add(tail)

  // ---- seat: on the floor under the hips ----------------------------------------------
  root.add(anchor('seat', 0.58))
  return root
}

export const otter: CreatureModel = { id: 'otter', build: buildOtter }
