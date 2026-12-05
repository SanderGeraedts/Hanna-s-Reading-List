/**
 * Platypus (T-0027 Design §8.8; restyled as a felt toy, Hanna 5 December 2026: `../felt.ts`).
 *
 * Sitting up like a plush toy: a soft brown barrel body with a lighter tummy, wide flat grey
 * webbed feet with stitched toes in front, stubby arms with small webbed paws resting on the
 * tummy, and the flat paddle tail on the floor behind, its lighter underside showing at the
 * edge. The felt-toy look of Hanna's reference fox, as a platypus: a big round brown head (no
 * ears), small glossy eyes, and a wide flat soft-grey bill with two nostril dots on top.
 *
 * Primitives (24): body, tummy, 2 feet + 6 toe stitches; head, bill, 2 nostrils; 2 eyes + 2
 * highlights; 2 arms + 2 webbed paws; paddle tail (top and lighter underside).
 * Tagged `detail` (dropped on low): the toe stitches.
 * Tagged `foot`: the feet. No `extra` meshes, no `satin`.
 * Draw calls after the merge: 8 on high (body, body nose: the toe stitches, head, head nose,
 * eyes, arm L, arm R, tail), 7 on low (the stitches are `detail`).
 *
 * No ears, so the head pivot and eyes sit 0.06 higher than the cat's to reach the family
 * height.
 */
import * as THREE from 'three'
import { anchor, capsule, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltBlock, feltCreature, feltEyes, feltStitch } from '../felt'

type Vec3 = [number, number, number]

export function buildPlatypus(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'platypus'

  // ---- body: pivot at the body centre (0, 0.31, 0); a wide, slightly taller barrel ----------
  const body = group('part:body', [0, 0.31, 0])
  body.add(mesh(sphere(0.28, 'L', q), m.body, [0, 0.02, 0], [0, 0, 0], [1.1, 1.15, 0.9]))
  // the lighter tummy
  body.add(mesh(sphere(0.19, 'M', q), m.belly, [0, -0.02, 0.18], [0, 0, 0], [1, 1.2, 0.56]))
  // wide flat webbed feet, toes turned a little outward, three toes stitched on each
  for (const s of [-1, 1]) {
    const foot = group('foot', [s * 0.19, -0.255, 0.2], [0, s * 0.3, 0])
    foot.userData.stageRole = 'foot'
    foot.add(mesh(sphere(0.12, 'M', q), m.accent2, [0, 0, 0], [0, 0, 0], [1.2, 0.42, 1.35]))
    for (const x of [-0.05, 0, 0.05]) {
      const toe = feltStitch(m, 'nose', [
        [x * 0.7, 0.045, 0.06],
        [x, 0.026, 0.145],
      ])
      toe.traverse((o) => (o.userData.detail = true))
      foot.add(toe)
    }
    body.add(foot)
  }
  const neck = anchor('neck', 0.18)
  neck.position.set(0, 0.31, 0)
  body.add(neck)
  const back = anchor('back', 0.52)
  back.position.set(0, 0.08, -0.255)
  back.rotation.y = Math.PI
  body.add(back)
  root.add(body)

  // ---- head: big and round, no ears; pivot where head meets body (0, 0.62, 0.02) ------------
  const head = group('part:head', [0, 0.62, 0.02])
  const HC: Vec3 = [0, 0.095, 0.01]
  const HR: Vec3 = [0.28, 0.25, 0.245]
  head.add(mesh(sphere(0.26, 'L', q), m.body, HC, [0, 0, 0], [HR[0] / 0.26, HR[1] / 0.26, HR[2] / 0.26]))
  // the wide flat soft bill: a rounded felt block, sticking out below the eyes and tipped
  // down a little at the front, two dark nostril dots on top near the tip
  head.add(mesh(feltBlock(0.13, 'M', q, 0.72), m.accent, [0, 0.02, 0.29], [0.1, 0, 0], [1.38, 0.3, 1.02]))
  for (const s of [-1, 1]) {
    head.add(mesh(sphere(0.012, 'XS', q), m.nose, [s * 0.038, 0.052, 0.36], [0.1, 0, 0], [1, 0.55, 1.3]))
  }
  // eyes: small glossy beads with a white highlight, above the bill
  const eyes = feltEyes(group('part:eyes', [0, 0.135, 0]), m, q, { x: 0.105, z: front(HC, HR, 0.105, 0.135) - 0.008, r: 0.04 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.26)
  headAnchor.position.set(0, 0.095, 0.01)
  const hat = anchor('hat', 0.32)
  hat.position.set(0, 0.34, 0.01)
  const face = anchor('face', 0.28)
  face.position.set(0, 0.135, 0.25)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- arms: pivot at the shoulders, stubby, resting on the tummy, small webbed paws -------
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.23, 0.46, 0.13])
    const limb = group('limb', [-s * 0.01, -0.06, 0.03], [-0.9, 0, s * 0.75])
    limb.add(mesh(capsule(0.07, 0.12, q), m.body))
    limb.add(mesh(sphere(0.08, 'S', q), m.accent2, [0, -0.12, 0.005], [0, 0, 0], [1.2, 0.8, 0.9]))
    if (s < 0) {
      const paw = anchor('paw', 0.075)
      paw.position.set(0, -0.14, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- tail: a flat paddle on the floor, out behind and round to +x, the tip lifted a little
  const tail = group('part:tail', [0.08, 0.045, -0.1])
  const paddle = group('paddle', [0.188, 0, -0.093], [0, 2.03, 0])
  paddle.add(mesh(sphere(0.14, 'M', q), m.body, [0, 0.008, 0], [-0.08, 0, 0], [0.92, 0.26, 1.5]))
  // the lighter underside, peeping out round the edge
  paddle.add(mesh(sphere(0.14, 'M', q), m.belly, [0, -0.012, 0.01], [-0.08, 0, 0], [0.95, 0.2, 1.52]))
  tail.add(paddle)
  root.add(tail)

  // ---- seat: on the floor under the hips ----------------------------------------------
  root.add(anchor('seat', 0.65))
  return root
}

export const platypus: CreatureModel = { id: 'platypus', build: buildPlatypus }
