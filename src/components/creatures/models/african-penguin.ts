/**
 * African penguin (T-0027 Design §8.15; restyled as a felt toy, Hanna 5 December 2026:
 * `../felt.ts`).
 *
 * The middle-sized, slimmer one of the three penguins: a charcoal back, a cream-white front
 * with a thin black band arching across the chest and down the flanks, a few black speckles
 * under it, and black feet. The felt-toy look of Hanna's reference fox, as an African penguin:
 * a big round dark head with a white felt stripe arching over the eyes and down the cheeks, a
 * pink patch above each big glossy eye, and a short black beak with a pale band near its tip.
 *
 * Primitives (23): body, white front, chest band, 4 speckles, 2 feet; head, face stripe,
 * 2 pink patches, beak, beak band; 2 eyes + 2 highlights; 2 flippers; tail stub.
 * Tagged `detail` (dropped on low): the speckles. Tagged `foot`: the feet.
 * No `extra` meshes, no `satin`.
 * Draw calls after the merge: 7 (body, head, head beak, eyes, flipper L, flipper R, tail).
 */
import * as THREE from 'three'
import { anchor, creatureMaterials, front, group, mesh, sphere, torus } from '../model'
import type { CreatureModel, CreatureParams } from '../model'
import { feltCreature, feltEyes } from '../felt'

type Vec3 = [number, number, number]

export function buildAfricanPenguin(p: CreatureParams): THREE.Group {
  const q = p.quality
  const m = creatureMaterials(p)
  const root = feltCreature(new THREE.Group())
  root.name = 'african-penguin'

  // ---- body: a slimmer egg, pivot at its centre (0, 0.32, 0) -------------------------------
  const body = group('part:body', [0, 0.32, 0])
  body.add(mesh(sphere(0.3, 'L', q), m.body, [0, 0, 0], [0, 0, 0], [0.98, 1.08, 0.9]))
  // the cream-white front
  const FC: Vec3 = [0, -0.02, 0.115]
  const FR: Vec3 = [0.2156, 0.2695, 0.1715]
  body.add(mesh(sphere(0.245, 'L', q), m.belly, FC, [0, 0, 0], [FR[0] / 0.245, FR[1] / 0.245, FR[2] / 0.245]))
  // the thin black band: an arch across the top of the chest and down both flanks, lying on
  // the front like a circle of latitude (so it hugs the felt all the way round)
  const z0 = 0.11
  const shrink = Math.sqrt(1 - (z0 / FR[2]) ** 2)
  body.add(
    mesh(torus(FR[0] * shrink, 0.014, q, Math.PI * 1.15), m.accent, [0, FC[1], FC[2] + z0], [0, 0, -Math.PI * 0.075], [1, FR[1] / FR[0], 1]),
  )
  // a few black speckles under the band
  for (const [x, y] of [
    [-0.075, -0.1],
    [0.085, -0.125],
    [0.015, -0.165],
    [-0.03, -0.21],
  ]) {
    const spot = mesh(sphere(0.015, 'XS', q), m.accent, [x, y, front(FC, FR, x, y) - 0.002], [0, 0, 0], [1, 1, 0.5])
    spot.userData.detail = true
    body.add(spot)
  }
  // black feet
  for (const s of [-1, 1]) {
    const foot = mesh(sphere(0.1, 'M', q), m.body, [s * 0.12, -0.285, 0.17], [0, s * 0.25, 0], [1.1, 0.5, 1.45])
    foot.userData.stageRole = 'foot'
    body.add(foot)
  }
  const neck = anchor('neck', 0.18)
  neck.position.set(0, 0.26, 0)
  body.add(neck)
  const back = anchor('back', 0.48)
  back.position.set(0, 0.04, -0.27)
  back.rotation.y = Math.PI
  body.add(back)
  root.add(body)

  // ---- head: big, round and dark; pivot (0, 0.6, 0.02) ---------------------------------------
  const head = group('part:head', [0, 0.6, 0.02])
  const HC: Vec3 = [0, 0.15, 0]
  const HR: Vec3 = [0.276, 0.26, 0.254]
  head.add(mesh(sphere(0.265, 'L', q), m.body, HC, [0, 0, 0], [HR[0] / 0.265, HR[1] / 0.265, HR[2] / 0.265]))
  // the white stripe: arching over both eyes and down the cheeks, open at the chin; a circle
  // of latitude round the face, so it hugs the head
  const sz = 0.165
  const sk = Math.sqrt(1 - (sz / HR[2]) ** 2)
  head.add(
    mesh(torus(HR[0] * sk, 0.026, q, Math.PI * 1.36), m.belly, [0, HC[1], HC[2] + sz], [0, 0, -Math.PI * 0.18], [1, (HR[1] / HR[0]) * 0.97, 1]),
  )
  const eyeX = 0.1
  const eyeY = 0.155
  // a pink patch above each eye
  for (const s of [-1, 1]) {
    const x = s * 0.11
    const y = 0.225
    head.add(mesh(sphere(0.034, 'XS', q), m.accent2, [x, y, front(HC, HR, x, y) - 0.003], [-0.35, s * 0.35, s * 0.2], [1.35, 0.7, 0.35]))
  }
  // the short black beak with a pale band near its tip
  const beak = group('beak', [0, 0.075, front(HC, HR, 0, 0.075) + 0.045], [0.14, 0, 0])
  beak.add(mesh(sphere(0.038, 'S', q), m.nose, [0, 0, 0], [0, 0, 0], [1.05, 0.85, 1.9]))
  const bz = 0.032
  const bk = Math.sqrt(1 - (bz / (0.038 * 1.9)) ** 2)
  beak.add(mesh(torus(0.038 * 1.05 * bk, 0.005, q, Math.PI), m.belly, [0, 0, bz], [0, 0, 0], [1, 0.81, 1]))
  head.add(beak)
  // eyes: big glossy beads with a white highlight
  const eyes = feltEyes(group('part:eyes', [0, eyeY, 0]), m, q, { x: eyeX, z: front(HC, HR, eyeX, eyeY) - 0.01, r: 0.047 })
  head.add(eyes)
  const headAnchor = anchor('head', 0.265)
  headAnchor.position.set(...HC)
  const hat = anchor('hat', 0.28)
  hat.position.set(0, HC[1] + HR[1], 0)
  const face = anchor('face', 0.29)
  face.position.set(0, eyeY, front(HC, HR, 0, eyeY))
  head.add(headAnchor, hat, face)
  root.add(head)

  // ---- flippers: soft rounded paddles down the sides, a little out -------------------------
  for (const s of [-1, 1]) {
    const arm = group(s > 0 ? 'part:armL' : 'part:armR', [s * 0.27, 0.49, 0])
    const limb = group('limb', [0, 0, 0], [0, 0, s * 0.28])
    limb.add(mesh(sphere(0.1, 'M', q), m.body, [0, -0.125, 0], [0, 0, 0], [0.4, 1.5, 0.82]))
    if (s < 0) {
      const paw = anchor('paw', 0.055)
      paw.position.set(0, -0.26, 0)
      limb.add(paw)
    }
    arm.add(limb)
    root.add(arm)
  }

  // ---- tail: a short soft stub on the floor behind ---------------------------------------
  const tail = group('part:tail', [0, 0.07, -0.23])
  tail.add(mesh(sphere(0.065, 'S', q), m.body, [0, -0.02, -0.035], [0.3, 0, 0], [0.9, 0.5, 1.35]))
  root.add(tail)

  // ---- seat ---------------------------------------------------------------------------
  root.add(anchor('seat', 0.56))
  return root
}

export const africanPenguin: CreatureModel = { id: 'african-penguin', build: buildAfricanPenguin }
