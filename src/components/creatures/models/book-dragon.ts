/**
 * Book dragon (T-0027 Design §8.17; restyled as a felt toy, Hanna 5 December 2026:
 * `../felt.ts`): a soft mint plush dragon with its own tiny book.
 *
 * Sitting up like a plush toy: a round mint body with a cream belly of scales stitched on in
 * rows, three soft gold spikes down the back, little round felt wings peeping out at the sides, stubby arms, and a thick
 * tail curling up at the side with a gold felt tip. A tiny book with a red cover stands on the
 * floor between its feet, leaning on its tummy. The felt-toy look of Hanna's reference fox, as
 * a dragon: a big round mint head with a cream muzzle, two nostril dots and a tiny smile, big
 * glossy eyes, tiny gold horns and small round frills where ears would be. Cute, not scary.
 *
 * Primitives (34): body, tummy, 3 scale stitches, 2 feet, 3 back spikes; book: cover, pages,
 * title stitch; head, muzzle, 2 nostrils, smile, 2 horns, 2 frills; 2 eyes + 2 highlights;
 * 2 arms + 2 paws; tail: base, curl, tip; wings: 2 wings.
 * Tagged `detail` (dropped on low): the scale stitches and the title stitch.
 * Tagged `extra`: horns, back spikes, the book, the tail tip, every wing mesh.
 * Tagged `foot`: the feet. No `satin` (felt all over).
 * Draw calls after the merge: 8 (body, head, head nose, eyes, arm L, arm R, tail, wings).
 */
import * as THREE from 'three'
import { anchor, capsule, cone, creatureMaterials, front, group, mesh, orientBetween, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltBlock, feltCreature, feltEyes, feltSmile, feltStitch } from '../felt'

type Vec3 = [number, number, number]

export function buildBookDragon(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'book-dragon'

  // ---- body: pivot at the body centre (0, 0.31, 0); a round plush body -----------------------
  const body = group('part:body', [0, 0.31, 0])
  body.add(mesh(sphere(0.28, 'L', q), m.body, [0, -0.01, 0], [0, 0, 0], [1.04, 1.06, 0.92]))
  // the round cream belly, scales stitched on it in rows (curved seams across)
  const TC: Vec3 = [0, -0.03, 0.175]
  const TR: Vec3 = [0.17, 0.19, 0.115]
  body.add(mesh(sphere(0.18, 'M', q), m.belly, TC, [0, 0, 0], [TR[0] / 0.18, TR[1] / 0.18, TR[2] / 0.18]))
  for (const y of [0.08, 0.0, -0.08]) {
    const w = TR[0] * Math.sqrt(1 - ((y - TC[1]) / TR[1]) ** 2) * 0.82
    const points: Vec3[] = [-1, 0, 1].map((t) => {
      const x = t * w
      // each seam dips a little in the middle, like the bottom edge of a row of scales
      const yy = y - 0.022 * (1 - t * t)
      return [x, yy, front(TC, TR, x, yy) + 0.003]
    })
    const seam = feltStitch(m, 'body', points, 0.006)
    seam.traverse((o) => (o.userData.detail = true))
    body.add(seam)
  }
  // round mint feet sticking out in front
  for (const s of [-1, 1]) {
    const foot = mesh(sphere(0.1, 'S', q), m.body, [s * 0.17, -0.245, 0.18], [0, s * 0.2, 0], [1.08, 0.66, 1.35])
    foot.userData.stageRole = 'foot'
    body.add(foot)
  }
  // three soft gold felt spikes down the back
  for (const [y, z, tilt] of [
    [0.16, -0.235, 0.9],
    [0.03, -0.27, 0.55],
    [-0.1, -0.26, 0.25],
  ]) {
    const spike = mesh(cone(0.045, 0.08, q), m.accent, [0, y, z], [-Math.PI / 2 + tilt, 0, 0], [0.75, 1, 1])
    spike.userData.stageRole = 'extra'
    body.add(spike)
  }
  // the tiny book, standing on the floor between the feet and leaning back on the tummy:
  // a soft red cover, the cream pages showing at the top edge, a gold title stitched on
  const book = group('book', [0, -0.2, 0.275], [-0.32, 0, 0])
  book.userData.stageRole = 'extra'
  book.add(mesh(feltBlock(1, 'S', q, 0.55), m.accent2, [0, 0, 0], [0, 0, 0], [0.105, 0.085, 0.032]))
  book.add(mesh(new THREE.BoxGeometry(0.18, 0.16, 0.048), m.belly, [0, 0.02, 0]))
  const title = feltStitch(m, 'accent', [
    [-0.04, 0.03, 0.033],
    [0.04, 0.03, 0.033],
  ], 0.006)
  title.traverse((o) => (o.userData.detail = true))
  book.add(title)
  body.add(book)
  const neck = anchor('neck', 0.18)
  neck.position.set(0, 0.25, 0)
  body.add(neck)
  const back = anchor('back', 0.48)
  back.position.set(0, 0.05, -0.255)
  back.rotation.y = Math.PI
  body.add(back)
  root.add(body)

  // ---- head: big and round; pivot where head meets body ------------------------------------
  const head = group('part:head', [0, 0.56, 0.02])
  const HC: Vec3 = [0, 0.1, 0.01]
  const HR: Vec3 = [0.295, 0.255, 0.25]
  head.add(mesh(sphere(0.26, 'L', q), m.body, HC, [0, 0, 0], [HR[0] / 0.26, HR[1] / 0.26, HR[2] / 0.26]))
  // the short round cream muzzle, two nostril dots on it and the tiny smile under them
  const MC: Vec3 = [0, 0.02, 0.2]
  const MR: Vec3 = [0.125, 0.075, 0.085]
  head.add(mesh(sphere(0.1, 'S', q), m.belly, MC, [0, 0, 0], [MR[0] / 0.1, MR[1] / 0.1, MR[2] / 0.1]))
  for (const s of [-1, 1]) {
    head.add(mesh(sphere(0.013, 'XS', q), m.nose, [s * 0.04, 0.05, front(MC, MR, s * 0.04, 0.05) - 0.002], [0, 0, 0], [1.2, 0.8, 0.7]))
  }
  head.add(feltSmile(m, q, [0, 0.0, front(MC, MR, 0, 0.0) + 0.002], 0.06, -0.3))
  // tiny gold horns, leaning out and back
  for (const s of [-1, 1]) {
    const horn = mesh(cone(0.038, 0.11, q), m.accent, [s * 0.13, 0.37, -0.03], [-0.3, 0, -s * 0.3])
    horn.userData.stageRole = 'extra'
    head.add(horn)
  }
  // small round frills where ears would be
  for (const s of [-1, 1]) {
    head.add(mesh(sphere(0.07, 'XS', q), m.accent, [s * 0.285, 0.16, -0.03], [0, 0, -s * 0.5], [0.45, 1.15, 0.8]))
  }
  // eyes: big glossy beads with a white highlight
  const eyeY = 0.13
  const eyes = feltEyes(group('part:eyes', [0, eyeY, 0]), m, q, { x: 0.112, z: front(HC, HR, 0.112, eyeY) - 0.008, r: 0.05 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.27)
  headAnchor.position.set(...HC)
  const hat = anchor('hat', 0.2)
  hat.position.set(0, 0.36, 0.01)
  const face = anchor('face', 0.29)
  face.position.set(0, eyeY, front(HC, HR, 0, eyeY) + 0.01)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- arms: pivot at the shoulders, stubby, resting on the tummy, rounded paws -------------
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.21, 0.42, 0.12])
    const limb = group('limb', [-s * 0.01, -0.06, 0.03], [-0.9, 0, s * 0.75])
    limb.add(mesh(capsule(0.068, 0.11, q), m.body))
    limb.add(mesh(sphere(0.074, 'S', q), m.body, [0, -0.11, 0.005], [0, 0, 0], [1.08, 0.88, 1.05]))
    if (s < 0) {
      const paw = anchor('paw', 0.075)
      paw.position.set(0, -0.13, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- tail: thick, round to the +x side, curling up, with a round gold felt tip ------------
  const tail = group('part:tail', [0.1, 0.12, -0.22])
  const base = group('tail-base')
  const baseLength = orientBetween(base, [0, 0, 0], [0.24, -0.04, 0.08])
  base.add(mesh(capsule(0.068, baseLength, q), m.body))
  tail.add(base)
  const up = group('tail-up')
  const upLength = orientBetween(up, [0.24, -0.04, 0.08], [0.3, 0.17, 0.16])
  up.add(mesh(capsule(0.05, upLength, q), m.body))
  const tip = mesh(sphere(0.06, 'S', q), m.accent, [0, upLength / 2 + 0.05, 0], [0, 0, 0], [1, 1.25, 0.55])
  tip.userData.stageRole = 'extra'
  up.add(tip)
  tail.add(up)
  root.add(tail)

  // ---- wings: little round felt wings on the back, opened out and up -----------------------
  const wings = group('part:wings', [0, 0.5, -0.2])
  for (const s of [-1, 1]) {
    const wing = group('wing', [s * 0.12, 0, -0.02], [0.3, s * 0.35, -s * 0.95])
    const main = mesh(sphere(0.13, 'S', q), m.body, [0, 0.14, 0], [0, 0, 0], [0.9, 1.25, 0.26])
    main.userData.stageRole = 'extra'
    wing.add(main)
    wings.add(wing)
  }
  root.add(wings)

  // ---- seat: on the floor under the hips ----------------------------------------------------
  root.add(anchor('seat', 0.58))
  return root
}

export const bookDragon: CreatureModel = { id: 'book-dragon', build: buildBookDragon }
