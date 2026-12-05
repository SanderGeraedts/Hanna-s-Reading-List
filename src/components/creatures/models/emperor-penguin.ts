/**
 * Emperor penguin (T-0027 Design §8.13; restyled as a felt toy, Hanna 5 December 2026:
 * `../felt.ts`).
 *
 * The big one of the three penguins: taller and rounder than the others, a soft dark
 * grey-blue back and flippers, a pale-yellow cream front and black feet. The felt-toy look of
 * Hanna's reference fox, as an emperor: a big round black head, warm yellow-orange ear patches
 * low on the cheeks above the pale-yellow chest, big glossy eyes, and a longer slim beak,
 * a little down-curved, with an orange stripe along it.
 *
 * Primitives (18): body, front, 2 feet; head, 2 ear patches, beak, beak stripe; 2 eyes +
 * 2 highlights; 2 flippers; tail stub.
 * Nothing tagged `detail` (the patches carry the emperor). Tagged `foot`: the feet.
 * No `extra` meshes, no `satin`.
 * Draw calls after the merge: 7 (body, head, head beak, eyes, flipper L, flipper R, tail).
 * Taller than the family's usual head top: it is the big one of the three penguins, so its
 * head and flipper pivots sit higher than §5's.
 */
import * as THREE from 'three'
import { anchor, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltPatch } from '../felt'

type Vec3 = [number, number, number]

export function buildEmperorPenguin(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'emperor-penguin'

  // ---- body: big and round, pivot at its centre (0, 0.34, 0) -------------------------------
  const body = group('part:body', [0, 0.34, 0])
  const BC: Vec3 = [0, 0, 0]
  const BR: Vec3 = [0.341, 0.335, 0.295]
  body.add(mesh(sphere(0.31, 'L', q), m.body, BC, [0, 0, 0], [BR[0] / 0.31, BR[1] / 0.31, BR[2] / 0.31]))
  // the pale-yellow cream front from the chin down (the ear patches above fade into it)
  const FC: Vec3 = [0, -0.02, 0.19]
  const FR: Vec3 = [0.215, 0.28, 0.12]
  body.add(mesh(sphere(0.26, 'L', q), m.belly, FC, [0, 0, 0], [FR[0] / 0.26, FR[1] / 0.26, FR[2] / 0.26]))
  // black feet
  for (const s of [-1, 1]) {
    const foot = mesh(sphere(0.11, 'M', q), m.accent2, [s * 0.14, -0.3, 0.17], [0, s * 0.25, 0], [1.1, 0.48, 1.4])
    foot.userData.stageRole = 'foot'
    body.add(foot)
  }
  const neck = anchor('neck', 0.2)
  neck.position.set(0, 0.27, 0)
  body.add(neck)
  const back = anchor('back', 0.52)
  back.position.set(0, 0.04, -0.29)
  back.rotation.y = Math.PI
  body.add(back)
  root.add(body)

  // ---- head: big, round and black, high on the body; pivot (0, 0.65, 0.02) ------------------
  const head = group('part:head', [0, 0.65, 0.02])
  const HC: Vec3 = [0, 0.15, 0]
  const HR: Vec3 = [0.276, 0.255, 0.252]
  head.add(mesh(sphere(0.26, 'L', q), m.accent2, HC, [0, 0, 0], [HR[0] / 0.26, HR[1] / 0.26, HR[2] / 0.26]))
  // warm yellow-orange ear patches low on the sides of the head, behind the eyes
  for (const s of [-1, 1]) {
    head.add(feltPatch(m, 'accent', q, { c: HC, r: HR, x: s * 0.175, y: 0.05 }, { size: 0.08, stretch: [0.8, 1.45], flat: 0.3, turn: -s * 0.35 }))
  }
  // the longer slim beak, a little down-curved, the orange stripe along its lower side
  const beak = group('beak', [0, 0.1, front(HC, HR, 0, 0.1) + 0.05], [0.2, 0, 0])
  beak.add(mesh(sphere(0.03, 'S', q), m.nose, [0, 0, 0], [0, 0, 0], [1.05, 0.85, 3.1]))
  beak.add(mesh(sphere(0.018, 'XS', q), m.accent, [0, -0.013, -0.01], [0, 0, 0], [1.3, 0.6, 3.3]))
  head.add(beak)
  // eyes: big glossy beads with a white highlight
  const eyeX = 0.105
  const eyeY = 0.18
  const eyes = feltEyes(group('part:eyes', [0, eyeY, 0]), m, q, { x: eyeX, z: front(HC, HR, eyeX, eyeY) - 0.01, r: 0.048 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.26)
  headAnchor.position.set(...HC)
  const hat = anchor('hat', 0.28)
  hat.position.set(0, HC[1] + HR[1], 0)
  const face = anchor('face', 0.29)
  face.position.set(0, eyeY, front(HC, HR, 0, eyeY))
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- flippers: soft rounded paddles down the sides, a little out -------------------------
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.31, 0.52, 0])
    const limb = group('limb', [0, 0, 0], [0, 0, s * 0.3])
    limb.add(mesh(sphere(0.11, 'M', q), m.body, [0, -0.135, 0], [0, 0, 0], [0.4, 1.5, 0.85]))
    if (s < 0) {
      const paw = anchor('paw', 0.06)
      paw.position.set(0, -0.28, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- tail: a short soft stub on the floor behind ---------------------------------------
  const tail = group('part:tail', [0, 0.08, -0.25])
  tail.add(mesh(sphere(0.075, 'S', q), m.body, [0, -0.02, -0.04], [0.3, 0, 0], [0.95, 0.5, 1.35]))
  root.add(tail)

  // ---- seat ---------------------------------------------------------------------------
  root.add(anchor('seat', 0.66))
  return root
}

export const emperorPenguin: CreatureModel = { id: 'emperor-penguin', build: buildEmperorPenguin }
