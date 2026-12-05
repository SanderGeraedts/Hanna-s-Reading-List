/**
 * Capybara (T-0027 Design §8.3, the calm one; redrawn as a four-legged capybara in T-0148
 * Design §4, D-0114; restyled as a felt toy, Hanna 4 December 2026, and given its real long
 * boxy head, Hanna 5 December 2026: "it looks like a teddy bear"; `../felt.ts`).
 *
 * Built in its sit pose, the real capybara's "dog sit": haunches down, front legs straight,
 * the big barrel body sloping up to the head. The walk and the sleep are made by moving
 * these same parts (`../animalPose.ts`), never by other meshes.
 *
 * The felt-toy look of Hanna's reference fox, as a capybara: a long blunt boxy head with a
 * flat top (`feltBlock`), a lighter square-ended muzzle with two nostril slits high on its
 * front and a tiny calm smile, small glossy eyes high on the sides, tiny round ears high and
 * far back, warm brown felt, a big barrel body, stubby legs with darker rounded paws. No tail.
 *
 * Primitives (24): barrel body (level, inside a tilted group), 2 haunches, all one warm brown
 * like the felt toy (no lighter tummy: its edge frayed against the body); the boxy head,
 * light blunt muzzle, 2 nostrils, smile; 1 still ear + inner ear, the flicking ear + inner
 * ear (its own part); 2 eyes + 2 highlights; 2 short front legs and 2 hind legs (tube and
 * rounded paw).
 * Tagged `detail` (dropped on low): the inner ears.
 * Tagged `foot`: none (the legs are parts of their own and scale with the limbs).
 * Draw calls after the merge: 9 (body, head, head nose, eyes, ear, front leg L, front leg R,
 * hind leg L, hind leg R). Triangles: see the model test's log.
 */
import * as THREE from 'three'
import { anchor, creatureMaterials, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltBlock, feltCreature, feltLeg, feltSmile } from '../felt'

/** How far the body is tipped up from level when sitting (radians); the walk levels it. */
export const CAPYBARA_SIT_TILT = 0.75

export function buildCapybara(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'capybara'

  // ---- body: pivot at the hips; a wide, soft barrel drawn level and tipped up to sit ------
  const body = group('part:body', [0, 0.21, -0.1])
  const level = group('level', [0, 0, 0], [-CAPYBARA_SIT_TILT, 0, 0])
  level.add(mesh(sphere(0.25, 'L', q), m.body, [0, 0.05, 0.19], [0, 0, 0], [1.14, 1.02, 1.4]))
  // soft haunches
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

  // ---- head: the capybara's long, blunt, boxy head with a flat top (Hanna, 5 December 2026:
  // "it looks like a teddy bear"); pivot where head meets body. Turned half to the side, so
  // the long profile shows in the ¾ view of the den, the album and the shelf (UX review of
  // T-0148).
  const head = group('part:head', [0, 0.635, 0.085], [0, -0.5, 0])
  // a soft rounded block, longer than it is tall, flat on top and down the sides
  head.add(mesh(feltBlock(0.2, 'L', q, 0.6), m.body, [0, 0.12, 0.07], [0.06, 0, 0], [1.02, 0.8, 1.38]))
  // the deep blunt snout grows with the stage (`extra`: a baby's is smaller, Design §4.2),
  // scaled from where it leaves the face: a lighter square-ended muzzle on the front
  const muzzle = group('muzzle', [0, 0.07, 0.25])
  muzzle.userData.stageRole = 'extra'
  muzzle.add(mesh(feltBlock(0.1, 'M', q, 0.6), m.belly, [0, -0.005, 0.03], [0.1, 0, 0], [1.55, 1.1, 0.95]))
  // two nostril slits high on the blunt front, and a tiny calm smile low under them
  for (const s of [-1, 1]) muzzle.add(mesh(sphere(0.019, 'XS', q), m.nose, [s * 0.05, 0.06, 0.121], [0.15, 0, s * 0.5], [0.75, 1.35, 0.5]))
  muzzle.add(feltSmile(m, q, [0, -0.04, 0.126], 0.05, -0.2))
  head.add(muzzle)
  // tiny round ears set high and far back on the flat top. The -x ear (nearer the camera) is
  // its own part and flicks; the +x ear is still.
  for (const s of [-1, 1]) {
    const ear = group(s < 0 ? 'part:ear' : 'ear', [s * 0.14, 0.255, -0.09], [0, s * 0.3, -s * 0.3])
    ear.add(mesh(sphere(0.044, 'S', q), m.body, [0, 0.03, 0], [0, 0, 0], [1, 1, 0.6]))
    const inner = mesh(sphere(0.027, 'XS', q), m.accent, [0, 0.028, 0.018], [0, 0, 0], [1, 1, 0.45])
    inner.userData.detail = true
    ear.add(inner)
    head.add(ear)
  }
  // eyes: small calm glossy beads high on the sides of the head, a white highlight toward the front
  const eyes = group('part:eyes', [0, 0.2, 0])
  const EYE: { x: number; z: number; r: number } = { x: 0.172, z: 0.24, r: 0.04 }
  for (const s of [-1, 1]) {
    eyes.add(mesh(sphere(EYE.r, q === 'high' ? 'M' : 'S', q), m.eye, [s * EYE.x, 0, EYE.z], [0, s * 0.95, 0], [1, 1.05, 0.72]))
    eyes.add(mesh(sphere(EYE.r * 0.3, 'XS', q), m.glint, [s * (EYE.x + EYE.r * 0.45), EYE.r * 0.3, EYE.z + EYE.r * 0.55]))
  }
  head.add(eyes)
  const headAnchor = anchor('head', 0.25)
  headAnchor.position.set(0, 0.12, 0.07)
  // on the middle of the flat top, in front of the small ears
  const hat = anchor('hat', 0.22)
  hat.position.set(0, 0.275, 0.04)
  // on the eye line at the front of the head, wide enough for the eyes on its sides
  const face = anchor('face', 0.46)
  face.position.set(0, 0.2, 0.27)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- front legs: short, stubby and straight, darker rounded paws -------------------------
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.11, 0.38, 0.15])
    const at = feltLeg(leg, m, q, { r: 0.066, length: 0.33, paw: 'accent' })
    if (s < 0) {
      const paw = anchor('paw', 0.06)
      paw.position.set(...at)
      leg.add(paw)
    }
    root.add(leg)
  }

  // ---- hind legs: folded forward under the haunches when sitting ---------------------------
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:legBL' : 'part:legBR', [s * 0.17, 0.085, -0.12], [-1.45, 0, 0])
    feltLeg(leg, m, q, { r: 0.068, length: 0.17, paw: 'accent', flat: 'z' })
    root.add(leg)
  }

  // ---- seat: on the floor under the hips ---------------------------------------------------
  root.add(anchor('seat', 0.6))
  return root
}

export const capybara: CreatureModel = { id: 'capybara', build: buildCapybara }
