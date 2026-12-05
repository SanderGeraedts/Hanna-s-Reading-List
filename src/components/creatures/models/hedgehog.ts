/**
 * European hedgehog (T-0027 Design §8.6; restyled as a felt toy, Hanna 5 December 2026:
 * `../felt.ts`).
 *
 * Sitting up like a plush toy: a round brown body with a big cream tummy, tiny dark paws in
 * front and tiny arms resting on the tummy. The felt-toy look of Hanna's reference fox, as a
 * hedgehog: a big round cream face under a brown hood, a pointed little snout with a dark
 * rounded nose and a tiny smile under it, big glossy eyes, tiny round ears, and a soft spiky
 * back of felt tufts: short, fat 6-sided cones in the darker `accent`, swept back a little
 * like a hedgehog's spines, their bases sunk in the brown dome.
 *
 * Primitives (39): body (spine brown), cream tummy, 2 dark feet, 10 back tufts; cream head,
 * brown hood over the top and back of the head, 10 head tufts (6 round the rim, 2 as a fringe,
 * 2 behind), pointed snout, nose, smile, 2 tiny ears; 2 eyes + 2 highlights; 2 cream arms + 2
 * dark paws. No tail.
 * Nothing tagged `detail` (the tufts are the silhouette) or `extra`.
 * Tagged `foot`: the feet. No `satin`.
 * Draw calls after the merge: see the model test's log.
 */
import * as THREE from 'three'
import { anchor, capsule, cone, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltNose, feltSmile } from '../felt'

type Vec3 = [number, number, number]

export function buildHedgehog(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'hedgehog'

  /**
   * A soft felt tuft standing on the dome (an ellipsoid: centre, half sizes) at direction
   * `dir` from its centre: a short fat cone, swept back a little from the dome's normal.
   */
  const up = new THREE.Vector3(0, 1, 0)
  const sweep = new THREE.Vector3(0, 0.12, -0.5)
  function tuft(centre: Vec3, half: Vec3, dir: Vec3, size = 1): THREE.Mesh {
    const d = new THREE.Vector3(...dir).normalize()
    const at = new THREE.Vector3(d.x * half[0], d.y * half[1], d.z * half[2])
    const normal = new THREE.Vector3(at.x / half[0] ** 2, at.y / half[1] ** 2, at.z / half[2] ** 2).normalize()
    const tip = normal.clone().add(sweep).normalize()
    const t = mesh(cone(0.06 * size, 0.115 * size, q, 6), m.accent)
    t.position.set(...centre).add(at).addScaledVector(tip, 0.03 * size)
    t.quaternion.setFromUnitVectors(up, tip)
    return t
  }

  // ---- body: the brown dome with a big cream tummy; pivot (0, 0.31, 0) -------------------
  const bodyHalf: Vec3 = [0.29 * 1.05, 0.29 * 1.08, 0.29 * 0.92]
  const body = group('part:body', [0, 0.31, 0])
  body.add(mesh(sphere(0.29, 'L', q), m.body, [0, 0, 0], [0, 0, 0], [1.05, 1.08, 0.92]))
  body.add(mesh(sphere(0.21, 'M', q), m.belly, [0, -0.03, 0.17], [0, 0, 0], [0.95, 1.1, 0.62]))
  // tiny dark rounded paws in front
  for (const s of [-1, 1]) {
    const foot = mesh(sphere(0.085, 'S', q), m.accent, [s * 0.16, -0.25, 0.2], [0, 0, 0], [1.05, 0.62, 1.35])
    foot.userData.stageRole = 'foot'
    body.add(foot)
  }
  // ten tufts: four out of the sides (the spiky outline from the front), six over the back
  const backTufts: Vec3[] = [
    [1, 0.3, -0.25],
    [-1, 0.3, -0.25],
    [1, -0.25, -0.3],
    [-1, -0.25, -0.3],
    [0.55, 0.45, -0.7],
    [-0.55, 0.45, -0.7],
    [0.25, 0.05, -1],
    [-0.25, 0.05, -1],
    [0.5, -0.4, -0.75],
    [-0.5, -0.4, -0.75],
  ]
  for (const dir of backTufts) body.add(tuft([0, 0, 0], bodyHalf, dir))
  const neck = anchor('neck', 0.19)
  neck.position.set(0, 0.25, 0)
  body.add(neck)
  const back = anchor('back', 0.5)
  back.position.set(0, 0.05, -0.27)
  back.rotation.y = Math.PI
  body.add(back)
  root.add(body)

  // ---- head: big round cream face, brown hood behind it; pivot where head meets body -------
  const head = group('part:head', [0, 0.56, 0.02])
  const HC: Vec3 = [0, 0.1, 0.01]
  const HR: Vec3 = [0.27 * 1.08, 0.27 * 0.98, 0.27 * 0.95]
  head.add(mesh(sphere(0.27, 'L', q), m.belly, HC, [0, 0, 0], [1.08, 0.98, 0.95]))
  const hoodCentre: Vec3 = [0, 0.15, -0.08]
  const hoodHalf: Vec3 = [0.315, 0.28, 0.29]
  head.add(mesh(sphere(0.27, 'L', q), m.body, hoodCentre, [0, 0, 0], [hoodHalf[0] / 0.27, hoodHalf[1] / 0.27, hoodHalf[2] / 0.27]))
  // ten tufts: six round the rim (the round spiky outline), two as a fringe over the
  // forehead, two on the back of the head
  const rim = [15, -15, 45, -45, 75, -75].map((deg): Vec3 => {
    const a = (deg * Math.PI) / 180
    return [Math.sin(a), Math.cos(a), -0.15]
  })
  const headTufts: Vec3[] = [...rim, [0.28, 0.72, 0.55], [-0.28, 0.72, 0.55], [0.35, 0.5, -0.8], [-0.35, 0.5, -0.8]]
  for (const dir of headTufts) head.add(tuft(hoodCentre, hoodHalf, dir))
  const onFace = (x: number, y: number, lift = 0): Vec3 => [x, y, front(HC, HR, x, y) + lift]
  // the pointed little snout with a dark rounded nose at its tip, and the tiny smile under it
  head.add(mesh(sphere(0.075, 'M', q), m.belly, [0, 0.03, 0.27], [0.1, 0, 0], [0.92, 0.78, 1.5]))
  head.add(feltNose(m, q, [0, 0.042, 0.378], 0.03))
  head.add(feltSmile(m, q, onFace(0, -0.045, 0.004), 0.05, -0.25))
  // tiny round ears where the face meets the hood
  for (const s of [-1, 1]) {
    head.add(mesh(sphere(0.042, 'S', q), m.belly, [s * 0.215, 0.255, 0.09], [0, s * 0.5, 0], [1, 1, 0.6]))
  }
  // eyes: big glossy beads with a white highlight
  const eyes = feltEyes(group('part:eyes', [0, 0.13, 0]), m, q, { x: 0.112, z: front(HC, HR, 0.112, 0.13) - 0.012, r: 0.05 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.27)
  headAnchor.position.set(0, 0.1, 0.01)
  const hat = anchor('hat', 0.22)
  hat.position.set(0, 0.42, -0.03)
  const face = anchor('face', 0.29)
  face.position.set(0, 0.13, 0.26)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- arms: tiny, cream, pivot at the shoulders, resting on the tummy, dark paws --------
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.21, 0.42, 0.13])
    const limb = group('limb', [-s * 0.01, -0.06, 0.03], [-0.9, 0, s * 0.75])
    limb.add(mesh(capsule(0.06, 0.12, q), m.belly))
    limb.add(mesh(sphere(0.066, 'S', q), m.accent, [0, -0.11, 0.005], [0, 0, 0], [1.05, 0.9, 1.05]))
    if (s < 0) {
      const paw = anchor('paw', 0.07)
      paw.position.set(0, -0.13, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- seat: on the floor under the hips ----------------------------------------------
  root.add(anchor('seat', 0.61))
  return root
}

export const hedgehog: CreatureModel = { id: 'hedgehog', build: buildHedgehog }
