/**
 * Koala (T-0027 Design §8.9; redrawn as a real koala like the red fox and the capybara of
 * T-0148, D-0114, at Hanna's ask of 29 November 2026; restyled as a felt toy, Hanna
 * 5 December 2026: `../felt.ts`). Hanna's favourite.
 *
 * Built in its sit pose: upright on its bottom like a real koala in a fork of a tree, leaning
 * back a little, the chunky front legs hugging its cream tummy and the hind legs out in front.
 * The walk (a slow plod on all fours) and the sleep (curled forward, hugging its knees) are
 * made by moving these same parts (`../animalPose.ts`), never by other meshes.
 *
 * The felt-toy look of Hanna's reference fox, as a koala: a very round grey head about as big
 * as the body, big fluffy round ears with white fluff inside, a big oval dark nose with a tiny
 * smile under it on a cream chin, small glossy eyes with a white highlight, a cream chest,
 * chunky arms with darker grey paws as if hugging, and stubby hind legs with big round feet.
 *
 * Primitives (26): stocky grey body (inside a tilted group), cream chest, 2 haunches; round
 * head, 2 cheeks, cream chin, the big oval nose, smile; 1 still ear (fluffy round grey ear,
 * white fluff inside), the flicking ear (the same two, its own part); 2 eyes + 2 highlights;
 * 2 chunky front legs (grey tube, darker paw); 2 hind legs (grey tube, big darker foot). No tail.
 * Tagged `detail`: nothing (the white ear fluff is part of the look).
 * Tagged `foot`: none (the legs are parts of their own and scale with the limbs).
 * Draw calls after the merge: 10 (body, head, head nose, eyes, ear, front leg L, front leg R,
 * hind leg L, hind leg R). Triangles: see the model test's log.
 */
import * as THREE from 'three'
import { anchor, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltLeg, feltSmile } from '../felt'

type Vec3 = [number, number, number]

/** How far the body is tipped up from level when sitting (radians); the walk levels it. */
export const KOALA_SIT_TILT = 1.1

export function buildKoala(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'koala'

  // ---- body: pivot at the hips; a stocky, pear-shaped body drawn level and tipped up --------
  const body = group('part:body', [0, 0.2, -0.06])
  const level = group('level', [0, 0, 0], [-KOALA_SIT_TILT, 0, 0])
  level.add(mesh(sphere(0.24, 'L', q), m.body, [0, 0.03, 0.16], [0, 0, 0], [1.12, 1.05, 1.3]))
  // the big cream chest and tummy, seen from the front when sitting
  level.add(mesh(sphere(0.17, 'M', q), m.belly, [0, -0.13, 0.25], [0, 0, 0], [0.95, 0.62, 1.18]))
  // heavy round haunches
  for (const s of [-1, 1]) level.add(mesh(sphere(0.14, 'S', q), m.body, [s * 0.14, -0.05, 0.03], [0, 0, 0], [0.85, 1.0, 1.2]))
  body.add(level)
  // the neck: where the head meets the chest
  const neck = anchor('neck', 0.12)
  neck.position.set(0, 0.42, 0.17)
  neck.rotation.x = 0.2
  body.add(neck)
  // the upper back, between the shoulders, facing up and back
  const back = anchor('back', 0.44)
  back.position.set(0, 0.36, -0.15)
  back.rotation.set(0.5, Math.PI, 0)
  body.add(back)
  root.add(body)

  // ---- head: very round, a little wider than tall; pivot where head meets body -------------
  const head = group('part:head', [0, 0.6, 0.05])
  const hc: Vec3 = [0, 0.12, 0]
  const hr: Vec3 = [0.262 * 1.13, 0.262 * 0.97, 0.262 * 0.93]
  head.add(mesh(sphere(0.262, 'L', q), m.body, hc, [0, 0, 0], [1.13, 0.97, 0.93]))
  const onFace = (x: number, y: number, lift = 0): Vec3 => [x, y, front(hc, hr, x, y) + lift]
  // soft round cheeks low on the sides, so the face reads chubby
  for (const s of [-1, 1]) head.add(mesh(sphere(0.1, 'S', q), m.body, onFace(s * 0.16, 0.0, -0.085), [0, s * 0.6, 0], [1.1, 0.9, 0.75]))
  // the cream chin under the nose
  head.add(mesh(sphere(0.085, 'S', q), m.belly, onFace(0, -0.03, -0.055), [0, 0, 0], [1.3, 0.62, 0.8]))
  // the big oval dark nose, taller than wide, from between the eyes down to the mouth
  head.add(mesh(sphere(0.066, 'M', q), m.nose, onFace(0, 0.075, -0.02), [-0.15, 0, 0], [0.9, 1.25, 0.72]))
  // the tiny smile under the nose
  head.add(feltSmile(m, q, onFace(0, -0.01, 0.006), 0.05, -0.3))
  // big round fluffy ears on the upper sides, white fluff inside. The -x ear (the one nearer
  // the camera) is its own part and flicks; the +x ear is still.
  for (const s of [-1, 1]) {
    const ear = group(s < 0 ? 'part:ear' : 'ear', [s * 0.25, 0.27, -0.03], [0, s * 0.25, -s * 0.22])
    // thick and fluffy (also so the garden's simplified visitor keeps them)
    ear.add(mesh(sphere(0.15, 'M', q), m.body, [s * 0.025, 0.015, 0], [0, 0, 0], [1.05, 1, 0.66]))
    ear.add(mesh(sphere(0.115, 'S', q), m.belly, [s * 0.035, 0.01, 0.05], [0, 0, 0], [1, 1, 0.5]))
    head.add(ear)
  }
  // eyes: small but glossy, with a white highlight, either side of the big nose
  const eyes = feltEyes(group('part:eyes', [0, 0.15, 0]), m, q, { x: 0.118, z: front(hc, hr, 0.118, 0.15) - 0.01, r: 0.044 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.26)
  headAnchor.position.set(0, 0.12, 0)
  // on the crown, between the big ears
  const hat = anchor('hat', 0.24)
  hat.position.set(0, 0.36, -0.01)
  // on the eye line, in front of the eyes
  const face = anchor('face', 0.31)
  face.position.set(0, 0.15, 0.24)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- front legs: chunky, from the shoulders, hugging the tummy when sitting --------------
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.165, 0.5, 0.1], [-0.6, 0, -s * 0.3])
    const at = feltLeg(leg, m, q, { r: 0.082, length: 0.27, paw: 'accent', forward: 0.01 })
    if (s < 0) {
      const paw = anchor('paw', 0.075)
      paw.position.set(...at)
      leg.add(paw)
    }
    root.add(leg)
  }

  // ---- hind legs: out in front when sitting, big round darker feet --------------------------
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:legBL' : 'part:legBR', [s * 0.15, 0.1, 0.02], [-1.35, 0, s * 0.2])
    feltLeg(leg, m, q, { r: 0.078, length: 0.2, paw: 'accent', flat: 'z' })
    root.add(leg)
  }

  // ---- seat: on the floor under the hips ----------------------------------------------------
  root.add(anchor('seat', 0.6))
  return root
}

export const koala: CreatureModel = { id: 'koala', build: buildKoala }
