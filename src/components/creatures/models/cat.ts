/**
 * House cat (T-0027 Design §8.1; restyled as a felt toy, Hanna 5 December 2026: `../felt.ts`).
 *
 * Sitting up like a plush toy: a soft pear body with a cream tummy, big rounded paws in front,
 * stubby arms resting on the tummy. The felt-toy look of Hanna's reference fox, as a cat: a
 * big round head, pointy rounded ears with pink insides, big glossy eyes, a cream muzzle of
 * two whisker pads with a small pink nose and a tiny "ω" smile, whiskers as stitched lines,
 * the tabby stripes on the forehead and back, and a long tail curling up at the +x side.
 *
 * Primitives (39): body, tummy, 2 feet, 3 back stripes; head, 2 ears + 2 inner ears, 2
 * whisker pads, chin, nose, 2 smile arcs, 3 forehead stripes, 4 whiskers of 2 stitches each;
 * 2 eyes + 2 highlights; 2 arms + 2 paws; tail: the curl and its tip.
 * Tagged `detail` (dropped on low): back stripes, inner ears, whiskers.
 * Tagged `foot`: the feet. No `extra` meshes, no `satin`.
 * Draw calls after the merge: 7 (body, head, head nose, eyes, arm L, arm R, tail).
 */
import * as THREE from 'three'
import { anchor, capsule, cone, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltNose, feltSmile, feltStitch } from '../felt'

type Vec3 = [number, number, number]

export function buildCat(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'cat'

  // ---- body: pivot at the body centre (0, 0.31, 0); a soft pear, narrower at the top -----
  const body = group('part:body', [0, 0.31, 0])
  body.add(mesh(sphere(0.27, 'L', q), m.body, [0, -0.02, 0], [0, 0, 0], [1.02, 1.08, 0.9]))
  body.add(mesh(sphere(0.18, 'M', q), m.belly, [0, -0.04, 0.165], [0, 0, 0], [0.95, 1.12, 0.58]))
  // big rounded felt paws sticking out in front
  for (const s of [-1, 1]) {
    const foot = mesh(sphere(0.1, 'S', q), m.body, [s * 0.15, -0.245, 0.19], [0, 0, 0], [1.05, 0.62, 1.4])
    foot.userData.stageRole = 'foot'
    body.add(foot)
  }
  // three tabby stripes across the back
  for (const [i, y] of [0.12, 0.04, -0.04].entries()) {
    const stripe = mesh(sphere(0.06, 'XS', q), m.accent, [0, y, -0.228], [0.1 * (i - 1), 0, 0], [1.7, 0.3, 0.35])
    stripe.userData.detail = true
    body.add(stripe)
  }
  const neck = anchor('neck', 0.18)
  neck.position.set(0, 0.25, 0)
  body.add(neck)
  const back = anchor('back', 0.48)
  back.position.set(0, 0.05, -0.245)
  back.rotation.y = Math.PI
  body.add(back)
  root.add(body)

  // ---- head: big and round, a little wider than tall; pivot where head meets body ---------
  const head = group('part:head', [0, 0.56, 0.02])
  const HC: Vec3 = [0, 0.1, 0.01]
  const HR: Vec3 = [0.3, 0.255, 0.255]
  head.add(mesh(sphere(0.27, 'L', q), m.body, HC, [0, 0, 0], [HR[0] / 0.27, HR[1] / 0.27, HR[2] / 0.27]))
  // pointy ears with rounded tips, flattened like felt, pink inside
  for (const s of [-1, 1]) {
    const ear = group('ear', [s * 0.16, 0.3, -0.02], [0, 0, -s * 0.32])
    ear.add(mesh(cone(0.11, 0.2, q), m.body, [0, 0.07, 0], [0, 0, 0], [1, 1, 0.5]))
    const inner = mesh(cone(0.07, 0.14, q), m.accent2, [0, 0.05, 0.03], [0, 0, 0], [1, 1, 0.3])
    inner.userData.detail = true
    ear.add(inner)
    head.add(ear)
  }
  // the cream muzzle: two round whisker pads and a small chin under them
  const onFace = (x: number, y: number, lift = 0): Vec3 => [x, y, front(HC, HR, x, y) + lift]
  for (const s of [-1, 1]) head.add(mesh(sphere(0.058, 'S', q), m.belly, onFace(s * 0.045, 0.04, -0.035), [0, s * 0.3, 0], [1.1, 0.85, 0.8]))
  head.add(mesh(sphere(0.04, 'S', q), m.belly, onFace(0, -0.01, -0.03), [0, 0, 0], [1.1, 0.7, 0.7]))
  // a small pink nose on top of the pads, and the "ω" smile: two tiny arcs under it
  head.add(feltNose(m, q, onFace(0, 0.082, 0.012), 0.026))
  for (const s of [-1, 1]) head.add(feltSmile(m, q, onFace(s * 0.021, 0.035, 0.022), 0.04, -0.25))
  // whiskers: two stitched lines on each side, from the pads out over the cheeks
  for (const s of [-1, 1])
    for (const y of [0.05, 0.025]) {
      const whisker = feltStitch(m, 'accent', [onFace(s * 0.075, y, 0.018), onFace(s * 0.135, y + (y - 0.035) * 0.8, 0.006), onFace(s * 0.19, y + (y - 0.035) * 1.8, 0.004)])
      whisker.traverse((o) => (o.userData.detail = true))
      head.add(whisker)
    }
  // three short tabby stripes on the forehead
  head.add(mesh(sphere(0.03, 'XS', q), m.accent, onFace(0, 0.285, -0.012), [-0.85, 0, 0], [0.7, 1.8, 0.5]))
  for (const s of [-1, 1]) {
    head.add(mesh(sphere(0.026, 'XS', q), m.accent, onFace(s * 0.065, 0.272, -0.012), [-0.8, 0, s * 0.3], [0.7, 1.6, 0.5]))
  }
  // eyes: big glossy beads with a white highlight, wide apart on the middle of the face
  const eyes = feltEyes(group('part:eyes', [0, 0.13, 0]), m, q, { x: 0.118, z: front(HC, HR, 0.118, 0.13) - 0.012, r: 0.056 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.27)
  headAnchor.position.set(0, 0.1, 0.01)
  const hat = anchor('hat', 0.2)
  hat.position.set(0, 0.35, 0.01)
  const face = anchor('face', 0.3)
  face.position.set(0, 0.13, 0.26)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- arms: pivot at the shoulders, stubby, resting on the tummy, rounded paws -----------
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.2, 0.42, 0.12])
    const limb = group('limb', [-s * 0.01, -0.06, 0.03], [-0.9, 0, s * 0.75])
    limb.add(mesh(capsule(0.07, 0.12, q), m.body))
    limb.add(mesh(sphere(0.078, 'S', q), m.body, [0, -0.11, 0.005], [0, 0, 0], [1.05, 0.9, 1.05]))
    if (s < 0) {
      const paw = anchor('paw', 0.075)
      paw.position.set(0, -0.13, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- tail: long and soft, from the lower back round to the +x side, curling up at the end
  const tail = group('part:tail', [0.1, 0.08, -0.2])
  const curl = new THREE.CatmullRomCurve3(
    (
      [
        [0, 0, 0],
        [0.16, -0.045, 0.02],
        [0.28, -0.03, 0.14],
        [0.31, 0.08, 0.2],
        [0.29, 0.22, 0.2],
        [0.22, 0.3, 0.18],
        [0.17, 0.26, 0.17],
      ] as Vec3[]
    ).map((v) => new THREE.Vector3(...v)),
  )
  tail.add(mesh(new THREE.TubeGeometry(curl, q === 'high' ? 18 : 14, 0.048, 6, false), m.body))
  // the darker tip, rounding off the end of the curl
  tail.add(mesh(sphere(0.055, 'S', q), m.accent, [0.17, 0.26, 0.17]))
  root.add(tail)

  // ---- seat: on the floor under the hips ----------------------------------------------
  root.add(anchor('seat', 0.58))
  return root
}

export const cat: CreatureModel = { id: 'cat', build: buildCat }
