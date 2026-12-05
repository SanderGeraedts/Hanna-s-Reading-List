/**
 * Adélie penguin (T-0027 Design §8.5; restyled as a felt toy, Hanna 5 December 2026: `../felt.ts`).
 *
 * The small round one of the three penguins: a soft round egg of a body, a charcoal back and
 * head with a cream-white front, short rounded flippers and flat pink feet. The felt-toy look
 * of Hanna's reference fox, as an Adélie: a big round head, a white felt ring round each big
 * glossy eye (what makes it an Adélie), a small rounded dark beak, and a tiny tail stub.
 *
 * Primitives (17): body, white front, 2 feet; head, 2 eye rings, beak; 2 eyes + 2 highlights;
 * 2 flippers; tail stub.
 * Nothing tagged `detail`: the eye rings are what make it an Adélie, so they stay on low.
 * Tagged `foot`: the feet. No `extra` meshes, no `satin`.
 * Draw calls after the merge: 7 (body, head, head beak, eyes, flipper L, flipper R, tail).
 */
import * as THREE from 'three'
import { anchor, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes } from '../felt'

type Vec3 = [number, number, number]

export function buildAdeliePenguin(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'adelie-penguin'

  // ---- body: a soft round egg, pivot at its centre (0, 0.33, 0) ----------------------------
  const body = group('part:body', [0, 0.33, 0])
  body.add(mesh(sphere(0.3, 'L', q), m.body, [0, 0, 0], [0, 0, 0], [1.04, 1, 0.92]))
  // the cream-white front from the chin down, standing well proud of the dark felt
  body.add(mesh(sphere(0.25, 'L', q), m.belly, [0, -0.03, 0.16], [0, 0, 0], [0.84, 1, 0.52]))
  // flat pink feet, a little turned out
  for (const s of [-1, 1]) {
    const foot = mesh(sphere(0.1, 'M', q), m.accent2, [s * 0.12, -0.285, 0.17], [0, s * 0.3, 0], [1.15, 0.48, 1.45])
    foot.userData.stageRole = 'foot'
    body.add(foot)
  }
  const neck = anchor('neck', 0.2)
  neck.position.set(0, 0.24, 0)
  body.add(neck)
  const back = anchor('back', 0.5)
  back.position.set(0, 0.03, -0.276)
  back.rotation.y = Math.PI
  body.add(back)
  root.add(body)

  // ---- head: big, round and all dark; pivot where head meets body ---------------------------
  const head = group('part:head', [0, 0.57, 0.02])
  const HC: Vec3 = [0, 0.15, 0]
  const HR: Vec3 = [0.285, 0.262, 0.258]
  head.add(mesh(sphere(0.27, 'L', q), m.body, HC, [0, 0, 0], [HR[0] / 0.27, HR[1] / 0.27, HR[2] / 0.27]))
  // the white felt ring round each eye: a flat disc on the face, the eye in its middle
  const eyeX = 0.105
  const eyeY = 0.165
  const eyeZ = front(HC, HR, eyeX, eyeY)
  for (const s of [-1, 1]) {
    head.add(mesh(sphere(0.078, 'S', q), m.accent, [s * eyeX, eyeY, eyeZ - 0.006], [0, s * 0.38, 0], [1, 1.05, 0.3]))
  }
  // the small rounded dark beak, a little down
  head.add(mesh(sphere(0.042, 'S', q), m.nose, [0, 0.07, front(HC, HR, 0, 0.07) + 0.006], [0.15, 0, 0], [1.15, 0.8, 1.45]))
  // eyes: big glossy beads with a white highlight, in the rings
  const eyes = feltEyes(group('part:eyes', [0, eyeY, 0]), m, q, { x: eyeX, z: eyeZ + 0.004, r: 0.05 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.27)
  headAnchor.position.set(...HC)
  const hat = anchor('hat', 0.28)
  hat.position.set(0, HC[1] + HR[1], 0)
  const face = anchor('face', 0.29)
  face.position.set(0, eyeY, front(HC, HR, 0, eyeY))
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- flippers: pivot at the shoulders, soft rounded paddles down the sides, a little out ---
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.285, 0.48, 0])
    const limb = group('limb', [0, 0, 0], [0, 0, s * 0.3])
    limb.add(mesh(sphere(0.1, 'M', q), m.body, [0, -0.12, 0], [0, 0, 0], [0.42, 1.45, 0.85]))
    if (s < 0) {
      const paw = anchor('paw', 0.06)
      paw.position.set(0, -0.25, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- tail: a short soft stub on the floor behind ---------------------------------------
  const tail = group('part:tail', [0, 0.09, -0.24])
  tail.add(mesh(sphere(0.07, 'S', q), m.body, [0, -0.02, -0.04], [0.3, 0, 0], [0.9, 0.5, 1.4]))
  root.add(tail)

  // ---- seat: on the floor under the hips ----------------------------------------------
  root.add(anchor('seat', 0.6))
  return root
}

export const adeliePenguin: CreatureModel = { id: 'adelie-penguin', build: buildAdeliePenguin }
