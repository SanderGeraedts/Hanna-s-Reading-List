/**
 * Red fox (T-0027 Design §8.2; redrawn as a four-legged fox in T-0148 Design §3, D-0114;
 * restyled as a felt toy, Hanna 4 December 2026: `../felt.ts`).
 *
 * Built in its sit pose: haunches down, front legs straight, the bushy tail curled round
 * the front paws. The walk and the sleep are made by moving these same parts
 * (`../animalPose.ts`), never by other meshes.
 *
 * The felt-toy look of Hanna's reference: a big round head about as big as the body, a cream
 * lower face that bulges into a short muzzle with pointed cream cheeks, a small dark nose and
 * a tiny smile, big glossy eyes, tall ears with dark tips and cream insides, a cream bib,
 * stubby legs in dark socks with rounded paws, and a big fluffy tail with a cream tip.
 *
 * Primitives (34): body (level, inside a tilted group), cream bib, 2 haunches; head, cream
 * lower face, 2 cream cheeks, cream muzzle, nose, smile; 1 still ear (orange, dark tip, cream
 * inner); the twitching ear (the same three, its own part); 2 eyes + 2 highlights; 4 legs
 * (orange tube, dark sock, round paw); tail: brush, middle and cream tip.
 * Tagged `detail` (dropped on low): the cream inner ears.
 * Tagged `foot`: none (the legs are parts of their own and scale with the limbs).
 * Draw calls after the merge: 10 (body, head, head nose, eyes, ear, front leg L, front leg R,
 * hind leg L, hind leg R, tail). Triangles: see the model test's log.
 */
import * as THREE from 'three'
import { anchor, cone, creatureMaterials, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltLeg, feltNose, feltSmile } from '../felt'

/** How far the body is tipped up from level when sitting (radians); the walk levels it. */
export const FOX_SIT_TILT = 0.95

export function buildRedFox(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'red-fox'

  // ---- body: pivot at the hips; the meshes are drawn level and tipped up to sit -----------
  const body = group('part:body', [0, 0.2, -0.1])
  const level = group('level', [0, 0, 0], [-FOX_SIT_TILT, 0, 0])
  level.add(mesh(sphere(0.2, 'L', q), m.body, [0, 0.03, 0.18], [0, 0, 0], [1.02, 1.02, 1.4]))
  // the big cream bib on the chest, down the front
  level.add(mesh(sphere(0.16, 'M', q), m.belly, [0, -0.01, 0.36], [0.5, 0, 0], [1.0, 1.1, 0.78]))
  // soft haunches: the folded thighs when sitting
  for (const s of [-1, 1]) level.add(mesh(sphere(0.13, 'S', q), m.body, [s * 0.12, -0.03, 0.05], [0, 0, 0], [0.8, 1.1, 1.35]))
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

  // ---- head: big and round, pivot where head meets body ------------------------------------
  const head = group('part:head', [0, 0.6, 0.08])
  head.add(mesh(sphere(0.26, 'L', q), m.body, [0, 0.1, 0], [0, 0, 0], [1.12, 0.94, 0.95]))
  // the cream lower face, bulging forward a little, with pointed cream cheeks out to the sides
  head.add(mesh(sphere(0.2, 'M', q), m.belly, [0, 0.0, 0.085], [0, 0, 0], [1.4, 0.64, 0.95]))
  for (const s of [-1, 1]) head.add(mesh(sphere(0.065, 'S', q), m.belly, [s * 0.235, -0.03, 0.04], [0, 0, -s * 0.5], [1.6, 0.55, 0.8]))
  // the short muzzle, nose and smile grow with the stage (`extra`: a kit's is smaller,
  // Design §3.2), scaled from where they leave the face
  const snout = group('snout', [0, 0.01, 0.2])
  snout.userData.stageRole = 'extra'
  snout.add(mesh(sphere(0.085, 'S', q), m.belly, [0, 0, 0.045], [0, 0, 0], [1.15, 0.85, 0.95]))
  snout.add(feltNose(m, q, [0, 0.035, 0.12], 0.04))
  snout.add(feltSmile(m, q, [0, -0.027, 0.118], 0.055, -0.3))
  head.add(snout)
  // tall ears tilted a little outward: orange, dark tips, cream inside; flattened like felt.
  // The +x ear is still; the -x ear (the one nearer the camera) is its own part and twitches.
  for (const s of [-1, 1]) {
    const ear = group(s < 0 ? 'part:ear' : 'ear', [s * 0.16, 0.25, -0.03], [0, 0, -s * 0.32])
    ear.add(mesh(cone(0.13, 0.3, q), m.body, [0, 0.13, 0], [0, 0, 0], [1, 1, 0.5]))
    // the dark tip: the top two fifths of the ear
    ear.add(mesh(cone(0.07, 0.155, q), m.accent, [0, 0.205, 0], [0, 0, 0], [1, 1, 0.56]))
    const inner = mesh(cone(0.085, 0.19, q), m.belly, [0, 0.09, 0.032], [0, 0, 0], [1, 1, 0.3])
    inner.userData.detail = true
    ear.add(inner)
    head.add(ear)
  }
  // eyes: big glossy beads with a white highlight, wide apart at the middle of the face
  const eyes = feltEyes(group('part:eyes', [0, 0.12, 0]), m, q, { x: 0.122, z: 0.215, r: 0.056 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.26)
  headAnchor.position.set(0, 0.1, 0)
  // between the ears, on the crown; its size is the gap between the ears' bases
  const hat = anchor('hat', 0.2)
  hat.position.set(0, 0.34, -0.02)
  // on the eye line, just in front of the eyes
  const face = anchor('face', 0.3)
  face.position.set(0, 0.12, 0.24)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- front legs: pivot at the shoulders, straight down, stubby, dark socks, round paws ---
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.085, 0.4, 0.12])
    const at = feltLeg(leg, m, q, { r: 0.058, length: 0.364, sock: { slot: 'accent', share: 0.45 } })
    if (s < 0) {
      const paw = anchor('paw', 0.06)
      paw.position.set(...at)
      leg.add(paw)
    }
    root.add(leg)
  }

  // ---- hind legs: folded forward under the haunches when sitting ---------------------------
  for (const s of [-1, 1]) {
    const leg = group(s > 0 ? 'part:legBL' : 'part:legBR', [s * 0.15, 0.07, -0.12], [-1.45, 0, 0])
    feltLeg(leg, m, q, { r: 0.06, length: 0.22, sock: { slot: 'accent', share: 0.45 }, flat: 'z' })
    root.add(leg)
  }

  // ---- tail: a big fluffy brush from the base of the back, curled round the front paws ----
  // Pivot at the base; drawn pointing +z (forward) with a slight inward curve, then turned so
  // it lies on the floor along the +x side with its cream tip in front of the paws.
  const tail = group('part:tail', [0.1, 0.1, -0.24], [0, 0.3, 0])
  tail.add(mesh(sphere(0.12, 'M', q), m.body, [0, 0, 0.13], [0, 0, 0], [0.9, 0.8, 1.45]))
  tail.add(mesh(sphere(0.135, q === 'high' ? 'M' : 'S', q), m.body, [0.01, 0.005, 0.3], [0, -0.25, 0], [0.95, 0.8, 1.2]))
  tail.add(mesh(sphere(0.1, 'M', q), m.belly, [-0.045, 0.01, 0.45], [0, -0.5, 0], [0.92, 0.8, 1.15]))
  root.add(tail)

  // ---- seat: on the floor under the hips ---------------------------------------------------
  root.add(anchor('seat', 0.5))
  return root
}

export const redFox: CreatureModel = { id: 'red-fox', build: buildRedFox }
