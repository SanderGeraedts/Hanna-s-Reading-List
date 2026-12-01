/**
 * Red fox (T-0027 Design §8.2; redrawn as a four-legged fox in T-0148 Design §3, D-0114).
 *
 * Built in its sit pose: haunches down, front legs straight, the bushy tail curled round
 * the front paws. The walk and the sleep are made by moving these same parts
 * (`../animalPose.ts`), never by other meshes.
 *
 * Primitives (32): body (level, inside a tilted group), cream bib, 2 haunches; head, long
 * snout, cream jaw, nose, 2 cheek tufts, 2 blush, 1 still ear (dark back, orange front,
 * cream inner); the twitching ear (the same three, its own part); 2 eyes + 2 glints;
 * 2 front legs and 2 hind legs (orange upper leg, dark stocking whose round end is the paw);
 * tail: brush, middle and cream tip.
 * Tagged `detail` (dropped on low): the cream inner ears.
 * Tagged `foot`: none (the legs are parts of their own and scale with the limbs).
 * Draw calls after the merge: 11 (body, head, head nose, head blush, eyes, ear, front leg
 * L, front leg R, hind leg L, hind leg R, tail). Triangles: see the model test's log.
 */
import * as THREE from 'three'
import { anchor, capsule, cone, creatureMaterials, cylinder, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'

/** How far the body is tipped up from level when sitting (radians); the walk levels it. */
export const FOX_SIT_TILT = 0.95

export function buildRedFox(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = new THREE.Group()
  root.name = 'red-fox'

  // ---- body: pivot at the hips; the meshes are drawn level and tipped up to sit -----------
  const body = group('part:body', [0, 0.2, -0.1])
  const level = group('level', [0, 0, 0], [-FOX_SIT_TILT, 0, 0])
  level.add(mesh(sphere(0.2, 'L', q), m.body, [0, 0.03, 0.2], [0, 0, 0], [1, 1.02, 1.5]))
  // cream bib on the chest, under the chin and down the front
  level.add(mesh(sphere(0.15, 'M', q), m.belly, [0, -0.02, 0.38], [0.5, 0, 0], [0.95, 1.05, 0.75]))
  // soft haunches: the folded thighs when sitting
  for (const s of [-1, 1]) level.add(mesh(sphere(0.13, 'S', q), m.body, [s * 0.12, -0.03, 0.05], [0, 0, 0], [0.75, 1.1, 1.35]))
  body.add(level)
  // the neck: where the head meets the chest, at the top of the bib
  const neck = anchor('neck', 0.1)
  neck.position.set(0, 0.41, 0.17)
  neck.rotation.x = 0.25
  body.add(neck)
  // the upper back, between the shoulders, facing up and back
  const back = anchor('back', 0.38)
  back.position.set(0, 0.39, -0.02)
  back.rotation.set(0.61, Math.PI, 0)
  body.add(back)
  root.add(body)

  // ---- head: pivot where head meets body ---------------------------------------------------
  const head = group('part:head', [0, 0.6, 0.08])
  head.add(mesh(sphere(0.21, 'L', q), m.body, [0, 0.12, 0], [0, 0, 0], [1.08, 0.95, 0.95]))
  // long pointed snout, about as long as the head is deep, pointing forward and a little down;
  // body colour on top, a cream jaw under it that runs into the bib
  // The snout grows with the stage (`extra`: a kit's is about ¾ of the grown length, Design §3.2),
  // scaled from where it leaves the face.
  const snout = group('snout', [0, 0.07, 0.15])
  snout.userData.stageRole = 'extra'
  snout.add(mesh(cone(0.085, 0.24, q), m.body, [0, 0, 0.12], [Math.PI / 2 + 0.12, 0, 0], [1.05, 1, 0.85]))
  snout.add(mesh(sphere(0.032, 'S', q), m.nose, [0, -0.015, 0.24]))
  snout.add(mesh(sphere(0.08, 'S', q), m.belly, [0, -0.055, 0.05], [0.15, 0, 0], [0.95, 0.6, 1.45]))
  head.add(snout)
  // cream cheek tufts pointing out and down
  for (const s of [-1, 1]) head.add(mesh(sphere(0.065, 'S', q), m.belly, [s * 0.19, 0.04, 0.06], [0, 0, -s * 0.5], [1.3, 0.7, 0.8]))
  // blush, just below and behind each eye
  for (const s of [-1, 1]) head.add(mesh(sphere(0.045, 'XS', q), m.blush, [s * 0.15, 0.075, 0.155], [0, s * 0.6, 0], [1, 0.7, 0.3]))
  // tall triangular ears tilted a little outward: dark back and tip, orange front, cream inside.
  // The +x ear is still; the -x ear (the one nearer the camera) is its own part and twitches.
  for (const s of [-1, 1]) {
    const ear = group(s < 0 ? 'part:ear' : 'ear', [s * 0.12, 0.27, -0.02], [0, 0, -s * 0.3])
    ear.add(mesh(cone(0.095, 0.25, q, 4), m.accent, [0, 0.11, -0.012], [0, Math.PI / 4, 0]))
    ear.add(mesh(cone(0.082, 0.2, q, 4), m.body, [0, 0.085, 0.014], [0, Math.PI / 4, 0]))
    const inner = mesh(cone(0.05, 0.12, q, 4), m.belly, [0, 0.06, 0.046], [0, Math.PI / 4, 0], [1, 1, 0.6])
    inner.userData.detail = true
    ear.add(inner)
    head.add(ear)
  }
  // eyes: the family's eyes, big and glossy with a white glint
  const eyes = group('part:eyes', [0, 0.14, 0])
  for (const s of [-1, 1]) {
    eyes.add(mesh(sphere(0.04, 'S', q), m.eye, [s * 0.095, 0, 0.17]))
    eyes.add(mesh(sphere(0.012, 'XS', q), m.glint, [s * 0.107, 0.014, 0.2]))
  }
  head.add(eyes)
  const headAnchor = anchor('head', 0.21)
  headAnchor.position.set(0, 0.12, 0)
  // between the ears, on the crown; its size is the gap between the ears' bases
  const hat = anchor('hat', 0.17)
  hat.position.set(0, 0.31, -0.02)
  // on the eye line, the bridge on the snout just in front of the eyes
  const face = anchor('face', 0.25)
  face.position.set(0, 0.14, 0.19)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- front legs: pivot at the shoulders, straight down, dark stockings and round paws ----
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.075, 0.4, 0.12])
    leg.add(mesh(cylinder(0.045, 0.042, 0.22, q), m.body, [0, -0.1, 0]))
    // the dark stocking, its round end the paw
    leg.add(mesh(capsule(0.048, 0.14, q), m.accent, [0, -0.29, 0.008], [0, 0, 0], [1, 1, 1.12]))
    if (s < 0) {
      const paw = anchor('paw', 0.05)
      paw.position.set(0, -0.38, 0.01)
      leg.add(paw)
    }
    root.add(leg)
  }

  // ---- hind legs: folded forward under the haunches when sitting ---------------------------
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:legBL' : 'part:legBR', [s * 0.15, 0.07, -0.12], [-1.45, 0, 0])
    leg.add(mesh(cylinder(0.05, 0.045, 0.16, q), m.body, [0, -0.07, 0]))
    leg.add(mesh(capsule(0.047, 0.1, q), m.accent, [0, -0.2, 0.005]))
    root.add(leg)
  }

  // ---- tail: a big brush from the base of the back, curled round the front paws ----------
  // Pivot at the base; drawn pointing +z (forward) with a slight inward curve, then turned so
  // it lies on the floor along the +x side with its cream tip in front of the paws.
  const tail = group('part:tail', [0.1, 0.09, -0.24], [0, 0.3, 0])
  tail.add(mesh(sphere(0.11, 'M', q), m.body, [0, 0, 0.13], [0, 0, 0], [0.85, 0.75, 1.5]))
  tail.add(mesh(sphere(0.12, 'M', q), m.body, [0.01, 0.005, 0.3], [0, -0.25, 0], [0.9, 0.75, 1.25]))
  tail.add(mesh(sphere(0.085, 'S', q), m.belly, [-0.04, 0.01, 0.45], [0, -0.5, 0], [0.9, 0.75, 1.2]))
  root.add(tail)

  // ---- seat: on the floor under the hips ---------------------------------------------------
  root.add(anchor('seat', 0.5))
  return root
}

export const redFox: CreatureModel = { id: 'red-fox', build: buildRedFox }
