/**
 * The felt-toy style (Hanna, 4 December 2026, from her chibi plush fox): a big round head
 * about as big as the body, big glossy black eyes with a white highlight, a small rounded
 * nose with a tiny smile under it, soft matte felt colours with a pale sheen, short stubby
 * legs ending in rounded paws (a darker "sock" where the animal has one). Smooth rounded
 * shapes only, no hard edges.
 *
 * Restyled so far: the red fox and the capybara (`models/red-fox.ts`, `models/capybara.ts`).
 * The room's dog follows the same recipe in her own skinned model (`../dog/dogModel.ts`, 5 December 2026).
 *
 * HOW TO RESTYLE ANOTHER SPECIES (keep its parts, pivots and anchors; only the shapes change):
 * 1. `const root = feltCreature(new THREE.Group())`: its matte parts then wear the shared
 *    `felt` material (`finishCreature`); gloss, satin and blush stay as they are.
 * 2. Head: grow the head sphere to about the body's size (radius ~0.25), keep the
 *    `part:head` pivot, and move the `head`, `hat` and `face` anchors with it (outfits sit
 *    on them). Drop the blush; a lighter muzzle or lower face (`m.belly`) reads better.
 * 3. Eyes: `feltEyes(group('part:eyes', [0, y, 0]), m, q, { x, z, r })`, r about a fifth of
 *    the head's width, z just inside the head's surface at that height.
 * 4. Nose and mouth: `feltNose(...)` (or two small nostrils) and `feltSmile(...)` on the
 *    muzzle's front, inside the stage-scaled snout/muzzle group if the species has one.
 * 5. Legs: `feltLeg(leg, m, q, { r, length, sock?, paw?, flat })`, `flat: 'z'` for hind legs
 *    folded forward; put the `paw` anchor at the point it returns.
 * 6. Palette (`src/lib/creatures/species.ts`): softer, slightly muted felt colours, a cream
 *    `belly`, a darker `accent` for socks and tips.
 * 7. Check: the creature tests (`models.test.ts`, `denBudget.test.ts`,
 *    `creatures.stress.test.ts`, `WalkingPets.size.test.ts`), a pose sheet
 *    (`pnpm run render:creatures -- --pose-sheet out.png --species <id> --tile 300`), and
 *    then the stills (`pnpm run render:creatures`, committing only that species' pictures).
 *    Avoid two light/dark spheres meeting at a shallow angle: the edge frays (the capybara's
 *    tummy did, so it was dropped).
 */
import * as THREE from 'three'
import { mesh, sphere } from './model'
import type { CreatureQuality, Slot } from './model'

type Vec3 = [number, number, number]
type Materials = Record<Slot, THREE.MeshStandardMaterial>

/** Marks a model as felt-style: `finishCreature` gives its matte parts the felt material. */
export function feltCreature(root: THREE.Group): THREE.Group {
  root.userData.felt = true
  return root
}

/** An open tube along y (no end caps): a leg's felt, its ends hidden in the body and the paw. */
export function tube(rTop: number, rBottom: number, h: number, q: CreatureQuality): THREE.CylinderGeometry {
  return new THREE.CylinderGeometry(rTop, rBottom, h, q === 'high' ? 12 : 8, 1, true)
}

/**
 * The big glossy felt-toy eyes, into the `part:eyes` group: a black bead on each side at
 * (±x, 0, z) of the group, a little flattened against the face, with a white highlight up and
 * toward the middle. `r` is the bead's radius (about a fifth of the head's width).
 */
export function feltEyes(eyes: THREE.Group, m: Materials, q: CreatureQuality, at: { x: number; z: number; r: number }): THREE.Group {
  const bead = q === 'high' ? 'M' : 'S'
  for (const s of [-1, 1]) {
    eyes.add(mesh(sphere(at.r, bead, q), m.eye, [s * at.x, 0, at.z], [0, s * 0.35, 0], [1, 1.05, 0.72]))
    // the highlight: up and toward the nose, standing just proud of the bead
    eyes.add(mesh(sphere(at.r * 0.3, 'XS', q), m.glint, [s * (at.x - at.r * 0.28), at.r * 0.38, at.z + at.r * 0.6]))
  }
  return eyes
}

/** A small rounded nose button (nose colour, a soft shine): wider than tall, a little flat. */
export function feltNose(m: Materials, q: CreatureQuality, at: Vec3, r: number): THREE.Mesh {
  return mesh(sphere(r, 'S', q), m.nose, at, [0.2, 0, 0], [1.3, 0.95, 0.85])
}

/**
 * The tiny felt-toy smile: a thin stitched arc, the lower half of a ring, facing forward
 * (+z) at `at`, `w` wide. Few segments: at the size it is drawn, more would not show.
 */
export function feltSmile(m: Materials, q: CreatureQuality, at: Vec3, w: number, tilt = 0): THREE.Mesh {
  const ring = new THREE.TorusGeometry(w / 2, w * 0.11, 3, q === 'high' ? 8 : 6, Math.PI * 0.8)
  // the arc starts at +x and runs 0.8 of a half turn; turn it so it hangs down, centred
  return mesh(ring, m.accent, at, [tilt, 0, Math.PI + Math.PI * 0.1], [1, 0.8, 1])
}

/**
 * A short stubby felt leg along -y from its group's pivot: a body-colour tube, a `sock`
 * (`sock` slot colour, e.g. the fox's dark stockings; leave it out for none) and a rounded
 * paw that is the leg's foot, flattened on the floor (`flat` = which local axis points down
 * to the floor: 'y' for a straight leg, 'z' for a hind leg folded forward under the haunch).
 * Returns the paw's centre (for the `paw` anchor).
 */
export function feltLeg(
  leg: THREE.Group,
  m: Materials,
  q: CreatureQuality,
  o: { r: number; length: number; sock?: { slot: Slot; share: number }; paw?: Slot; flat?: 'y' | 'z'; forward?: number },
): Vec3 {
  const { r, length } = o
  const sock = o.sock ? length * o.sock.share : 0
  const upper = length - sock
  leg.add(mesh(tube(r, r * 0.95, upper + r * 0.3, q), m.body, [0, -(upper - r * 0.3) / 2, 0]))
  if (o.sock) leg.add(mesh(tube(r * 1.04, r * 1.06, sock + r * 0.2, q), m[o.sock.slot], [0, -upper - sock / 2 + r * 0.1, 0]))
  const paw = o.paw ?? o.sock?.slot ?? 'body'
  const fwd = o.forward ?? r * 0.25
  const at: Vec3 = o.flat === 'z' ? [0, -length, 0] : [0, -length, fwd]
  const scale: Vec3 = o.flat === 'z' ? [1.08, 1.25, 0.68] : [1.08, 0.68, 1.25]
  leg.add(mesh(sphere(r * 1.12, 'S', q), m[paw], at, [0, 0, 0], scale))
  return at
}
