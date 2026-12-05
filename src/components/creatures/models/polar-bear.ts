/**
 * Polar bear (T-0027 Design §8.11; restyled as a felt toy, Hanna 5 December 2026: `../felt.ts`).
 *
 * Sitting up like a plush toy: a soft heavy cream-white body with a lighter tummy, big round
 * paws in front with stitched toes, stubby arms resting on the tummy with big round paws. The
 * felt-toy look of Hanna's reference fox, as a polar bear: a big round head, small round ears
 * with a warmer inside, big glossy eyes, a long-ish lighter snout with a dark nose on its tip
 * and a tiny smile under it, and a tiny tail.
 *
 * Primitives (25): body, tummy, 2 feet + 4 toe stitches; head, snout, nose, smile, 2 ears +
 * 2 inner ears; 2 eyes + 2 highlights; 2 arms + 2 paws; tail ball.
 * Tagged `detail` (dropped on low): inner ears, toe stitches.
 * Tagged `foot`: the feet. `extra`: the snout (a cub's is shorter). No `satin`.
 * Draw calls after the merge: 7 (body, head, head nose, eyes, arm L, arm R, tail).
 */
import * as THREE from 'three'
import { anchor, capsule, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltNose, feltSmile, feltStitch } from '../felt'

type Vec3 = [number, number, number]

export function buildPolarBear(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'polar-bear'

  // ---- body: pivot at the body centre (0, 0.31, 0); heavy and round ------------------------
  const body = group('part:body', [0, 0.31, 0])
  body.add(mesh(sphere(0.29, 'L', q), m.body, [0, -0.01, 0], [0, 0, 0], [1.06, 1.06, 0.9]))
  // the lighter tummy
  body.add(mesh(sphere(0.19, 'M', q), m.belly, [0, -0.04, 0.18], [0, 0, 0], [0.98, 1.08, 0.56]))
  // big round paws sticking out in front, two toes stitched on each
  for (const s of [-1, 1]) {
    const foot = group('foot', [s * 0.175, -0.235, 0.2])
    foot.userData.stageRole = 'foot'
    foot.add(mesh(sphere(0.125, 'M', q), m.body, [0, 0, 0], [0, s * 0.12, 0], [1.08, 0.64, 1.32]))
    for (const x of [-0.035, 0.035]) {
      const toe = feltStitch(m, 'accent', [
        [x, 0.058, 0.085],
        [x * 1.15, 0.024, 0.16],
      ])
      toe.traverse((o) => (o.userData.detail = true))
      foot.add(toe)
    }
    body.add(foot)
  }
  const neck = anchor('neck', 0.19)
  neck.position.set(0, 0.25, 0)
  body.add(neck)
  const back = anchor('back', 0.5)
  back.position.set(0, 0.05, -0.261)
  back.rotation.y = Math.PI
  body.add(back)
  root.add(body)

  // ---- head: big and round, a little wider than tall; pivot where head meets body ---------
  const head = group('part:head', [0, 0.56, 0.02])
  const HC: Vec3 = [0, 0.1, 0.01]
  const HR: Vec3 = [0.295, 0.26, 0.25]
  head.add(mesh(sphere(0.27, 'L', q), m.body, HC, [0, 0, 0], [HR[0] / 0.27, HR[1] / 0.27, HR[2] / 0.27]))
  // small round ears, set wide and high, a warmer inside
  for (const s of [-1, 1]) {
    const ear = group('ear', [s * 0.2, 0.32, -0.02], [0, 0, -s * 0.25])
    ear.add(mesh(sphere(0.072, 'M', q), m.body, [0, 0, 0], [0, 0, 0], [1, 1, 0.62]))
    const inner = mesh(sphere(0.045, 'XS', q), m.accent2, [0, -0.006, 0.03], [0, 0, 0], [1, 1, 0.42])
    inner.userData.detail = true
    ear.add(inner)
    head.add(ear)
  }
  // the long-ish rounded snout in a lighter cream, the dark nose on its tip, the tiny smile
  // under it; it grows with the stage (`extra`: a cub's is shorter), scaled from the face
  const snout = group('snout', [0, 0.02, 0.2])
  snout.userData.stageRole = 'extra'
  snout.add(mesh(sphere(0.1, 'M', q), m.belly, [0, 0, 0.055], [0.08, 0, 0], [1.08, 0.78, 1.15]))
  snout.add(feltNose(m, q, [0, 0.042, 0.158], 0.036))
  snout.add(feltSmile(m, q, [0, -0.025, 0.14], 0.05, -0.45))
  head.add(snout)
  // eyes: big glossy beads with a white highlight, above the snout
  const eyes = feltEyes(group('part:eyes', [0, 0.14, 0]), m, q, { x: 0.112, z: front(HC, HR, 0.112, 0.14) - 0.012, r: 0.048 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.27)
  headAnchor.position.set(0, 0.1, 0.01)
  const hat = anchor('hat', 0.24)
  hat.position.set(0, 0.36, 0.01)
  const face = anchor('face', 0.3)
  face.position.set(0, 0.14, 0.26)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- arms: pivot at the shoulders, stubby, resting on the tummy, big round paws ----------
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.22, 0.42, 0.13])
    const limb = group('limb', [-s * 0.01, -0.06, 0.03], [-0.9, 0, s * 0.75])
    limb.add(mesh(capsule(0.078, 0.12, q), m.body))
    limb.add(mesh(sphere(0.092, 'S', q), m.body, [0, -0.12, 0.005], [0, 0, 0], [1.08, 0.9, 1.08]))
    if (s < 0) {
      const paw = anchor('paw', 0.085)
      paw.position.set(0, -0.14, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- tail: a tiny ball low on the back -----------------------------------------------
  const tail = group('part:tail', [0, 0.11, -0.255])
  tail.add(mesh(sphere(0.05, 'S', q), m.body, [0, 0, -0.01]))
  root.add(tail)

  // ---- seat: on the floor under the hips ----------------------------------------------
  root.add(anchor('seat', 0.63))
  return root
}

export const polarBear: CreatureModel = { id: 'polar-bear', build: buildPolarBear }
