/**
 * Capybara (T-0027 Design §8.3, the calm one; redrawn as a four-legged capybara in T-0148
 * Design §4, D-0114; restyled as a felt toy, Hanna 4 December 2026: `../felt.ts`).
 *
 * Built in its sit pose, the real capybara's "dog sit": haunches down, front legs straight,
 * the barrel body sloping up to a big round head. The walk and the sleep are made by moving
 * these same parts (`../animalPose.ts`), never by other meshes.
 *
 * The felt-toy look of Hanna's reference fox, as a capybara: a big round head about as big as
 * the body, a lighter blunt muzzle with two nostrils and a tiny smile, big glossy eyes, small
 * rounded ears, warm brown felt, stubby legs with darker rounded paws. No tail.
 *
 * Primitives (26): barrel body (level, inside a tilted group), 2 haunches, all one warm brown
 * like the felt toy (no lighter tummy: its edge frayed against the body); round
 * head, light blunt muzzle, the darker bridge on top of the snout, 2 nostrils, smile; 1 still
 * ear + inner ear, the flicking ear + inner ear (its own part); 2 eyes + 2 highlights; 2 short
 * front legs and 2 hind legs (tube and rounded paw).
 * Tagged `detail` (dropped on low): the inner ears.
 * Tagged `foot`: none (the legs are parts of their own and scale with the limbs).
 * Draw calls after the merge: 9 (body, head, head nose, eyes, ear, front leg L, front leg R,
 * hind leg L, hind leg R). Triangles: see the model test's log.
 */
import * as THREE from 'three'
import { anchor, creatureMaterials, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltLeg, feltSmile } from '../felt'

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
  level.add(mesh(sphere(0.25, 'L', q), m.body, [0, 0.04, 0.2], [0, 0, 0], [1.08, 0.98, 1.36]))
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

  // ---- head: big and round, a little longer than tall; pivot where head meets body --------
  // turned half to the side, so the blunt muzzle shows in profile in the ¾ view of the den,
  // the album and the shelf (UX review of T-0148)
  const head = group('part:head', [0, 0.63, 0.085], [0, -0.5, 0])
  head.add(mesh(sphere(0.25, 'L', q), m.body, [0, 0.1, 0.02], [0, 0, 0], [1.0, 0.9, 1.1]))
  // the muzzle grows with the stage (`extra`: a baby's is smaller, Design §4.2), scaled from
  // where it leaves the face. Lighter, deep and blunt, rounded at the front.
  const muzzle = group('muzzle', [0, 0.02, 0.21])
  muzzle.userData.stageRole = 'extra'
  muzzle.add(mesh(sphere(0.15, 'M', q), m.belly, [0, 0, 0.075], [0, 0, 0], [1.08, 0.82, 0.95]))
  // the warm darker bridge over the top of the snout, between the eyes and the nose
  muzzle.add(mesh(sphere(0.1, 'S', q), m.body, [0, 0.075, 0.05], [0.3, 0, 0], [1.05, 0.5, 1.12]))
  // two nostrils on the blunt front, and the tiny smile under them
  for (const s of [-1, 1]) muzzle.add(mesh(sphere(0.02, 'XS', q), m.nose, [s * 0.045, 0.04, 0.206], [0, s * 0.3, 0], [1.1, 0.7, 0.5]))
  muzzle.add(feltSmile(m, q, [0, -0.03, 0.21], 0.065, -0.25))
  head.add(muzzle)
  // small rounded ears set high on the head, near the back, a little apart. The -x ear
  // (nearer the camera) is its own part and flicks; the +x ear is still.
  for (const s of [-1, 1]) {
    const ear = group(s < 0 ? 'part:ear' : 'ear', [s * 0.15, 0.27, -0.07], [0, 0, -s * 0.35])
    ear.add(mesh(sphere(0.055, 'S', q), m.body, [0, 0.02, 0], [0, 0, 0], [1, 1, 0.6]))
    const inner = mesh(sphere(0.034, 'XS', q), m.accent, [0, 0.02, 0.022], [0, 0, 0], [1, 1, 0.45])
    inner.userData.detail = true
    ear.add(inner)
    head.add(ear)
  }
  // eyes: big glossy beads with a white highlight, turned enough to the front that both show
  // in a ¾ view
  const eyes = feltEyes(group('part:eyes', [0, 0.17, 0]), m, q, { x: 0.13, z: 0.228, r: 0.052 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.25)
  headAnchor.position.set(0, 0.1, 0.02)
  // on top of the head just in front of the small ears
  const hat = anchor('hat', 0.22)
  hat.position.set(0, 0.32, 0.0)
  // on the eye line, wide enough to reach both eyes
  const face = anchor('face', 0.36)
  face.position.set(0, 0.17, 0.25)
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
