/**
 * Red panda (T-0027 Design §8.12; redrawn as a four-legged red panda like the red fox and the
 * capybara of T-0148, D-0114, at Hanna's ask of 29 November 2026: real animal shapes, still cute).
 *
 * Built in its sit pose: haunches down, front legs straight, the long ringed tail curled round
 * the front paws. The walk and the sleep (curled up, the tail over its face) are made by moving
 * these same parts (`../animalPose.ts`), never by other meshes.
 *
 * Primitives (33): stocky body (level, inside a tilted group), 2 haunches; round head, short
 * white muzzle, nose, 2 white cheek patches, 2 white brow spots, 2 russet tear marks, 2 blush;
 * 1 still ear (russet back, white rim, dark inside), the twitching ear (the same three, its own
 * part); 2 eyes + 2 glints; 2 front legs and 2 hind legs, dark all the way down with round paws;
 * the tail: 5 overlapping bushy rings, russet and dark russet, the tip dark.
 * Tagged `detail` (dropped on low): the brow spots and the dark inside of the ears.
 * Tagged `foot`: none (the legs are parts of their own and scale with the limbs).
 * Draw calls after the merge: 11 (body, head, head nose, head blush, eyes, ear, front leg L,
 * front leg R, hind leg L, hind leg R, tail). Triangles: see the model test's log.
 */
import * as THREE from 'three'
import { anchor, capsule, cone, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'

type Vec3 = [number, number, number]

/** How far the body is tipped up from level when sitting (radians); the walk levels it. */
export const RED_PANDA_SIT_TILT = 0.9

export function buildRedPanda(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = new THREE.Group()
  root.name = 'red-panda'

  // ---- body: pivot at the hips; a stocky body drawn level and tipped up to sit --------------
  const body = group('part:body', [0, 0.2, -0.1])
  const level = group('level', [0, 0, 0], [-RED_PANDA_SIT_TILT, 0, 0])
  level.add(mesh(sphere(0.215, 'L', q), m.body, [0, 0.03, 0.19], [0, 0, 0], [1.08, 1.0, 1.42]))
  // round haunches
  for (const s of [-1, 1]) level.add(mesh(sphere(0.135, 'S', q), m.body, [s * 0.125, -0.03, 0.04], [0, 0, 0], [0.78, 1.1, 1.3]))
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

  // ---- head: round, a little wider than tall; pivot where head meets body -------------------
  const head = group('part:head', [0, 0.6, 0.07])
  const hc: Vec3 = [0, 0.12, 0]
  const hr: Vec3 = [0.23 * 1.12, 0.23 * 0.95, 0.23 * 0.95]
  head.add(mesh(sphere(0.23, 'L', q), m.body, hc, [0, 0, 0], [1.12, 0.95, 0.95]))
  // a short white muzzle with a dark nose; it grows with the stage (`extra`: a cub's is shorter)
  const snout = group('snout', [0, 0.05, 0.17])
  snout.userData.stageRole = 'extra'
  snout.add(mesh(sphere(0.09, 'S', q), m.belly, [0, 0, 0.04], [0.1, 0, 0], [1.15, 0.8, 1.0]))
  snout.add(mesh(sphere(0.032, 'S', q), m.nose, [0, 0.025, 0.125], [0, 0, 0], [1.25, 0.85, 0.8]))
  head.add(snout)
  for (const s of [-1, 1]) {
    // white cheek patches, wide on the sides of the face
    head.add(mesh(sphere(0.07, 'XS', q), m.belly, [s * 0.165, 0.04, front(hc, hr, s * 0.165, 0.04) - 0.02], [0, s * 0.75, 0], [1.1, 0.95, 0.45]))
    // white brow spots above the eyes
    const brow = mesh(sphere(0.034, 'XS', q), m.belly, [s * 0.1, 0.225, front(hc, hr, s * 0.1, 0.225) - 0.004], [-0.4, s * 0.3, 0], [1.15, 0.7, 0.3])
    brow.userData.detail = true
    head.add(brow)
    // russet tear marks from the eyes down to the muzzle
    head.add(mesh(sphere(0.028, 'XS', q), m.accent2, [s * 0.112, 0.07, front(hc, hr, s * 0.112, 0.07) + 0.002], [0, s * 0.4, s * 0.3], [0.65, 1.8, 0.4]))
    // blush, just below and behind each eye
    head.add(mesh(sphere(0.045, 'XS', q), m.blush, [s * 0.17, 0.085, front(hc, hr, s * 0.17, 0.085) + 0.004], [0, s * 0.7, 0], [1, 0.7, 0.3]))
  }
  // big, wide-set ears, a rounded triangle: russet back, a white rim round the front, dark
  // inside. The -x ear (the one nearer the camera) is its own part and twitches; the +x ear is still.
  for (const s of [-1, 1]) {
    const ear = group(s < 0 ? 'part:ear' : 'ear', [s * 0.17, 0.25, -0.02], [0, 0, -s * 0.55])
    ear.add(mesh(cone(0.1, 0.17, q), m.body, [0, 0.07, -0.012], [0, 0, 0], [1, 1, 0.7]))
    ear.add(mesh(cone(0.092, 0.155, q), m.belly, [0, 0.068, 0.014], [0, 0, 0], [1, 1, 0.55]))
    const inner = mesh(cone(0.06, 0.1, q), m.accent2, [0, 0.05, 0.036], [0, 0, 0], [1, 1, 0.4])
    inner.userData.detail = true
    ear.add(inner)
    head.add(ear)
  }
  // eyes: the family's eyes, big and glossy with a white glint
  const eyes = group('part:eyes', [0, 0.14, 0])
  for (const s of [-1, 1]) {
    eyes.add(mesh(sphere(0.04, 'S', q), m.eye, [s * 0.1, 0, 0.188]))
    eyes.add(mesh(sphere(0.012, 'XS', q), m.glint, [s * 0.112, 0.014, 0.219]))
  }
  head.add(eyes)
  const headAnchor = anchor('head', 0.23)
  headAnchor.position.set(0, 0.12, 0)
  // on the crown between the wide-set ears
  const hat = anchor('hat', 0.2)
  hat.position.set(0, 0.325, -0.02)
  // on the eye line, in front of the eyes
  const face = anchor('face', 0.27)
  face.position.set(0, 0.14, 0.21)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- front legs: pivot at the shoulders, straight down, dark all the way, round paws ------
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.08, 0.4, 0.11])
    leg.add(mesh(capsule(0.052, 0.27, q), m.accent, [0, -0.19, 0.005], [0, 0, 0], [1, 1, 1.08]))
    if (s < 0) {
      const paw = anchor('paw', 0.055)
      paw.position.set(0, -0.37, 0.01)
      leg.add(paw)
    }
    root.add(leg)
  }

  // ---- hind legs: folded forward under the haunches when sitting ----------------------------
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:legBL' : 'part:legBR', [s * 0.14, 0.075, -0.12], [-1.45, 0, 0])
    leg.add(mesh(capsule(0.054, 0.17, q), m.accent, [0, -0.13, 0.003]))
    root.add(leg)
  }

  // ---- tail: long, thick and ringed, from the base of the back, curled round the paws ------
  // Pivot at the base; drawn pointing +z with a slight inward curve, then turned so it lies on
  // the floor along the +x side, its dark tip in front of the paws.
  const tail = group('part:tail', [0.1, 0.1, -0.24], [0, 0.3, 0])
  // the rings overlap, so the tail reads as one thick brush with bands, not a string of beads
  const rings: [Vec3, number, THREE.Material][] = [
    [[0, 0, 0.1], 0.1, m.body],
    [[0.0, 0.005, 0.2], 0.11, m.accent2],
    [[-0.012, 0.01, 0.3], 0.112, m.body],
    [[-0.04, 0.01, 0.4], 0.106, m.accent2],
    [[-0.08, 0.01, 0.49], 0.092, m.accent],
  ]
  rings.forEach(([at, r, material], i) => tail.add(mesh(sphere(r, 'S', q), material, at, [0, -0.12 * i, 0], [0.95, 0.85, 0.95])))
  root.add(tail)

  // ---- seat: on the floor under the hips ----------------------------------------------------
  root.add(anchor('seat', 0.5))
  return root
}

export const redPanda: CreatureModel = { id: 'red-panda', build: buildRedPanda }
