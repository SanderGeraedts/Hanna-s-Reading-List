/**
 * Koala (T-0027 Design §8.9; redrawn as a real koala like the red fox and the capybara of
 * T-0148, D-0114, at Hanna's ask of 29 November 2026: real animal shapes, still cute).
 *
 * Built in its sit pose: upright on its bottom like a real koala in a fork of a tree, leaning
 * back a little, the long front legs resting on its tummy and the hind legs out in front. The
 * walk (a slow plod on all fours) and the sleep (curled forward, hugging its knees) are made by
 * moving these same parts (`../animalPose.ts`), never by other meshes.
 *
 * Primitives (23): stocky grey body (inside a tilted group), cream chest, 2 haunches; big round
 * head, cream chin, the large dark spoon nose, 2 blush; 1 still ear (fluffy round grey ear, white
 * fluff inside), the flicking ear (the same two, its own part); 2 eyes + 2 glints; 2 long front
 * legs with round paws; 2 hind legs with big round feet. No tail.
 * Tagged `detail`: nothing (the white ear fluff is part of the look).
 * Tagged `foot`: none (the legs are parts of their own and scale with the limbs).
 * Draw calls after the merge: 10 (body, head, head nose, head blush, eyes, ear, front leg L,
 * front leg R, hind leg L, hind leg R). Triangles: see the model test's log.
 */
import * as THREE from 'three'
import { anchor, capsule, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'

type Vec3 = [number, number, number]

/** How far the body is tipped up from level when sitting (radians); the walk levels it. */
export const KOALA_SIT_TILT = 1.1

export function buildKoala(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = new THREE.Group()
  root.name = 'koala'

  // ---- body: pivot at the hips; a stocky, pear-shaped body drawn level and tipped up --------
  const body = group('part:body', [0, 0.2, -0.06])
  const level = group('level', [0, 0, 0], [-KOALA_SIT_TILT, 0, 0])
  level.add(mesh(sphere(0.24, 'L', q), m.body, [0, 0.03, 0.16], [0, 0, 0], [1.12, 1.05, 1.3]))
  // the cream chest and tummy, seen from the front when sitting
  level.add(mesh(sphere(0.16, 'M', q), m.belly, [0, -0.13, 0.25], [0, 0, 0], [0.95, 0.6, 1.15]))
  // heavy round haunches
  for (const s of [-1, 1]) level.add(mesh(sphere(0.14, 'S', q), m.body, [s * 0.14, -0.05, 0.03], [0, 0, 0], [0.85, 1.0, 1.2]))
  body.add(level)
  // the neck: where the head meets the chest
  const neck = anchor('neck', 0.12)
  neck.position.set(0, 0.43, 0.13)
  neck.rotation.x = 0.2
  body.add(neck)
  // the upper back, between the shoulders, facing up and back
  const back = anchor('back', 0.44)
  back.position.set(0, 0.36, -0.15)
  back.rotation.set(0.5, Math.PI, 0)
  body.add(back)
  root.add(body)

  // ---- head: big and round, wider than tall; pivot where head meets body -------------------
  const head = group('part:head', [0, 0.62, 0.05])
  const hc: Vec3 = [0, 0.12, 0]
  const hr: Vec3 = [0.235 * 1.15, 0.235 * 0.98, 0.235 * 0.95]
  head.add(mesh(sphere(0.235, 'L', q), m.body, hc, [0, 0, 0], [1.15, 0.98, 0.95]))
  // the cream chin under the nose
  head.add(mesh(sphere(0.085, 'S', q), m.belly, [0, -0.025, front(hc, hr, 0, -0.025) - 0.06], [0, 0, 0], [1.25, 0.6, 0.8]))
  // the big dark spoon nose, taller than wide, from between the eyes down to the mouth
  head.add(mesh(sphere(0.07, 'M', q), m.nose, [0, 0.07, front(hc, hr, 0, 0.07) - 0.025], [-0.15, 0, 0], [0.85, 1.3, 0.75]))
  // blush on the round cheeks
  for (const s of [-1, 1]) {
    head.add(mesh(sphere(0.05, 'XS', q), m.blush, [s * 0.175, 0.06, front(hc, hr, s * 0.175, 0.06) + 0.003], [0, s * 0.7, 0], [1, 0.7, 0.3]))
  }
  // big round fluffy ears on the upper sides, white fluff inside. The -x ear (the one nearer
  // the camera) is its own part and flicks; the +x ear is still.
  for (const s of [-1, 1]) {
    const ear = group(s < 0 ? 'part:ear' : 'ear', [s * 0.235, 0.255, -0.03], [0, s * 0.25, -s * 0.2])
    // thick and fluffy (also so the garden's simplified visitor keeps them)
    ear.add(mesh(sphere(0.13, 'M', q), m.body, [s * 0.02, 0.01, 0], [0, 0, 0], [1.05, 1, 0.7]))
    ear.add(mesh(sphere(0.1, 'S', q), m.belly, [s * 0.03, 0.005, 0.05], [0, 0, 0], [1, 1, 0.55]))
    head.add(ear)
  }
  // eyes: the family's eyes, big and glossy with a white glint, either side of the nose
  const eyes = group('part:eyes', [0, 0.14, 0])
  for (const s of [-1, 1]) {
    eyes.add(mesh(sphere(0.04, 'S', q), m.eye, [s * 0.11, 0, 0.2]))
    eyes.add(mesh(sphere(0.012, 'XS', q), m.glint, [s * 0.122, 0.014, 0.232]))
  }
  head.add(eyes)
  const headAnchor = anchor('head', 0.24)
  headAnchor.position.set(0, 0.12, 0)
  // on the crown, between the big ears
  const hat = anchor('hat', 0.24)
  hat.position.set(0, 0.34, -0.01)
  // on the eye line, in front of the eyes
  const face = anchor('face', 0.3)
  face.position.set(0, 0.14, 0.225)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- front legs: long, from the shoulders, resting on the tummy when sitting --------------
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.16, 0.5, 0.1], [-0.45, 0, s * 0.2])
    leg.add(mesh(capsule(0.074, 0.21, q), m.body, [0, -0.16, 0]))
    if (s < 0) {
      const paw = anchor('paw', 0.07)
      paw.position.set(0, -0.32, 0.01)
      leg.add(paw)
    }
    root.add(leg)
  }

  // ---- hind legs: out in front when sitting, big round feet ---------------------------------
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:legBL' : 'part:legBR', [s * 0.15, 0.1, 0.02], [-1.35, 0, s * 0.2])
    leg.add(mesh(capsule(0.07, 0.14, q), m.body, [0, -0.1, 0]))
    leg.add(mesh(sphere(0.08, 'S', q), m.body, [0, -0.22, 0.03], [0, 0, 0], [1, 0.85, 1.15]))
    root.add(leg)
  }

  // ---- seat: on the floor under the hips ----------------------------------------------------
  root.add(anchor('seat', 0.6))
  return root
}

export const koala: CreatureModel = { id: 'koala', build: buildKoala }
