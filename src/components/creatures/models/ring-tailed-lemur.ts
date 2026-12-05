/**
 * Ring-tailed lemur (T-0027 Design §8.14; restyled as a felt toy, Hanna 5 December 2026:
 * `../felt.ts`): the tallest silhouette, by its tail.
 *
 * Sitting up like a plush toy: a soft grey body with a white tummy, stubby grey arms with
 * dark little hands, and the long ringed tail held up beside it in a curl. The felt-toy look
 * of Hanna's reference fox, as a lemur: a big round grey head with a white face, dark eye
 * rings round big glossy eyes ringed amber, a dark pointed little muzzle with a glossy nose
 * and a tiny smile under it on the white chin, and white triangle ears with a grey back.
 *
 * Primitives (28): body, tummy, 2 feet; head, white face, 2 eye rings, 2 amber rings, muzzle,
 * nose, smile, 2 ears (grey back, white front); 2 eyes + 2 highlights; 2 arms;
 * tail: 8 felt tube bands along one curve, dark and white in turn, and the round dark tip.
 * Nothing tagged `detail` (every marking carries the lemur). Tagged `foot`: the feet.
 * No `extra` meshes, no `satin`.
 * Draw calls after the merge: 7 (body, head, head nose, eyes, arm L, arm R, tail). The tail
 * bands are `TubeGeometry` along parts of one curve, so the rings meet without a seam.
 */
import * as THREE from 'three'
import { anchor, capsule, cone, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltNose, feltSmile } from '../felt'

type Vec3 = [number, number, number]

/** A stretch [from, to] (0..1, by length) of a curve, as a curve of its own. */
class Stretch extends THREE.Curve<THREE.Vector3> {
  constructor(
    private readonly curve: THREE.Curve<THREE.Vector3>,
    private readonly from: number,
    private readonly to: number,
  ) {
    super()
  }
  getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
    return this.curve.getPointAt(this.from + (this.to - this.from) * t, target)
  }
}

export function buildRingTailedLemur(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'ring-tailed-lemur'

  // ---- body: pivot at the body centre (0, 0.31, 0); a soft round plush body -----------------
  const body = group('part:body', [0, 0.31, 0])
  body.add(mesh(sphere(0.28, 'L', q), m.body, [0, -0.01, 0], [0, 0, 0], [1.02, 1.06, 0.9]))
  // the white tummy
  body.add(mesh(sphere(0.18, 'M', q), m.belly, [0, -0.04, 0.17], [0, 0, 0], [0.95, 1.08, 0.56]))
  // round grey feet sticking out in front
  for (const s of [-1, 1]) {
    const foot = mesh(sphere(0.1, 'S', q), m.body, [s * 0.16, -0.245, 0.19], [0, s * 0.15, 0], [1.05, 0.66, 1.35])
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

  // ---- head: big and round, grey, with a white face; pivot where head meets body ------------
  const head = group('part:head', [0, 0.56, 0.02])
  const HC: Vec3 = [0, 0.1, 0.01]
  const HR: Vec3 = [0.29, 0.255, 0.25]
  head.add(mesh(sphere(0.26, 'L', q), m.body, HC, [0, 0, 0], [HR[0] / 0.26, HR[1] / 0.26, HR[2] / 0.26]))
  // the white face: a flatter ellipsoid standing a little proud of the head's front
  const FC: Vec3 = [0, 0.075, 0.075]
  const FR: Vec3 = [0.24, 0.205, 0.205]
  head.add(mesh(sphere(0.2, 'M', q), m.belly, FC, [0, 0, 0], [FR[0] / 0.2, FR[1] / 0.2, FR[2] / 0.2]))
  const onFace = (x: number, y: number, lift = 0): Vec3 => [x, y, front(FC, FR, x, y) + lift]
  // white triangle ears with a grey back, high and leaning out
  for (const s of [-1, 1]) {
    const ear = group('ear', [s * 0.19, 0.3, -0.03], [0, 0, -s * 0.45])
    ear.add(mesh(cone(0.095, 0.16, q), m.body, [0, 0.06, -0.012], [0, 0, 0], [1, 1, 0.5]))
    ear.add(mesh(cone(0.08, 0.135, q), m.belly, [0, 0.055, 0.012], [0, 0, 0], [1, 1, 0.42]))
    head.add(ear)
  }
  // dark eye rings, slanting down toward the muzzle; an amber ring round each eye inside them
  const eyeY = 0.115
  const eyeX = 0.102
  for (const s of [-1, 1]) {
    head.add(mesh(sphere(0.068, 'S', q), m.accent, onFace(s * (eyeX + 0.006), eyeY - 0.008, -0.012), [0, s * 0.4, -s * 0.5], [1, 1.2, 0.36]))
    head.add(mesh(sphere(0.056, 'S', q), m.accent2, onFace(s * eyeX, eyeY, -0.004), [0, s * 0.38, 0], [1, 1.02, 0.3]))
  }
  // the dark pointed little muzzle, a glossy nose on its tip, the tiny smile on the white chin
  head.add(mesh(sphere(0.062, 'S', q), m.accent, onFace(0, 0.03, -0.03), [0.12, 0, 0], [0.92, 0.72, 1.45]))
  head.add(feltNose(m, q, onFace(0, 0.045, 0.052), 0.024))
  head.add(feltSmile(m, q, onFace(0, -0.035, 0.002), 0.042, -0.35))
  // eyes: big glossy beads with a white highlight, in the amber rings
  const eyes = feltEyes(group('part:eyes', [0, eyeY, 0]), m, q, { x: eyeX, z: front(FC, FR, eyeX, eyeY) - 0.004, r: 0.042 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.26)
  headAnchor.position.set(...HC)
  const hat = anchor('hat', 0.2)
  hat.position.set(0, 0.35, 0.01)
  const face = anchor('face', 0.29)
  face.position.set(0, eyeY, front(FC, FR, 0, eyeY) + 0.01)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- arms: grey, pivot at the shoulders, stubby, resting on the tummy --
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.205, 0.42, 0.12])
    const limb = group('limb', [-s * 0.01, -0.06, 0.03], [-0.9, 0, s * 0.75])
    limb.add(mesh(capsule(0.068, 0.13, q), m.body))
    if (s < 0) {
      const paw = anchor('paw', 0.075)
      paw.position.set(0, -0.14, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- tail: out to +x behind, straight up beside the body, curling over inward at the top
  const pivot: Vec3 = [0.1, 0.08, -0.22]
  const tail = group('part:tail', pivot)
  const path = new THREE.CatmullRomCurve3(
    (
      [
        [0.1, 0.075, -0.22],
        [0.27, 0.075, -0.26],
        [0.37, 0.17, -0.25],
        [0.41, 0.33, -0.23],
        [0.42, 0.5, -0.21],
        [0.42, 0.66, -0.2],
        [0.42, 0.8, -0.19],
        [0.4, 0.92, -0.18],
        [0.33, 0.97, -0.17],
        [0.27, 0.93, -0.17],
        [0.28, 0.85, -0.17],
      ] as Vec3[]
    ).map(([x, y, z]) => new THREE.Vector3(x - pivot[0], y - pivot[1], z - pivot[2])),
  )
  const BANDS = 8
  const R = 0.062
  for (let i = 0; i < BANDS; i++) {
    // the first band starts a little inside the body; the last ends where the tip ball sits
    const tube = new THREE.TubeGeometry(new Stretch(path, i / BANDS, (i + 1) / BANDS), q === 'high' ? 3 : 2, R, q === 'high' ? 9 : 6, false)
    tail.add(mesh(tube, i % 2 === 0 ? m.belly : m.accent))
  }
  tail.add(mesh(sphere(R * 0.86, 'S', q), m.accent, path.getPointAt(1).toArray() as Vec3))
  root.add(tail)

  // ---- seat: on the floor under the hips ----------------------------------------------
  root.add(anchor('seat', 0.58))
  return root
}

export const ringTailedLemur: CreatureModel = { id: 'ring-tailed-lemur', build: buildRingTailedLemur }
