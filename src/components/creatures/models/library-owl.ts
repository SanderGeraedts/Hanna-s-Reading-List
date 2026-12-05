/**
 * Library owl (T-0027 Design §8.18; restyled as a felt toy, Hanna 5 December 2026:
 * `../felt.ts`): a round brown plush owl in little gold reading spectacles.
 *
 * Head and body almost in one, as before. The felt-toy look of Hanna's reference fox, as an
 * owl: a big round head with a cream heart-shaped facial disc laid flat on it, huge glossy
 * eyes with a white highlight behind small round gold spectacles, a tiny rounded gold beak,
 * small soft ear tufts; a cream chest with little V marks stitched on in rows, folded wings
 * with stitched feather edges and dark tips, and gold felt feet peeping out under the chest.
 *
 * Primitives (35): body, chest, 5 stitched Vs (2 strokes each), 2 feet; head, 2 facial-disc
 * lobes, beak, 2 ear tufts; 2 eyes + 2 highlights; spectacles: 2 rims and a bridge; 2 folded
 * wings + 2 dark wing tips + a stitched feather edge on each (2 strokes).
 * Tagged `detail` (dropped on low): the lowest row of Vs and the feather stitches.
 * Tagged `extra`: the ear tufts. Tagged `foot`: the feet.
 * Tagged `satin`: the spectacles (head only). No blush. Tagged `ownGlasses` too: they merge on
 * their own (`mesh:head:satin:own-glasses`) and hide while it wears glasses from the shop
 * (`dressCreature`), so the two pairs don't overlap (Hanna, 5 December 2026).
 * Draw calls after the merge: 7 (body, head, head nose, the spectacles, eyes, arm L, arm R).
 * No tail. Triangles: see the model test's log.
 */
import * as THREE from 'three'
import { anchor, cone, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltPatch, feltStitch } from '../felt'

type Vec3 = [number, number, number]

export function buildLibraryOwl(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'library-owl'

  // ---- body: pivot at the body centre (0, 0.31, 0), round as a ball of felt ----------------
  const body = group('part:body', [0, 0.31, 0])
  body.add(mesh(sphere(0.29, 'L', q), m.body, [0, 0, 0], [0, 0, 0], [1.05, 1.08, 0.9]))
  // the cream chest, standing a little proud of the brown, with V marks stitched on in rows
  const TC: Vec3 = [0, 0.0, 0.165]
  const TR: Vec3 = [0.18, 0.19, 0.125]
  body.add(mesh(sphere(0.2, 'M', q), m.belly, TC, [0, 0, 0], [TR[0] / 0.2, TR[1] / 0.2, TR[2] / 0.2]))
  for (const [x, y, row] of [
    [-0.045, 0.08, 0],
    [0.045, 0.08, 0],
    [-0.075, 0.0, 1],
    [0.075, 0.0, 1],
    [0, -0.08, 2],
  ]) {
    const points: Vec3[] = [
      [x - 0.02, y + 0.013],
      [x, y - 0.01],
      [x + 0.02, y + 0.013],
    ].map(([px, py]) => [px, py, front(TC, TR, px, py) + 0.003])
    const v = feltStitch(m, 'accent', points, 0.0055)
    if (row === 2) v.traverse((o) => (o.userData.detail = true))
    body.add(v)
  }
  // small gold felt feet peeping out under the chest
  for (const s of [-1, 1]) {
    const foot = mesh(sphere(0.085, 'S', q), m.accent2, [s * 0.11, -0.255, 0.2], [0, s * 0.15, 0], [1.1, 0.6, 1.3])
    foot.userData.stageRole = 'foot'
    body.add(foot)
  }
  const neck = anchor('neck', 0.2)
  neck.position.set(0, 0.25, 0)
  body.add(neck)
  const back = anchor('back', 0.5)
  back.position.set(0, 0.05, -0.26)
  back.rotation.y = Math.PI
  body.add(back)
  root.add(body)

  // ---- head: big and round; pivot where head meets body, sitting low into the body ---------
  const head = group('part:head', [0, 0.56, 0.02])
  const HC: Vec3 = [0, 0.08, 0.01]
  const HR: Vec3 = [0.3, 0.265, 0.255]
  head.add(mesh(sphere(0.27, 'L', q), m.body, HC, [0, 0, 0], [HR[0] / 0.27, HR[1] / 0.27, HR[2] / 0.27]))
  // the cream heart-shaped facial disc: two flat lobes leaning apart at the top, meeting at the beak
  for (const s of [-1, 1]) {
    head.add(feltPatch(m, 'belly', q, { c: HC, r: HR, x: s * 0.098, y: 0.1 }, { size: 0.13, stretch: [0.92, 1.12], flat: 0.3, turn: -s * 0.35, seg: 'M' }))
  }
  // eyes: huge glossy beads with a white highlight, on the disc
  const eyeY = 0.115
  const eyeZ = front(HC, HR, 0.1, eyeY) + 0.006
  const eyes = feltEyes(group('part:eyes', [0, eyeY, 0]), m, q, { x: 0.1, z: eyeZ, r: 0.06 })
  head.add(eyes)
  // little round gold reading spectacles round the eyes, with a bridge arching over the beak
  const rimSegments: [number, number] = q === 'high' ? [4, 14] : [3, 10]
  for (const s of [-1, 1]) {
    const rim = mesh(new THREE.TorusGeometry(0.078, 0.008, ...rimSegments), m.accent2, [s * 0.1, eyeY, eyeZ + 0.04], [0, s * 0.3, 0])
    rim.userData.satin = true
    rim.userData.ownGlasses = true
    head.add(rim)
  }
  const bridge = mesh(new THREE.TorusGeometry(0.024, 0.007, rimSegments[0], 6, Math.PI), m.accent2, [0, eyeY + 0.005, eyeZ + 0.058])
  bridge.userData.satin = true
  bridge.userData.ownGlasses = true
  head.add(bridge)
  // the tiny rounded gold beak, tip down, between the lobes
  const beakZ = front(HC, HR, 0, 0.045) + 0.022
  head.add(mesh(cone(0.03, 0.062, q), m.nose, [0, 0.045, beakZ], [Math.PI - 0.4, 0, 0], [1, 1, 0.8]))
  head.add(mesh(sphere(0.026, 'XS', q), m.nose, [0, 0.062, beakZ - 0.006], [0, 0, 0], [1.1, 0.8, 0.9]))
  // small soft ear tufts, leaning out
  for (const s of [-1, 1]) {
    const tuft = mesh(cone(0.06, 0.15, q), m.accent, [s * 0.17, 0.33, -0.01], [-0.1, 0, -s * 0.42], [1, 1, 0.55])
    tuft.userData.stageRole = 'extra'
    head.add(tuft)
  }
  const headAnchor = anchor('head', 0.27)
  headAnchor.position.set(...HC)
  const hat = anchor('hat', 0.22)
  hat.position.set(0, 0.34, 0.01)
  const face = anchor('face', 0.29)
  face.position.set(0, eyeY, front(HC, HR, 0, eyeY) + 0.01)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- wings as arms: folded down along the sides, a stitched feather edge, dark tips -------
  // the wing: an ellipsoid round (0, -0.13, 0) with these radii
  const WC: Vec3 = [0, -0.13, 0]
  const WR: Vec3 = [0.13 * 0.45, 0.13 * 1.45, 0.13 * 0.95]
  const outside = (y: number, z: number) =>
    WR[0] * Math.sqrt(Math.max(0, 1 - ((y - WC[1]) / WR[1]) ** 2 - ((z - WC[2]) / WR[2]) ** 2)) + 0.003
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.24, 0.44, 0.02])
    const wing = group('wing', [s * 0.035, -0.02, 0], [0.1, 0, s * 0.16])
    wing.add(mesh(sphere(0.13, 'M', q), m.body, WC, [0, 0, 0], [0.45, 1.45, 0.95]))
    wing.add(mesh(sphere(0.075, 'S', q), m.accent, [s * 0.004, -0.255, 0], [0, 0, 0], [0.52, 1, 0.9]))
    // one scalloped feather edge stitched across the outside of the wing
    const feathers = feltStitch(
      m,
      'accent',
      ([
        [-0.15, -0.075],
        [-0.175, 0],
        [-0.15, 0.075],
      ] as const).map(([y, z]) => [s * outside(y, z), y, z] as Vec3),
      0.0055,
    )
    feathers.traverse((o) => (o.userData.detail = true))
    wing.add(feathers)
    if (s < 0) {
      const paw = anchor('paw', 0.06)
      paw.position.set(0, -0.32, 0.02)
      wing.add(paw)
    }
    arm.add(wing)
    root.add(arm)
  }

  // ---- seat: on the floor under the hips ----------------------------------------------------
  root.add(anchor('seat', 0.6))
  return root
}

export const libraryOwl: CreatureModel = { id: 'library-owl', build: buildLibraryOwl }
