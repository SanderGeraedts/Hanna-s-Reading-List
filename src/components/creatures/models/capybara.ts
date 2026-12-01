/**
 * Capybara (T-0027 Design §8.3, the calm one; redrawn as a four-legged capybara in T-0148
 * Design §4, D-0114).
 *
 * Built in its sit pose, the real capybara's "dog sit": haunches down, front legs straight,
 * the barrel body sloping up to a level head. The walk and the sleep are made by moving these
 * same parts (`../animalPose.ts`), never by other meshes.
 *
 * Primitives (27): barrel body (level, inside a tilted group), tummy, 2 haunches; boxy head,
 * deep blunt muzzle, the darker saddle on its top and front, wide nose pad, 1 still ear + inner ear, the flicking
 * ear + inner ear (its own part), 2 blush; 2 eyes + 2 glints; 2 short front legs and 2 hind
 * legs with round paws. No tail.
 * Tagged `detail` (dropped on low): the inner ears.
 * Tagged `foot`: none (the legs are parts of their own and scale with the limbs).
 * Draw calls after the merge: 10 (body, head, head nose, head blush, eyes, ear, front leg L,
 * front leg R, hind leg L, hind leg R). Triangles: see the model test's log.
 */
import * as THREE from 'three'
import { anchor, capsule, creatureMaterials, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'

/** How far the body is tipped up from level when sitting (radians); the walk levels it. */
export const CAPYBARA_SIT_TILT = 0.75

export function buildCapybara(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = new THREE.Group()
  root.name = 'capybara'

  // ---- body: pivot at the hips; a wide, heavy barrel drawn level and tipped up to sit ------
  const body = group('part:body', [0, 0.21, -0.1])
  const level = group('level', [0, 0, 0], [-CAPYBARA_SIT_TILT, 0, 0])
  level.add(mesh(sphere(0.25, 'L', q), m.body, [0, 0.04, 0.2], [0, 0, 0], [1.08, 0.98, 1.36]))
  // the tummy underneath (belly colour), seen from the front when sitting
  level.add(mesh(sphere(0.18, 'M', q), m.belly, [0, -0.08, 0.3], [0, 0, 0], [1.05, 0.7, 1.15]))
  // heavy haunches
  for (const s of [-1, 1]) level.add(mesh(sphere(0.14, 'S', q), m.body, [s * 0.15, -0.04, 0.02], [0, 0, 0], [0.8, 1.05, 1.3]))
  body.add(level)
  // the neck ring: the size of the neck where the head meets the chest
  const neck = anchor('neck', 0.13)
  neck.position.set(0, 0.43, 0.19)
  neck.rotation.x = 0.3
  body.add(neck)
  // the upper back between the shoulders, facing up and back, its "up" along the spine
  const back = anchor('back', 0.46)
  back.position.set(0, 0.4, 0.0)
  back.rotation.set(0.82, Math.PI, 0)
  body.add(back)
  root.add(body)

  // ---- head: a soft rounded box, longer than tall; pivot where head meets body -------------
  // turned half to the side, so the long head and the flat front of the muzzle show in the
  // ¾ view of the den, the album and the shelf (UX review of T-0148)
  const head = group('part:head', [0, 0.63, 0.085], [0, -0.5, 0])
  head.add(mesh(sphere(0.2, 'L', q), m.body, [0, 0.13, -0.02], [0, 0, 0], [1.0, 0.86, 1.5]))
  // the muzzle grows with the stage (`extra`: a baby's is about ¾ of the grown length,
  // Design §4.2), scaled from where it leaves the face. Deep and blunt, flat at the front.
  const muzzle = group('muzzle', [0, 0.1, 0.16])
  muzzle.userData.stageRole = 'extra'
  muzzle.add(mesh(sphere(0.155, 'M', q), m.body, [0, -0.02, 0.1], [0, 0, 0], [0.92, 0.85, 0.85]))
  // the darker colour on the top and front of the snout, a saddle over it
  muzzle.add(mesh(sphere(0.12, 'S', q), m.accent, [0, 0.08, 0.13], [0.35, 0, 0], [0.95, 0.38, 1.0]))
  // a wide soft nose pad on the flat front
  muzzle.add(mesh(sphere(0.04, 'S', q), m.nose, [0, 0.045, 0.235], [0.3, 0, 0], [1.7, 0.75, 0.5]))
  head.add(muzzle)
  // small rounded ears set high on the head, near the back, a little apart. The -x ear
  // (nearer the camera) is its own part and flicks; the +x ear is still.
  for (const s of [-1, 1]) {
    const ear = group(s < 0 ? 'part:ear' : 'ear', [s * 0.13, 0.27, -0.12], [0, 0, -s * 0.2])
    ear.add(mesh(sphere(0.042, 'S', q), m.body, [0, 0.015, 0], [0, 0, 0], [1, 1, 0.6]))
    const inner = mesh(sphere(0.028, 'XS', q), m.accent, [0, 0.017, 0.018], [0, 0, 0], [1, 1, 0.5])
    inner.userData.detail = true
    ear.add(inner)
    head.add(ear)
  }
  // blush, on the sides of the long head below and behind the eyes
  for (const s of [-1, 1]) head.add(mesh(sphere(0.045, 'XS', q), m.blush, [s * 0.165, 0.08, 0.15], [0, s * 0.8, 0], [1, 0.7, 0.3]))
  // eyes: the family's eyes, set high on the sides toward the top but turned enough to the
  // front that both show in a ¾ view
  const eyes = group('part:eyes', [0, 0.19, 0])
  for (const s of [-1, 1]) {
    eyes.add(mesh(sphere(0.04, 'S', q), m.eye, [s * 0.115, 0, 0.188]))
    eyes.add(mesh(sphere(0.012, 'XS', q), m.glint, [s * 0.128, 0.014, 0.22]))
  }
  head.add(eyes)
  const headAnchor = anchor('head', 0.2)
  headAnchor.position.set(0, 0.13, 0.02)
  // on top of the head just in front of the small ears
  const hat = anchor('hat', 0.22)
  hat.position.set(0, 0.29, 0.0)
  // on the eye line, wide enough to reach both eyes on the sides of the head
  const face = anchor('face', 0.44)
  face.position.set(0, 0.19, 0.13)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- front legs: short and straight, a little shorter than the back, round paws ---------
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.11, 0.38, 0.15])
    leg.add(mesh(capsule(0.06, 0.24, q), m.body, [0, -0.2, 0]))
    if (s < 0) {
      const paw = anchor('paw', 0.06)
      paw.position.set(0, -0.36, 0.01)
      leg.add(paw)
    }
    root.add(leg)
  }

  // ---- hind legs: folded forward under the haunches when sitting ---------------------------
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:legBL' : 'part:legBR', [s * 0.17, 0.085, -0.12], [-1.45, 0, 0])
    leg.add(mesh(capsule(0.062, 0.16, q), m.body, [0, -0.12, 0]))
    root.add(leg)
  }

  // ---- seat: on the floor under the hips ---------------------------------------------------
  root.add(anchor('seat', 0.6))
  return root
}

export const capybara: CreatureModel = { id: 'capybara', build: buildCapybara }
