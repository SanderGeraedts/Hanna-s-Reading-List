/**
 * Starlight unicorn (T-0027 Design §8.20; restyled as a felt toy, Hanna 5 December 2026:
 * `../felt.ts`): a soft pearly-white plush pony with a pastel rainbow mane.
 *
 * Sitting up like a plush toy, as before. The felt-toy look of Hanna's reference fox, as a
 * unicorn: a big round pearly head with a soft rounded muzzle, two pink nostril dots and a tiny
 * smile, big glossy eyes, small ears with pink insides and a small gold horn with a stitched
 * spiral winding up it. The mane and the tail are soft felt puffs in pastel rainbow colours
 * (pink, butter yellow, mint, lavender), a forelock puff in front of the horn. Little lavender
 * hooves, stubby arms, and tiny gold stars stitched on its flanks.
 *
 * The palette: `belly` is the mint of the rainbow (a white unicorn needs no lighter tummy, and
 * a mint muzzle would look odd, so its muzzle is body felt), `nose` the pink, `accent` the
 * gold (the horn in satin, the yellow puffs in felt), `accent2` the lavender (puffs, hooves).
 *
 * Primitives (34): body, 2 hooves, 2 flank stars (one stitched thread each, `feltThread`);
 * head, muzzle, 2 nostrils, smile, 2 ears + 2 pink insides, horn + its stitched spiral,
 * 6 mane puffs; 2 eyes + 2 highlights; 2 arms + 2 hooves; tail: 4 puffs.
 * Tagged `detail` (dropped on low): the flank stars, the inner ears.
 * Tagged `extra`: the horn and its spiral, the mane puffs. Tagged `foot`: the hooves.
 * Tagged `satin`: the horn and its spiral.
 * Draw calls after the merge: 9 (body, head, head nose, head satin, eyes, arm L, arm R, tail).
 */
import * as THREE from 'three'
import { anchor, capsule, cone, creatureMaterials, front, group, mesh, sphere } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes, feltSmile, feltThread, outline } from '../felt'

type Vec3 = [number, number, number]

export function buildStarlightUnicorn(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'starlight-unicorn'

  // ---- body: pivot at the body centre (0, 0.31, 0) -----------------------------------------
  const body = group('part:body', [0, 0.31, 0])
  const BR: Vec3 = [0.29, 0.29 * 1.08, 0.29 * 0.88]
  body.add(mesh(sphere(0.29, 'L', q), m.body, [0, 0, 0], [0, 0, 0], [1, 1.08, 0.88]))
  // little lavender felt hooves as the feet
  for (const s of [-1, 1]) {
    const hoof = mesh(sphere(0.1, 'S', q), m.accent2, [s * 0.16, -0.245, 0.19], [0, s * 0.15, 0], [1.08, 0.66, 1.3])
    hoof.userData.stageRole = 'foot'
    body.add(hoof)
  }
  // tiny gold stars stitched on the flanks, each one stroke round a five-pointed star
  const flank = (y: number, z: number) => BR[0] * Math.sqrt(Math.max(0, 1 - (y / BR[1]) ** 2 - (z / BR[2]) ** 2)) + 0.003
  for (const [s, cy, cz, size] of [
    [1, -0.05, 0.08, 0.04],
    [-1, -0.02, 0.06, 0.035],
  ]) {
    const points: Vec3[] = [0, 2, 4, 1, 3].map((k) => {
      const a = Math.PI / 2 + (k * 2 * Math.PI) / 5
      const y = cy + size * Math.sin(a)
      const z = cz + s * size * Math.cos(a)
      return [s * flank(y, z), y, z]
    })
    const starStitch = feltThread(m, 'accent', outline(points), 5, 0.0055)
    starStitch.userData.detail = true
    body.add(starStitch)
  }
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
  const HR: Vec3 = [0.295, 0.26, 0.255]
  head.add(mesh(sphere(0.27, 'L', q), m.body, HC, [0, 0, 0], [HR[0] / 0.27, HR[1] / 0.27, HR[2] / 0.27]))
  // the soft rounded pony muzzle, two pink nostril dots on it and the tiny smile under them
  const MC: Vec3 = [0, 0.015, 0.195]
  const MR: Vec3 = [0.13, 0.085, 0.095]
  head.add(mesh(sphere(0.1, 'S', q), m.body, MC, [0, 0, 0], [MR[0] / 0.1, MR[1] / 0.1, MR[2] / 0.1]))
  for (const s of [-1, 1]) {
    head.add(mesh(sphere(0.014, 'XS', q), m.nose, [s * 0.045, 0.04, front(MC, MR, s * 0.045, 0.04) - 0.002], [0, 0, 0], [1.25, 0.8, 0.7]))
  }
  head.add(feltSmile(m, q, [0, -0.012, front(MC, MR, 0, -0.012) + 0.002], 0.06, -0.3))
  // small pointed ears with pink insides, leaning out
  for (const s of [-1, 1]) {
    const ear = group('ear', [s * 0.17, 0.32, -0.03], [0, 0, -s * 0.42])
    ear.add(mesh(cone(0.065, 0.15, q), m.body, [0, 0.04, 0], [0, 0, 0], [1, 1, 0.55]))
    const inner = mesh(cone(0.04, 0.1, q), m.nose, [0, 0.025, 0.02], [0, 0, 0], [1, 1, 0.3])
    inner.userData.detail = true
    ear.add(inner)
    head.add(ear)
  }
  // the small gold horn on the forehead, a stitched spiral winding up it
  const horn = group('horn', [0, 0.33, 0.1], [0.3, 0, 0])
  horn.userData.stageRole = 'extra'
  const hornCone = mesh(cone(0.042, 0.19, q), m.accent, [0, 0.095, 0])
  hornCone.userData.satin = true
  horn.add(hornCone)
  const spiral: Vec3[] = []
  for (let i = 0; i <= 10; i++) {
    const t = 0.015 + (i / 10) * 0.14
    const r = 0.042 * (1 - t / 0.19) + 0.003
    const a = i * 1.1
    spiral.push([r * Math.sin(a), t, r * Math.cos(a)])
  }
  const spiralCurve = new THREE.CatmullRomCurve3(spiral.map((v) => new THREE.Vector3(...v)))
  const spiralStitch = feltThread(m, 'accent', spiralCurve, q === 'high' ? 14 : 10, 0.006)
  spiralStitch.userData.satin = true
  horn.add(spiralStitch)
  head.add(horn)
  // the pastel rainbow mane: felt puffs from a forelock in front of the horn, over the crown and
  // down its left side (+x, the tail side), so it shows from the front
  const puffs: [number, number, number, number, THREE.Material][] = [
    [0.04, 0.34, 0.13, 0.065, m.nose],
    [0.12, 0.34, -0.05, 0.095, m.accent],
    [0.21, 0.27, -0.11, 0.1, m.belly],
    [0.26, 0.15, -0.14, 0.1, m.accent2],
    [0.27, 0.03, -0.13, 0.095, m.nose],
    [0.235, -0.08, -0.1, 0.085, m.accent],
  ]
  for (const [x, y, z, r, material] of puffs) {
    const puff = mesh(sphere(r, 'S', q), material, [x, y, z], [0, 0.4, 0.3], [1.1, 0.88, 0.95])
    puff.userData.stageRole = 'extra'
    head.add(puff)
  }
  // eyes: big glossy beads with a white highlight
  const eyeY = 0.13
  const eyes = feltEyes(group('part:eyes', [0, eyeY, 0]), m, q, { x: 0.112, z: front(HC, HR, 0.112, eyeY) - 0.008, r: 0.052 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.27)
  headAnchor.position.set(...HC)
  const hat = anchor('hat', 0.22)
  hat.position.set(0, 0.348, -0.08)
  hat.rotation.x = -0.35
  const face = anchor('face', 0.29)
  face.position.set(0, eyeY, front(HC, HR, 0, eyeY) + 0.01)
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- arms: pivot at the shoulders, stubby, resting on the tummy, little lavender hooves ---
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.21, 0.42, 0.13])
    const limb = group('limb', [-s * 0.01, -0.06, 0.03], [-0.9, 0, s * 0.75])
    limb.add(mesh(capsule(0.07, 0.12, q), m.body))
    limb.add(mesh(sphere(0.074, 'S', q), m.accent2, [0, -0.115, 0.005], [0, 0, 0], [1.05, 0.8, 1.05]))
    if (s < 0) {
      const paw = anchor('paw', 0.075)
      paw.position.set(0, -0.135, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- tail: four rainbow felt puffs from the lower back out to the +x side, curling down --
  const tail = group('part:tail', [0.08, 0.13, -0.22])
  for (const [x, y, z, r, material] of [
    [0.06, 0.03, -0.03, 0.095, m.accent2],
    [0.16, 0.07, 0.0, 0.092, m.belly],
    [0.24, 0.03, 0.06, 0.088, m.accent],
    [0.28, -0.04, 0.13, 0.08, m.nose],
  ] as [number, number, number, number, THREE.Material][]) {
    tail.add(mesh(sphere(r, 'S', q), material, [x, y, z], [0, 0.4, 0.3], [1.1, 0.88, 0.95]))
  }
  root.add(tail)

  // ---- seat: on the floor under the hips ----------------------------------------------------
  root.add(anchor('seat', 0.58))
  return root
}

export const starlightUnicorn: CreatureModel = { id: 'starlight-unicorn', build: buildStarlightUnicorn }
