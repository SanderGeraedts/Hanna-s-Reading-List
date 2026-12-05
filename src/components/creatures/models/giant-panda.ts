/**
 * Giant panda (T-0027 Design §8.10; restyled as a felt toy, Hanna 5 December 2026: `../felt.ts`).
 *
 * Sitting up like a plush toy: a soft round white body, black felt arms and black round feet
 * like socks, and the black band over the shoulders joining the arms. The felt-toy look of
 * Hanna's reference fox, as a panda: a big round white head, black round ears, black teardrop
 * eye patches with the big glossy eye inside each, a small cream muzzle with a small black
 * nose and a tiny smile, and a tiny white tail.
 *
 * Primitives (22): body, tummy, shoulder band, 2 feet; head, muzzle, nose,
 * smile, 2 ears, 2 eye patches; 2 eyes + 2 highlights; 2 arms + 2 paws; tail ball.
 * Tagged `detail`: nothing (every marking carries the panda).
 * Tagged `foot`: the feet. No `extra` meshes, no `satin`.
 * Draw calls after the merge: 7 (body, head, head nose, eyes, arm L, arm R, tail).
 */
import * as THREE from 'three'
import { anchor, capsule, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltNose, feltSmile } from '../felt'

type Vec3 = [number, number, number]

export function buildGiantPanda(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'giant-panda'

  // ---- body: pivot at the body centre (0, 0.31, 0); a soft round plush body -----------------
  const body = group('part:body', [0, 0.31, 0])
  body.add(mesh(sphere(0.28, 'L', q), m.body, [0, -0.01, 0], [0, 0, 0], [1.04, 1.06, 0.9]))
  // the lighter cream tummy
  body.add(mesh(sphere(0.18, 'M', q), m.belly, [0, -0.05, 0.17], [0, 0, 0], [0.95, 1.05, 0.56]))
  // the black band over the shoulders and round the back, running into the arms
  body.add(mesh(sphere(0.28, 'M', q), m.accent, [0, 0.12, -0.01], [0.12, 0, 0], [1.06, 0.46, 0.98]))
  // big round black feet sticking out in front, like black socks
  for (const s of [-1, 1]) {
    const foot = mesh(sphere(0.11, 'M', q), m.accent, [s * 0.16, -0.24, 0.19], [0, s * 0.15, 0], [1.05, 0.68, 1.35])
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

  // ---- head: big and round, a little wider than tall; pivot where head meets body ---------
  const head = group('part:head', [0, 0.56, 0.02])
  const HC: Vec3 = [0, 0.1, 0.01]
  const HR: Vec3 = [0.3, 0.26, 0.255]
  head.add(mesh(sphere(0.27, 'L', q), m.body, HC, [0, 0, 0], [HR[0] / 0.27, HR[1] / 0.27, HR[2] / 0.27]))
  const onFace = (x: number, y: number, lift = 0): Vec3 => [x, y, front(HC, HR, x, y) + lift]
  // black round ears, high and a little apart, flattened like felt
  for (const s of [-1, 1]) {
    head.add(mesh(sphere(0.1, 'S', q), m.accent, [s * 0.2, 0.32, -0.02], [0, 0, -s * 0.2], [1, 1, 0.62]))
  }
  // black teardrop eye patches, slanting down and out; the glossy eyes sit inside them
  for (const s of [-1, 1]) {
    head.add(mesh(sphere(0.076, 'M', q), m.accent, onFace(s * 0.114, 0.103, -0.012), [0, s * 0.42, s * 0.55], [0.92, 1.3, 0.38]))
  }
  // the small cream muzzle, a small black nose on it and the tiny smile under it
  head.add(mesh(sphere(0.085, 'S', q), m.belly, onFace(0, 0.015, -0.055), [0, 0, 0], [1.25, 0.78, 0.85]))
  head.add(feltNose(m, q, onFace(0, 0.055, 0.004), 0.033))
  head.add(feltSmile(m, q, onFace(0, 0.004, 0.012), 0.05, -0.3))
  // eyes: big glossy beads with a white highlight, inside the patches
  const eyes = feltEyes(group('part:eyes', [0, 0.12, 0]), m, q, { x: 0.112, z: front(HC, HR, 0.112, 0.12) - 0.006, r: 0.05 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.27)
  headAnchor.position.set(0, 0.1, 0.01)
  const hat = anchor('hat', 0.2)
  hat.position.set(0, 0.36, 0.01)
  const face = anchor('face', 0.3)
  face.position.set(0, 0.12, 0.27)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- arms: black, pivot at the shoulders, stubby, resting on the tummy, rounded paws -----
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.205, 0.42, 0.12])
    const limb = group('limb', [-s * 0.01, -0.06, 0.03], [-0.9, 0, s * 0.75])
    limb.add(mesh(capsule(0.075, 0.13, q), m.accent))
    limb.add(mesh(sphere(0.084, 'S', q), m.accent, [0, -0.12, 0.005], [0, 0, 0], [1.05, 0.9, 1.05]))
    if (s < 0) {
      const paw = anchor('paw', 0.08)
      paw.position.set(0, -0.14, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- tail: a tiny white ball low on the back -----------------------------------------
  const tail = group('part:tail', [0, 0.11, -0.25])
  tail.add(mesh(sphere(0.05, 'S', q), m.body, [0, 0, -0.01]))
  root.add(tail)

  // ---- seat: on the floor under the hips ----------------------------------------------
  root.add(anchor('seat', 0.58))
  return root
}

export const giantPanda: CreatureModel = { id: 'giant-panda', build: buildGiantPanda }
