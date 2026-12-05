/**
 * Axolotl (T-0027 Design §8.16; restyled as a felt toy, Hanna 5 December 2026: `../felt.ts`).
 *
 * Sitting up like a plush toy: a soft pink body with a paler tummy, little stubby legs and
 * arms, and a flat finned tail on the floor behind, its pale fin standing up along the top.
 * The felt-toy look of Hanna's reference fox, as an axolotl: a big wide round pink head with a
 * wide smile, tiny glossy eyes set far apart, and three feathery gill
 * fronds a side in darker pink, each with a pale stitched vein up the middle like a feather.
 *
 * Primitives (28): body, tummy, 2 feet; head, smile; 6 fronds + 6 vein stitches;
 * 2 eyes + 2 highlights; 2 arms + 2 paws; tail: core and fin.
 * Tagged `detail` (dropped on low): the vein stitches. Tagged `extra`: the gill fronds (with
 * their veins). Tagged `foot`: the feet. No `satin`. No ears and no nose (the nose slot is
 * unused).
 * Draw calls after the merge: 6 (body, head, eyes, arm L, arm R, tail).
 */
import * as THREE from 'three'
import { anchor, capsule, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltSmile, feltStitch } from '../felt'

type Vec3 = [number, number, number]

export function buildAxolotl(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'axolotl'

  // ---- body: pivot at the body centre (0, 0.31, 0); a soft round plush body -----------------
  const body = group('part:body', [0, 0.31, 0])
  body.add(mesh(sphere(0.28, 'L', q), m.body, [0, -0.01, 0], [0, 0, 0], [1.04, 1.04, 0.9]))
  // the paler tummy
  body.add(mesh(sphere(0.18, 'M', q), m.belly, [0, -0.05, 0.17], [0, 0, 0], [0.95, 1.05, 0.56]))
  // little stubby round feet in front
  for (const s of [-1, 1]) {
    const foot = mesh(sphere(0.095, 'S', q), m.body, [s * 0.16, -0.25, 0.18], [0, s * 0.2, 0], [1.1, 0.62, 1.3])
    foot.userData.stageRole = 'foot'
    body.add(foot)
  }
  const neck = anchor('neck', 0.18)
  neck.position.set(0, 0.25, 0)
  body.add(neck)
  const back = anchor('back', 0.48)
  back.position.set(0, 0.05, -0.255)
  back.rotation.y = Math.PI
  body.add(back)
  root.add(body)

  // ---- head: big, wide and round; pivot where head meets body -------------------------------
  const head = group('part:head', [0, 0.56, 0.02])
  const HC: Vec3 = [0, 0.095, 0.01]
  const HR: Vec3 = [0.33, 0.25, 0.25]
  head.add(mesh(sphere(0.26, 'L', q), m.body, HC, [0, 0, 0], [HR[0] / 0.26, HR[1] / 0.26, HR[2] / 0.26]))
  // the wide smile, low on the face
  head.add(feltSmile(m, q, [0, 0.04, front(HC, HR, 0, 0.04) + 0.03], 0.13, -0.25))
  // three feathery gill fronds a side, fanning out and up from behind the cheeks
  const fronds: [number, number][] = [
    [0.35, 0.19], // [angle from straight up, length of the frond]
    [0.98, 0.2],
    [1.6, 0.16],
  ]
  for (const s of [-1, 1]) {
    const gills = group('gills', [s * 0.27, 0.215, 0.0], [-0.1, s * 0.25, 0])
    for (const [angle, length] of fronds) {
      const frond = group('frond', [0, 0, 0], [0, 0, -s * angle])
      frond.userData.stageRole = 'extra'
      frond.add(mesh(sphere(0.05, 'S', q), m.accent, [0, length / 2, 0], [0, 0, 0], [1, (length / 2 + 0.01) / 0.05, 0.45]))
      // the pale vein up the middle, on the frond's front, like a feather's
      const lift = 0.05 * 0.45 + 0.002
      const vein = feltStitch(
        m,
        'belly',
        [
          [0, length * 0.12, lift * 0.85],
          [0, length * 0.86, lift * 0.85],
        ],
        0.0055,
      )
      vein.traverse((o) => (o.userData.detail = true))
      frond.add(vein)
      gills.add(frond)
    }
    head.add(gills)
  }
  // eyes: tiny glossy beads with a white highlight, set far apart
  const eyeY = 0.125
  const eyeX = 0.165
  const eyes = feltEyes(group('part:eyes', [0, eyeY, 0]), m, q, { x: eyeX, z: front(HC, HR, eyeX, eyeY) - 0.006, r: 0.033 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.27)
  headAnchor.position.set(...HC)
  const hat = anchor('hat', 0.4)
  hat.position.set(0, HC[1] + HR[1], 0.01)
  const face = anchor('face', 0.31)
  face.position.set(0, eyeY, front(HC, HR, 0, eyeY))
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- arms: pivot at the shoulders, stubby, resting on the tummy, rounded paws -------------
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.205, 0.42, 0.12])
    const limb = group('limb', [-s * 0.01, -0.06, 0.03], [-0.9, 0, s * 0.75])
    limb.add(mesh(capsule(0.066, 0.1, q), m.body))
    limb.add(mesh(sphere(0.074, 'S', q), m.body, [0, -0.1, 0.005], [0, 0, 0], [1.1, 0.85, 1.05]))
    if (s < 0) {
      const paw = anchor('paw', 0.075)
      paw.position.set(0, -0.12, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- tail: flat and upright on the floor behind, out to +x, with a pale fin along the top -
  const tail = group('part:tail', [0.1, 0.09, -0.18])
  const sweep = group('tail-sweep', [0.12, 0, -0.06], [0, 2.18, 0])
  sweep.add(mesh(sphere(0.09, 'M', q), m.body, [0, 0, 0], [0, 0, 0], [0.5, 0.85, 2.3]))
  sweep.add(mesh(sphere(0.09, 'M', q), m.belly, [0, 0.04, 0.03], [0, 0, 0], [0.2, 1.35, 2.35]))
  tail.add(sweep)
  root.add(tail)

  // ---- seat: on the floor under the hips ----------------------------------------------------
  root.add(anchor('seat', 0.58))
  return root
}

export const axolotl: CreatureModel = { id: 'axolotl', build: buildAxolotl }
