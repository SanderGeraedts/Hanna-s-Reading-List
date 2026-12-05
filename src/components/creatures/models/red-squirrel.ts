/**
 * Eurasian red squirrel (T-0027 Design §8.4; restyled as a felt toy, Hanna 5 December 2026:
 * `../felt.ts`).
 *
 * Sitting up like a plush toy, paws held together in front of the cream tummy. The felt-toy
 * look of Hanna's reference fox, as a squirrel: a big round head with a cream lower face and
 * a short muzzle, a small dark nose and a tiny smile, big glossy eyes, rounded ears with cream
 * insides and soft darker ear tufts, big rounded feet, and a huge fluffy tail of soft puffs
 * standing up behind and curling forward over its back.
 *
 * Primitives (28): body, tummy, 2 feet; head, cream lower face, muzzle, nose, smile, 2 ears +
 * 2 inner ears + 2 tufts; 2 eyes + 2 highlights; 2 arms + 2 paws; tail: 4 puffs and the
 * darker curled tip.
 * Tagged `detail` (dropped on low): the inner ears.
 * Tagged `extra`: the ear tufts and the muzzle. Tagged `foot`: the feet. No `satin`.
 * Draw calls after the merge: see the model test's log.
 */
import * as THREE from 'three'
import { anchor, capsule, cone, creatureMaterials, front, group, mesh, orientBetween, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltNose, feltSmile } from '../felt'

type Vec3 = [number, number, number]

export function buildRedSquirrel(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'red-squirrel'

  // ---- body: pivot at the body centre (0, 0.31, 0); a soft pear with a cream tummy ---------
  const body = group('part:body', [0, 0.31, 0])
  body.add(mesh(sphere(0.26, 'L', q), m.body, [0, -0.03, 0], [0, 0, 0], [1.02, 1.1, 0.88]))
  body.add(mesh(sphere(0.18, 'M', q), m.belly, [0, -0.04, 0.155], [0, 0, 0], [0.95, 1.15, 0.58]))
  // big rounded hind feet in front
  for (const s of [-1, 1]) {
    const foot = mesh(sphere(0.1, 'S', q), m.body, [s * 0.15, -0.245, 0.17], [0, 0, 0], [1.0, 0.62, 1.45])
    foot.userData.stageRole = 'foot'
    body.add(foot)
  }
  const neck = anchor('neck', 0.18)
  neck.position.set(0, 0.25, 0)
  body.add(neck)
  const back = anchor('back', 0.46)
  back.position.set(0, 0.05, -0.235)
  back.rotation.y = Math.PI
  body.add(back)
  root.add(body)

  // ---- head: big and round; pivot where head meets body ------------------------------------
  const head = group('part:head', [0, 0.56, 0.02])
  const HC: Vec3 = [0, 0.1, 0.01]
  const HR: Vec3 = [0.29, 0.25, 0.25]
  head.add(mesh(sphere(0.27, 'L', q), m.body, HC, [0, 0, 0], [HR[0] / 0.27, HR[1] / 0.27, HR[2] / 0.27]))
  // the cream lower face, bulging forward a little, like the felt fox's
  head.add(mesh(sphere(0.19, 'M', q), m.belly, [0, 0.01, 0.085], [0, 0, 0], [1.25, 0.6, 0.92]))
  // the short muzzle, nose and smile grow with the stage (`extra`), scaled from the face
  const snout = group('snout', [0, 0.03, 0.2])
  snout.userData.stageRole = 'extra'
  snout.add(mesh(sphere(0.07, 'S', q), m.belly, [0, 0, 0.04], [0, 0, 0], [1.2, 0.85, 0.9]))
  snout.add(feltNose(m, q, [0, 0.03, 0.1], 0.03))
  snout.add(feltSmile(m, q, [0, -0.022, 0.098], 0.045, -0.3))
  head.add(snout)
  // rounded ears with cream insides, each with a soft darker tuft (`extra`: a baby's is small)
  for (const s of [-1, 1]) {
    const ear = group('ear', [s * 0.15, 0.3, -0.03], [0, 0, -s * 0.28])
    ear.add(mesh(cone(0.085, 0.17, q), m.body, [0, 0.06, 0], [0, 0, 0], [1, 1, 0.55]))
    const inner = mesh(cone(0.052, 0.11, q), m.belly, [0, 0.04, 0.025], [0, 0, 0], [1, 1, 0.3])
    inner.userData.detail = true
    ear.add(inner)
    const tuft = group('tuft', [0, 0.1, 0])
    tuft.userData.stageRole = 'extra'
    tuft.add(mesh(sphere(0.045, 'S', q), m.accent, [s * 0.01, 0.035, 0], [0, 0, -s * 0.2], [0.95, 1.45, 0.7]))
    ear.add(tuft)
    head.add(ear)
  }
  // eyes: big glossy beads with a white highlight
  const eyes = feltEyes(group('part:eyes', [0, 0.13, 0]), m, q, { x: 0.115, z: front(HC, HR, 0.115, 0.13) - 0.012, r: 0.054 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.27)
  headAnchor.position.set(0, 0.1, 0.01)
  const hat = anchor('hat', 0.2)
  hat.position.set(0, 0.35, 0.01)
  const face = anchor('face', 0.29)
  face.position.set(0, 0.13, 0.25)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- arms: pivot at the shoulders, stubby, the paws held together in front of the chest --
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.19, 0.45, 0.1])
    const limb = group('limb')
    const length = orientBetween(limb, [0, 0, 0], [-s * 0.13, -0.06, 0.15])
    limb.add(mesh(capsule(0.062, length - 0.07, q), m.body))
    limb.add(mesh(sphere(0.068, 'S', q), m.body, [0, length / 2 + 0.015, 0], [0, 0, 0], [1.05, 0.95, 1.05]))
    if (s < 0) {
      const paw = anchor('paw', 0.065)
      paw.position.set(0, length / 2 + 0.03, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- tail: huge and fluffy, a column of soft puffs standing up behind, leaning out to +x,
  // ---- then curling forward over the back, its darker tip curled down ----------------------
  const tail = group('part:tail', [0.06, 0.1, -0.2])
  const puffs: [Vec3, number, Vec3, Vec3][] = [
    [[0.0, 0.05, -0.05], 0.13, [0, 0, 0], [1.0, 1.0, 0.95]],
    [[0.06, 0.3, -0.1], 0.165, [0.15, 0, -0.1], [1.0, 1.35, 0.9]],
    [[0.09, 0.6, -0.08], 0.17, [-0.3, 0, -0.08], [1.0, 1.2, 0.95]],
    [[0.09, 0.79, 0.06], 0.13, [-1.0, 0, 0], [0.95, 1.15, 0.95]],
  ]
  for (const [i, [at, r, turn, scale]] of puffs.entries()) tail.add(mesh(sphere(r, i === 0 || i === 3 ? 'S' : 'M', q), m.body, at, turn, scale))
  tail.add(mesh(sphere(0.085, 'S', q), m.accent, [0.085, 0.75, 0.18], [0.7, 0, 0], [0.95, 1.1, 0.9]))
  root.add(tail)

  // ---- seat: on the floor under the hips ----------------------------------------------
  root.add(anchor('seat', 0.58))
  return root
}

export const redSquirrel: CreatureModel = { id: 'red-squirrel', build: buildRedSquirrel }
