/**
 * The felt-toy style (Hanna, 4 December 2026, from her chibi plush fox): a big round head
 * about as big as the body, big glossy black eyes with a white highlight, a small rounded
 * nose with a tiny smile under it, soft matte felt colours with a pale sheen, short stubby
 * legs ending in rounded paws (a darker "sock" where the animal has one). Smooth rounded
 * shapes only, no hard edges.
 *
 * All 20 creatures are felt now: the red fox, the capybara, the cat, the red squirrel, the
 * otter, the koala, the red panda, the hedgehog (its spines are fat 6-sided felt cone tufts, swept back), the
 * giant panda, the polar bear, the platypus, the three penguins (the Adélie's white eye
 * rings, the emperor's ear patches and the African's chest band tell them apart), the
 * ring-tailed lemur (its ringed tail is felt tube bands along one curve, so the rings meet
 * without a seam), the axolotl (feathery gill fronds with a stitched vein) and the book dragon
 * (little felt wings, scale rows stitched on its belly, a tiny book between its feet), the
 * library owl (a cream heart-shaped facial disc laid flat with `feltPatch`, little gold
 * spectacles, stitched V marks on its cream chest), the bookmark fox (the red fox's head in
 * lilac, a long satin ribbon tail with a tiny book charm and a felt tassel) and the starlight
 * unicorn (a pastel rainbow mane of felt puffs; flank stars and the horn's spiral stitched with
 * `feltThread`, one mesh per thread). The shelf's felt treasures wear the same felt
 * (`feltMaterial`, `squareSphere`; `../treasureModels.ts`).
 * The sitting-up plush species (cat, squirrel, otter, panda, polar bear, platypus) keep their
 * arms and feet; whiskers and toes are `feltStitch` lines, and the capybara's long boxy head
 * and the platypus's flat bill are `feltBlock`s. Dark markings on white felt (the panda's eye patches, its shoulder band) fray
 * badly at a shallow meeting: sit them close to the surface, flattened, and stand them proud.
 * A light front on a dark body (the penguins) frays the same way: make it narrow, flat and
 * well forward. `feltPatch` lays a marking flat on a curved surface. Dark felt stays near-black:
 * the felt material fades its pale warm sheen out on very dark colours (`FELT_DARK` in
 * `./model.ts`, Hanna 5 December 2026), so a black can be a real black (`#1f2331` or so).
 * The room's dog follows the same recipe in her own skinned model (`../dog/dogModel.ts`, 5 December 2026).
 *
 * HOW TO MAKE A SPECIES IN FELT (a new one, or reworking one; keep its parts, pivots and
 * anchors, only the shapes change):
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
import { mesh, orientBetween, sharedCreatureMaterials, sphere } from './model'
import type { CreatureQuality, SegSize, Slot } from './model'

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
 * A soft rounded block (a superellipsoid): a sphere's vertices pushed out toward a box, so it
 * keeps rounded edges and corners but has flat-ish sides, like a stuffed felt block (the
 * capybara's long boxy head). `square` from 1 (a plain sphere) down to about 0.5 (very boxy).
 * Its normals are the block's own, so it shades smoothly with no seam. Scale it with the mesh.
 */
export function feltBlock(r: number, size: SegSize, q: CreatureQuality, square = 0.6): THREE.SphereGeometry {
  return squareSphere(sphere(1, size, q), square, r)
}

/**
 * The felt itself: fully rough, with a soft pale sheen at the edges like brushed felt, its
 * colours in the vertices. The one shared material the felt creatures wear (`finishCreature`)
 * and the shelf's felt treasures too (`treasureModels.ts`). Shared: never dispose it.
 */
export const feltMaterial = (): THREE.MeshPhysicalMaterial => sharedCreatureMaterials().felt as THREE.MeshPhysicalMaterial

/**
 * `feltBlock`'s shape on any unit sphere, in place: each coordinate raised to `square`, the
 * normals to 2 - `square`, times `r`. Scale it afterwards for a block that isn't round (the
 * normals follow a non-uniform scale through the normal matrix).
 */
export function squareSphere<G extends THREE.BufferGeometry>(g: G, square = 0.6, r = 1): G {
  const pos = g.attributes.position
  const nor = g.attributes.normal
  const v = new THREE.Vector3()
  const n = new THREE.Vector3()
  const push = (c: number, e: number) => Math.sign(c) * Math.abs(c) ** e
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    // the point: each coordinate of the unit sphere raised to `square`; the normal: to 2 - `square`
    n.set(push(v.x, 2 - square), push(v.y, 2 - square), push(v.z, 2 - square)).normalize()
    pos.setXYZ(i, push(v.x, square) * r, push(v.y, square) * r, push(v.z, square) * r)
    nor.setXYZ(i, n.x, n.y, n.z)
  }
  return g
}

/**
 * Stitched lines (whiskers, toes): a very thin thread through `points`, one 3-sided open tube
 * per stretch (6 triangles each), in the `slot` colour. Keep the points just proud of the felt.
 */
export function feltStitch(m: Materials, slot: Slot, points: Vec3[], r = 0.0045): THREE.Group {
  const thread = new THREE.Group()
  for (let i = 0; i + 1 < points.length; i++) {
    const seg = new THREE.Group()
    const length = orientBetween(seg, points[i], points[i + 1])
    seg.add(mesh(new THREE.CylinderGeometry(r, r, length + r, 3, 1, true), m[slot]))
    thread.add(seg)
  }
  return thread
}

/**
 * One stitched thread along a curve, as a single mesh (where `feltStitch` makes a mesh per
 * stretch): a thin 3-sided open tube with `segments` stretches. For a closed star outline pass
 * a `CurvePath` of equal straight lines and one stretch per line, so the corners stay sharp;
 * for a smooth line (the unicorn's horn spiral) a `CatmullRomCurve3`.
 */
export function feltThread(m: Materials, slot: Slot, curve: THREE.Curve<THREE.Vector3>, segments: number, r = 0.0045): THREE.Mesh {
  return mesh(new THREE.TubeGeometry(curve, segments, r, 3, false), m[slot])
}

/** A closed outline through `points` as straight lines (for `feltThread`). */
export function outline(points: Vec3[]): THREE.CurvePath<THREE.Vector3> {
  const path = new THREE.CurvePath<THREE.Vector3>()
  for (let i = 0; i < points.length; i++) {
    path.add(new THREE.LineCurve3(new THREE.Vector3(...points[i]), new THREE.Vector3(...points[(i + 1) % points.length])))
  }
  return path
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

/**
 * A felt marking lying flat on an ellipsoid (centre `c`, radii `r`): a flattened sphere of
 * radius `size` in the `slot` colour, at the surface point in front of (x, y), turned to
 * face along the surface there and sunk `sink` into it, so it stands just proud all round
 * (the emperor penguin's ear patches). `stretch` is its [width, height] on the surface.
 */
export function feltPatch(
  m: Materials,
  slot: Slot,
  q: CreatureQuality,
  on: { c: Vec3; r: Vec3; x: number; y: number },
  o: { size: number; stretch?: [number, number]; flat?: number; sink?: number; seg?: SegSize; turn?: number },
): THREE.Mesh {
  const { c, r, x, y } = on
  const dx = x - c[0]
  const dy = y - c[1]
  const dz = r[2] * Math.sqrt(Math.max(0, 1 - (dx / r[0]) ** 2 - (dy / r[1]) ** 2))
  const n = new THREE.Vector3(dx / r[0] ** 2, dy / r[1] ** 2, dz / r[2] ** 2).normalize()
  const flat = o.flat ?? 0.35
  const sink = o.sink ?? o.size * flat * 0.45
  const at: Vec3 = [x - n.x * sink, y - n.y * sink, c[2] + dz - n.z * sink]
  const [w, h] = o.stretch ?? [1, 1]
  // local +z along the normal: turn about y by asin(nx), then about x by atan2(-ny, nz)
  return mesh(sphere(o.size, o.seg ?? 'S', q), m[slot], at, [Math.atan2(-n.y, n.z), Math.asin(n.x), o.turn ?? 0], [w, h, flat])
}
