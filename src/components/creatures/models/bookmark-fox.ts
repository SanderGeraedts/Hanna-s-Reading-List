/**
 * Bookmark fox (T-0027 Design §8.19; restyled as a felt toy, Hanna 5 December 2026:
 * `../felt.ts`): a soft lilac plush fox whose tail is a long satin ribbon bookmark.
 *
 * Sitting up like a plush toy, as before (it has no walking poses). Its head is the red fox's
 * chibi felt head in its own colours: big and round, a cream lower face bulging into a short
 * muzzle with pointed cream cheeks, a small dark nose and a tiny smile, big glossy eyes, tall
 * ears with plum tips and cream insides. A cream bib, stubby arms and round feet in plum.
 * The tail is one long rose satin ribbon from the lower back, arching out to its left (+x) side
 * and falling to the floor, with a tiny plum book charm sewn on where it falls and a soft felt
 * tassel at its tip.
 *
 * Primitives (30): body, bib, 2 feet; head, lower face, 2 cheeks, muzzle, nose, smile; 2 ears
 * (body, plum tip, cream inside); 2 eyes + 2 highlights; 2 arms + 2 paws; tail: the ribbon,
 * the book charm (cover and pages), the tassel (knot and fringe).
 * Tagged `detail` (dropped on low): the cream inner ears, the charm's pages.
 * Tagged `extra`: the muzzle group (nose and smile; a kit's is smaller), the book charm.
 * Tagged `foot`: the feet. Tagged `satin`: the ribbon.
 * Draw calls after the merge: 8 (body, head, head nose, eyes, arm L, arm R, tail, tail satin).
 */
import * as THREE from 'three'
import { anchor, capsule, cone, creatureMaterials, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltBlock, feltCreature, feltEyes, feltNose, feltSmile } from '../felt'

type Vec3 = [number, number, number]

/**
 * A soft satin ribbon along a curve: a flat band `width` wide and `thickness` thick, its broad
 * side kept level across the curve (so it lies flat where it runs along the floor and hangs
 * flat where it falls). Open at both ends: they hide in the body and in the tassel.
 */
function ribbon(points: Vec3[], width: number, thickness: number, segments: number): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
  const up = new THREE.Vector3(0, 1, 0)
  const pos: number[] = []
  const index: number[] = []
  const across = new THREE.Vector3()
  const face = new THREE.Vector3()
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const p = curve.getPoint(t)
    const tangent = curve.getTangent(t)
    across.crossVectors(tangent, up).normalize()
    face.crossVectors(across, tangent).normalize()
    for (const [a, b] of [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ]) {
      pos.push(
        p.x + across.x * a * width * 0.5 + face.x * b * thickness * 0.5,
        p.y + across.y * a * width * 0.5 + face.y * b * thickness * 0.5,
        p.z + across.z * a * width * 0.5 + face.z * b * thickness * 0.5,
      )
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let k = 0; k < 4; k++) {
      const a = i * 4 + k
      const b = i * 4 + ((k + 1) % 4)
      const c = a + 4
      const d = b + 4
      index.push(a, c, b, b, c, d)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function buildBookmarkFox(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'bookmark-fox'

  // ---- body: pivot at the body centre (0, 0.31, 0) -----------------------------------------
  const body = group('part:body', [0, 0.31, 0])
  body.add(mesh(sphere(0.28, 'L', q), m.body, [0, -0.01, 0], [0, 0, 0], [1.02, 1.06, 0.9]))
  // the big cream bib down the front
  body.add(mesh(sphere(0.18, 'M', q), m.belly, [0, 0.02, 0.16], [0, 0, 0], [0.9, 1.15, 0.6]))
  // round plum feet sticking out in front
  for (const s of [-1, 1]) {
    const foot = mesh(sphere(0.095, 'S', q), m.accent, [s * 0.15, -0.25, 0.18], [0, s * 0.15, 0], [1.08, 0.66, 1.3])
    foot.userData.stageRole = 'foot'
    body.add(foot)
  }
  const neck = anchor('neck', 0.18)
  neck.position.set(0, 0.25, 0)
  body.add(neck)
  const back = anchor('back', 0.48)
  back.position.set(0, 0.05, -0.255)
  back.rotation.y = Math.PI
  body.add(back)
  root.add(body)

  // ---- head: the red fox's big round felt head; pivot where head meets body ----------------
  const head = group('part:head', [0, 0.56, 0.02])
  head.add(mesh(sphere(0.26, 'L', q), m.body, [0, 0.1, 0], [0, 0, 0], [1.12, 0.94, 0.95]))
  // the cream lower face, bulging forward a little, with pointed cream cheeks out to the sides
  head.add(mesh(sphere(0.2, 'M', q), m.belly, [0, 0.0, 0.085], [0, 0, 0], [1.4, 0.64, 0.95]))
  for (const s of [-1, 1]) head.add(mesh(sphere(0.065, 'S', q), m.belly, [s * 0.235, -0.03, 0.04], [0, 0, -s * 0.5], [1.6, 0.55, 0.8]))
  // the short muzzle, nose and smile grow with the stage (`extra`: a kit's is smaller)
  const snout = group('snout', [0, 0.01, 0.2])
  snout.userData.stageRole = 'extra'
  snout.add(mesh(sphere(0.085, 'S', q), m.belly, [0, 0, 0.045], [0, 0, 0], [1.15, 0.85, 0.95]))
  snout.add(feltNose(m, q, [0, 0.035, 0.12], 0.04))
  snout.add(feltSmile(m, q, [0, -0.027, 0.118], 0.055, -0.3))
  head.add(snout)
  // tall ears tilted a little outward: lilac, plum tips, cream inside; flattened like felt
  for (const s of [-1, 1]) {
    const ear = group('ear', [s * 0.16, 0.25, -0.03], [0, 0, -s * 0.32])
    ear.add(mesh(cone(0.13, 0.3, q), m.body, [0, 0.13, 0], [0, 0, 0], [1, 1, 0.5]))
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
  const hat = anchor('hat', 0.2)
  hat.position.set(0, 0.34, -0.02)
  const face = anchor('face', 0.3)
  face.position.set(0, 0.12, 0.24)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- arms: pivot at the shoulders, stubby, resting on the tummy, plum paws ---------------
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.2, 0.42, 0.12])
    const limb = group('limb', [-s * 0.01, -0.06, 0.03], [-0.9, 0, s * 0.75])
    limb.add(mesh(capsule(0.066, 0.11, q), m.body))
    limb.add(mesh(sphere(0.072, 'S', q), m.accent, [0, -0.11, 0.005], [0, 0, 0], [1.05, 0.85, 1.05]))
    if (s < 0) {
      const paw = anchor('paw', 0.075)
      paw.position.set(0, -0.13, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- tail: a long satin ribbon bookmark arching out to the +x side and down to the floor --
  // Pivot at the lower back; the floor is at y = -0.12 here.
  const tail = group('part:tail', [0, 0.12, -0.25])
  const path: Vec3[] = [
    [0, 0.06, 0.07],
    [0.02, 0.2, -0.05],
    [0.12, 0.31, -0.08],
    [0.26, 0.24, -0.04],
    [0.335, 0.07, 0.02],
    [0.345, -0.07, 0.12],
    [0.315, -0.1, 0.24],
    [0.27, -0.1, 0.32],
  ]
  const band = mesh(ribbon(path, 0.09, 0.014, q === 'high' ? 22 : 14), m.accent2)
  band.userData.satin = true
  tail.add(band)
  // the tiny book charm sewn on where the ribbon falls: a plum cover, cream pages
  const charm = group('charm', [0.352, 0.0, 0.06], [0.1, 1.35, 0.1])
  charm.userData.stageRole = 'extra'
  charm.add(mesh(feltBlock(1, 'S', q, 0.55), m.accent, [0, 0, 0.012], [0, 0, 0], [0.05, 0.062, 0.018]))
  const pages = mesh(new THREE.BoxGeometry(0.088, 0.112, 0.024), m.belly, [0.005, 0, 0.012])
  pages.userData.detail = true
  charm.add(pages)
  tail.add(charm)
  // the soft felt tassel at the ribbon's tip, lying on the floor: a round knot and a fringe
  const end = path[path.length - 1]
  tail.add(mesh(sphere(0.03, 'S', q), m.accent2, [end[0] - 0.008, end[1] + 0.012, end[2] + 0.01], [0, 0, 0], [1, 0.85, 1]))
  tail.add(mesh(cone(0.035, 0.09, q), m.accent2, [end[0] - 0.02, end[1] + 0.012, end[2] + 0.06], [-Math.PI / 2, 0, 0.2], [1, 1, 0.7]))
  root.add(tail)

  // ---- seat: on the floor under the hips ----------------------------------------------------
  root.add(anchor('seat', 0.58))
  return root
}

export const bookmarkFox: CreatureModel = { id: 'bookmark-fox', build: buildBookmarkFox }
