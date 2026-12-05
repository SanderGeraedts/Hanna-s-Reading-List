/**
 * Red panda (T-0027 Design §8.12; redrawn as a four-legged red panda like the red fox and the
 * capybara of T-0148, D-0114, at Hanna's ask of 29 November 2026; restyled as a felt toy,
 * Hanna 5 December 2026: `../felt.ts`).
 *
 * Built in its sit pose: haunches down, front legs straight, the long ringed tail curled round
 * the front paws. The walk and the sleep (curled up, the tail over its face) are made by moving
 * these same parts (`../animalPose.ts`), never by other meshes.
 *
 * The felt-toy look of Hanna's reference fox, as a red panda: a big round russet head about as
 * big as the body, a white muzzle with a small dark nose and a tiny smile, puffy white cheeks,
 * white eyebrow spots, dark russet tear marks under the big glossy eyes, wide-set ears with a
 * white rim and a dark inside, stubby legs in dark socks with rounded paws, and a big fluffy
 * tail ringed russet and cream with a dark russet tip.
 *
 * Primitives (37): body (level, inside a tilted group), 2 haunches; head, white muzzle, nose,
 * smile, 2 white cheeks, 2 white brow spots, 2 tear marks; 1 still ear (russet back, white
 * rim, dark inside), the twitching ear (the same three, its own part); 2 eyes + 2 highlights;
 * 4 legs (russet tube, dark sock, round paw); the tail: 5 overlapping rings, russet and cream, the tip dark russet.
 * Tagged `detail` (dropped on low): the brow spots and the dark inside of the ears.
 * Tagged `foot`: none (the legs are parts of their own and scale with the limbs).
 * Draw calls after the merge: 10 (body, head, head nose, eyes, ear, front leg L, front leg R,
 * hind leg L, hind leg R, tail). Triangles: see the model test's log.
 */
import * as THREE from 'three'
import { anchor, cone, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltLeg, feltNose, feltSmile } from '../felt'

type Vec3 = [number, number, number]

/** How far the body is tipped up from level when sitting (radians); the walk levels it. */
export const RED_PANDA_SIT_TILT = 0.9

export function buildRedPanda(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'red-panda'

  // ---- body: pivot at the hips; a stocky body drawn level and tipped up to sit --------------
  const body = group('part:body', [0, 0.2, -0.1])
  const level = group('level', [0, 0, 0], [-RED_PANDA_SIT_TILT, 0, 0])
  level.add(mesh(sphere(0.205, 'L', q), m.body, [0, 0.03, 0.19], [0, 0, 0], [1.05, 1.0, 1.4]))
  // round haunches
  for (const s of [-1, 1]) level.add(mesh(sphere(0.13, 'S', q), m.body, [s * 0.12, -0.03, 0.05], [0, 0, 0], [0.8, 1.1, 1.3]))
  body.add(level)
  // the neck: where the head meets the chest
  const neck = anchor('neck', 0.11)
  neck.position.set(0, 0.41, 0.15)
  neck.rotation.x = 0.25
  body.add(neck)
  // the upper back, between the shoulders, facing up and back
  const back = anchor('back', 0.4)
  back.position.set(0, 0.38, -0.03)
  back.rotation.set(0.61, Math.PI, 0)
  body.add(back)
  root.add(body)

  // ---- head: big and round, a little wider than tall; pivot where head meets body ----------
  const head = group('part:head', [0, 0.6, 0.07])
  const hc: Vec3 = [0, 0.1, 0]
  const hr: Vec3 = [0.255 * 1.12, 0.255 * 0.94, 0.255 * 0.94]
  head.add(mesh(sphere(0.255, 'L', q), m.body, hc, [0, 0, 0], [1.12, 0.94, 0.94]))
  const onFace = (x: number, y: number, lift = 0): Vec3 => [x, y, front(hc, hr, x, y) + lift]
  // the short white muzzle, nose and smile grow with the stage (`extra`: a cub's is shorter),
  // scaled from where they leave the face
  const snout = group('snout', [0, 0.035, 0.19])
  snout.userData.stageRole = 'extra'
  snout.add(mesh(sphere(0.09, 'S', q), m.belly, [0, 0, 0.04], [0, 0, 0], [1.2, 0.85, 0.95]))
  snout.add(feltNose(m, q, [0, 0.032, 0.118], 0.036))
  snout.add(feltSmile(m, q, [0, -0.028, 0.116], 0.05, -0.3))
  head.add(snout)
  for (const s of [-1, 1]) {
    // puffy white cheeks, wide on the lower sides of the face
    head.add(mesh(sphere(0.085, 'S', q), m.belly, onFace(s * 0.175, -0.0, -0.05), [0, s * 0.7, 0], [1.25, 0.95, 0.6]))
    // white brow spots above the eyes
    const brow = mesh(sphere(0.036, 'XS', q), m.belly, onFace(s * 0.105, 0.225, -0.006), [-0.45, s * 0.3, 0], [1.2, 0.72, 0.32])
    brow.userData.detail = true
    head.add(brow)
    // dark russet tear marks from under the eyes down to the cheeks
    head.add(mesh(sphere(0.03, 'XS', q), m.accent2, onFace(s * 0.118, 0.06, 0.0), [0, s * 0.4, s * 0.3], [0.7, 1.7, 0.4]))
  }
  // big, wide-set ears, a rounded triangle: russet back, a white rim round the front, dark
  // inside. The -x ear (the one nearer the camera) is its own part and twitches; the +x ear is still.
  for (const s of [-1, 1]) {
    const ear = group(s < 0 ? 'part:ear' : 'ear', [s * 0.18, 0.24, -0.02], [0, 0, -s * 0.5])
    ear.add(mesh(cone(0.11, 0.19, q), m.body, [0, 0.08, -0.012], [0, 0, 0], [1, 1, 0.6]))
    ear.add(mesh(cone(0.1, 0.17, q), m.belly, [0, 0.075, 0.012], [0, 0, 0], [1, 1, 0.5]))
    const inner = mesh(cone(0.065, 0.11, q), m.accent, [0, 0.055, 0.032], [0, 0, 0], [1, 1, 0.35])
    inner.userData.detail = true
    ear.add(inner)
    head.add(ear)
  }
  // eyes: big glossy beads with a white highlight
  const eyes = feltEyes(group('part:eyes', [0, 0.13, 0]), m, q, { x: 0.118, z: front(hc, hr, 0.118, 0.13) - 0.012, r: 0.054 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.255)
  headAnchor.position.set(0, 0.1, 0)
  // on the crown between the wide-set ears
  const hat = anchor('hat', 0.2)
  hat.position.set(0, 0.33, -0.02)
  // on the eye line, in front of the eyes
  const face = anchor('face', 0.29)
  face.position.set(0, 0.13, 0.235)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- front legs: pivot at the shoulders, straight down, stubby, dark socks, round paws ---
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.085, 0.4, 0.11])
    const at = feltLeg(leg, m, q, { r: 0.062, length: 0.364, sock: { slot: 'accent', share: 0.7 } })
    if (s < 0) {
      const paw = anchor('paw', 0.058)
      paw.position.set(...at)
      leg.add(paw)
    }
    root.add(leg)
  }

  // ---- hind legs: folded forward under the haunches when sitting ----------------------------
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:legBL' : 'part:legBR', [s * 0.14, 0.075, -0.12], [-1.45, 0, 0])
    feltLeg(leg, m, q, { r: 0.062, length: 0.21, sock: { slot: 'accent', share: 0.6 }, flat: 'z' })
    root.add(leg)
  }

  // ---- tail: long, thick and ringed, from the base of the back, curled round the paws ------
  // Pivot at the base; drawn pointing +z with a slight inward curve, then turned so it lies on
  // the floor along the +x side, its dark russet tip in front of the paws.
  const tail = group('part:tail', [0.1, 0.1, -0.24], [0, 0.3, 0])
  // the rings overlap, so the tail reads as one thick brush with bands, not a string of beads
  const rings: [Vec3, number, THREE.Material][] = [
    [[0, 0, 0.1], 0.105, m.body],
    [[0.0, 0.005, 0.2], 0.115, m.belly],
    [[-0.012, 0.01, 0.3], 0.118, m.body],
    [[-0.04, 0.01, 0.4], 0.11, m.belly],
    [[-0.085, 0.012, 0.505], 0.1, m.accent2],
  ]
  rings.forEach(([at, r, material], i) => tail.add(mesh(sphere(r, i % 2 ? 'S' : 'M', q), material, at, [0, -0.12 * i, 0], [0.95, 0.85, 0.95])))
  root.add(tail)

  // ---- seat: on the floor under the hips ----------------------------------------------------
  root.add(anchor('seat', 0.5))
  return root
}

export const redPanda: CreatureModel = { id: 'red-panda', build: buildRedPanda }
