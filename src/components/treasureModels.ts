import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { TreasureKind } from '#/lib/shelfTreasures'
import { feltMaterial, squareSphere } from './creatures/felt'

/**
 * The shelf treasures and holiday keepsakes as little FELT TOYS on a small wooden plinth (Hanna,
 * 5 December 2026), in the style of her felt creatures: soft rounded shapes, muted felt colours,
 * a pale sheen, and big dark bead eyes on the ones that have a face (the ghost, the pumpkin, the
 * marzipan pig, the snowman, the oliebol).
 *
 * Each treasure is ONE merged geometry with its colours in the vertices, the plinth included, and
 * every treasure wears the same felt material: one draw call per treasure, at most 12 on the shelf
 * (the old look was two per treasure). Every model fits the treasure's footprint (TREASURE in
 * shelfLayout: 5 cm wide and deep, at most 10 cm tall), its bottom-centre at the origin and her
 * side towards +z, and stays under `MAX_TREASURE_TRIANGLES` (treasureModels.test.ts).
 */

export const MAX_TREASURE_TRIANGLES = 900

type V3 = [number, number, number]
const NO: V3 = [0, 0, 0]
const ONE: V3 = [1, 1, 1]
const colour = new THREE.Color()

/** a part: scaled, turned and moved into place, painted one felt colour */
function part(g: THREE.BufferGeometry, hex: string, at: V3, rot: V3 = NO, scale: V3 = ONE): THREE.BufferGeometry {
  let n = g.index ? g.toNonIndexed() : g
  if (n !== g) g.dispose()
  for (const name of Object.keys(n.attributes)) if (name !== 'position' && name !== 'normal') n.deleteAttribute(name)
  n.scale(...scale)
  n.rotateX(rot[0])
  n.rotateY(rot[1])
  n.rotateZ(rot[2])
  n.translate(...at)
  colour.set(hex)
  const count = n.attributes.position.count
  const c = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) c.set([colour.r, colour.g, colour.b], i * 3)
  n.setAttribute('color', new THREE.BufferAttribute(c, 3))
  n = n.attributes.normal ? n : (n.computeVertexNormals(), n)
  return n
}

const sph = (r: number, hex: string, at: V3, scale: V3 = ONE, rot: V3 = NO, seg = 10) => part(new THREE.SphereGeometry(r, seg, Math.max(5, Math.round(seg * 0.7))), hex, at, rot, scale)
const cyl = (rt: number, rb: number, h: number, hex: string, at: V3, rot: V3 = NO, scale: V3 = ONE, seg = 10) => part(new THREE.CylinderGeometry(rt, rb, h, seg), hex, at, rot, scale)
const cone = (r: number, h: number, hex: string, at: V3, rot: V3 = NO, scale: V3 = ONE, seg = 8) => part(new THREE.ConeGeometry(r, h, seg), hex, at, rot, scale)
const tor = (r: number, tube: number, hex: string, at: V3, rot: V3 = NO, arc = Math.PI * 2, scale: V3 = ONE) => part(new THREE.TorusGeometry(r, tube, 5, arc < 6 ? 8 : 12, arc), hex, at, rot, scale)

/**
 * A soft rounded block (a superellipsoid, like the felt creatures' `feltBlock`): flat-ish sides,
 * rounded edges and corners, like a stuffed felt block. `w`, `h`, `d` its full size.
 */
function blk(w: number, h: number, d: number, hex: string, at: V3, rot: V3 = NO, square = 0.55): THREE.BufferGeometry {
  // the scale's normal matrix keeps the block's own normals right on a non-uniform block
  return part(squareSphere(new THREE.SphereGeometry(1, 10, 7), square), hex, at, rot, [w / 2, h / 2, d / 2])
}

/** two big glossy-dark bead eyes at (±x, y, z), facing her */
const eyes = (x: number, y: number, z: number, r = 0.0022): THREE.BufferGeometry[] => [-1, 1].map((s) => sph(r, INK, [s * x, y, z], [1, 1.1, 0.6], [0, s * 0.3, 0], 6))

// the felt palette: soft and a little muted, as on her creatures
const INK = '#2b2230'
const CREAM = '#fbf3df'
const WHITE = '#f8f4ec'
const GOLD = '#dcb256'
const WOOD = '#9a6a44'
const PINK = '#f0a8bb'
const RED = '#c95a60'
const ORANGE = '#e8913f'
const GREEN = '#78a865'
const BLUE = '#86b4d6'

/** the small wooden plinth every treasure stands on; its top is at `P` */
const P = 0.006
const plinth = (): THREE.BufferGeometry[] => [cyl(0.0205, 0.0215, P - 0.0012, '#a7754c', [0, (P - 0.0012) / 2 + 0.0012, 0], NO, ONE, 12), cyl(0.0222, 0.0222, 0.0014, '#7a5235', [0, 0.0007, 0], NO, ONE, 12)]

/** dots on an egg of radius `r` (taller by `tall`) centred at height `y`: [around, up] in radians */
const onEgg = (r: number, tall: number, y: number, a: number, up: number): V3 => [r * Math.cos(up) * Math.sin(a), y + r * tall * Math.sin(up), r * Math.cos(up) * Math.cos(a)]

function modelOf(kind: TreasureKind): THREE.BufferGeometry[] {
  switch (kind) {
    // ---- from her books ----
    case 'sword':
      // a felt sword in a stone
      return [
        blk(0.034, 0.018, 0.026, '#a4a8ad', [0, P + 0.009, 0]),
        blk(0.009, 0.05, 0.0045, '#d6dce3', [0, P + 0.04, 0], NO, 0.6),
        blk(0.03, 0.006, 0.008, '#8a5a3c', [0, P + 0.066, 0]),
        cyl(0.0032, 0.0032, 0.014, '#7a5aa0', [0, P + 0.076, 0], NO, ONE, 8),
        sph(0.0048, GOLD, [0, P + 0.086, 0], ONE, NO, 8),
      ]
    case 'teacup':
      return [
        sph(0.021, CREAM, [0, P + 0.003, 0], [1, 0.18, 1]),
        cyl(0.015, 0.011, 0.02, PINK, [0, P + 0.015, 0]),
        tor(0.015, 0.0018, '#f6cbd6', [0, P + 0.025, 0], [Math.PI / 2, 0, 0]),
        cyl(0.0138, 0.0138, 0.001, '#9a6a3c', [0, P + 0.0245, 0]),
        tor(0.0055, 0.0022, PINK, [0.0165, P + 0.016, 0]),
        sph(0.0028, RED, [0, P + 0.016, 0.0135], [1, 1, 0.4], NO, 6),
      ]
    case 'magnifier':
      return [
        blk(0.026, 0.006, 0.018, WOOD, [0, P + 0.003, 0]),
        cyl(0.0035, 0.0035, 0.03, WOOD, [0, P + 0.02, 0], NO, ONE, 8),
        tor(0.016, 0.0034, GOLD, [0, P + 0.052, 0]),
        sph(0.0145, '#c4e4f2', [0, P + 0.052, 0], [1, 1, 0.25]),
      ]
    case 'rocket':
      return [
        sph(0.011, WHITE, [0, P + 0.032, 0], [1, 2.3, 1]),
        sph(0.0078, RED, [0, P + 0.054, 0], [1, 1.5, 1], NO, 8),
        blk(0.006, 0.018, 0.012, RED, [0.0115, P + 0.014, 0]),
        blk(0.006, 0.018, 0.012, RED, [-0.0115, P + 0.014, 0]),
        sph(0.0048, BLUE, [0, P + 0.036, 0.0098], [1, 1, 0.4], NO, 8),
        tor(0.0049, 0.0012, GOLD, [0, P + 0.036, 0.0102]),
      ]
    case 'ghost':
      return [
        sph(0.017, WHITE, [0, P + 0.034, 0], [1, 1.2, 0.9]),
        cyl(0.017, 0.0185, 0.018, WHITE, [0, P + 0.013, 0], NO, [1, 1, 0.9]),
        ...[-0.011, 0, 0.011].map((x) => sph(0.0062, WHITE, [x, P + 0.004, 0.01], ONE, NO, 8)),
        ...[-1, 1].map((s) => sph(0.0052, WHITE, [s * 0.018, P + 0.03, 0], [1, 0.7, 0.7], NO, 8)),
        ...eyes(0.0062, P + 0.039, 0.0142, 0.0032),
        sph(0.0026, INK, [0, P + 0.03, 0.015], [1.3, 1, 0.5], NO, 6),
      ]
    case 'heart':
      return [
        sph(0.0115, PINK, [-0.0078, P + 0.05, 0], [1, 1, 0.65]),
        sph(0.0115, PINK, [0.0078, P + 0.05, 0], [1, 1, 0.65]),
        cone(0.0186, 0.026, PINK, [0, P + 0.035, 0], [Math.PI, 0, 0], [1, 1, 0.65], 10),
        cyl(0.0028, 0.0028, 0.016, GOLD, [0, P + 0.01, 0], NO, ONE, 8),
      ]
    case 'compass':
      return [
        blk(0.03, 0.006, 0.016, WOOD, [0, P + 0.003, 0]),
        cyl(0.019, 0.019, 0.008, GOLD, [0, P + 0.026, 0], [Math.PI / 2, 0, 0], ONE, 12),
        cyl(0.016, 0.016, 0.001, CREAM, [0, P + 0.026, 0.0042], [Math.PI / 2, 0, 0], ONE, 12),
        cone(0.0026, 0.012, RED, [0, P + 0.032, 0.0049], NO, [1, 1, 0.4], 4),
        cone(0.0026, 0.012, '#5a7fa8', [0, P + 0.02, 0.0049], [0, 0, Math.PI], [1, 1, 0.4], 4),
        tor(0.0042, 0.0015, GOLD, [0, P + 0.048, 0]),
      ]
    case 'quill':
      return [
        sph(0.013, '#3a4566', [0, P + 0.011, 0], [1, 0.85, 1]),
        cyl(0.006, 0.006, 0.006, '#3a4566', [0, P + 0.022, 0], NO, ONE, 8),
        sph(0.0068, CREAM, [0.008, P + 0.05, 0], [1, 4.4, 0.35], [0, 0, -0.3]),
        sph(0.0045, '#c8b8e4', [0.0135, P + 0.068, 0.0008], [1, 2.4, 0.35], [0, 0, -0.3], 8),
      ]
    case 'trophy':
      return [
        blk(0.03, 0.012, 0.022, '#5a3d2b', [0, P + 0.006, 0]),
        blk(0.016, 0.005, 0.0015, GOLD, [0, P + 0.006, 0.011]),
        cyl(0.0035, 0.006, 0.016, GOLD, [0, P + 0.02, 0], NO, ONE, 8),
        cyl(0.017, 0.009, 0.026, GOLD, [0, P + 0.041, 0], NO, ONE, 12),
        tor(0.017, 0.002, '#e8c871', [0, P + 0.054, 0], [Math.PI / 2, 0, 0]),
        tor(0.005, 0.0022, GOLD, [-0.0175, P + 0.044, 0]),
        tor(0.005, 0.0022, GOLD, [0.0175, P + 0.044, 0]),
      ]
    case 'lamp':
      return [
        sph(0.014, WOOD, [0, P + 0.003, 0], [1, 0.3, 1]),
        cyl(0.0022, 0.0022, 0.05, '#b08a4a', [0, P + 0.028, 0], NO, ONE, 6),
        cyl(0.011, 0.02, 0.022, '#ffd98a', [0, P + 0.062, 0], NO, ONE, 12),
        tor(0.02, 0.0016, ORANGE, [0, P + 0.051, 0], [Math.PI / 2, 0, 0]),
        sph(0.0055, '#fff4c8', [0, P + 0.05, 0], ONE, NO, 8),
      ]
    case 'globe':
      return [
        sph(0.012, WOOD, [0, P + 0.003, 0], [1, 0.35, 1]),
        cyl(0.0025, 0.0025, 0.016, GOLD, [0, P + 0.012, 0], NO, ONE, 6),
        sph(0.017, BLUE, [0, P + 0.038, 0], ONE, NO, 12),
        sph(0.008, GREEN, [0.007, P + 0.044, 0.0125], [1, 0.8, 0.45]),
        sph(0.006, GREEN, [-0.009, P + 0.032, 0.0125], [1, 1, 0.45]),
        sph(0.007, GREEN, [0.004, P + 0.03, -0.0135], [1, 1, 0.45]),
        tor(0.0195, 0.0016, GOLD, [0, P + 0.038, 0], [0, 1.2, 0]),
      ]
    case 'gold-books':
      return [
        blk(0.042, 0.01, 0.03, GOLD, [0, P + 0.005, 0]),
        blk(0.038, 0.009, 0.028, RED, [0.002, P + 0.0145, 0], [0, 0.12, 0]),
        blk(0.034, 0.009, 0.026, '#6aa5a0', [-0.001, P + 0.0235, 0], [0, -0.1, 0]),
        blk(0.036, 0.0055, 0.0016, CREAM, [0, P + 0.005, 0.015]),
        sph(0.0042, GOLD, [0, P + 0.031, 0], ONE, NO, 8),
      ]

    // ---- holiday keepsakes ----
    case 'birthday-egg':
      return [
        tor(0.012, 0.0042, '#c49a6c', [0, P + 0.005, 0], [Math.PI / 2, 0, 0]),
        sph(0.016, '#c9b6e4', [0, P + 0.024, 0], [1, 1.3, 1]),
        ...[
          [0.3, 0.4],
          [-0.5, 0.1],
          [0.9, -0.2],
          [-0.1, -0.4],
          [0.5, 0.75],
          [-0.9, 0.5],
        ].map(([a, up], i) => sph(0.0024, i % 2 ? GOLD : PINK, onEgg(0.0158, 1.3, P + 0.024, a, up), ONE, NO, 6)),
      ]
    case 'dart':
      return [
        cyl(0.016, 0.017, 0.008, '#c49a6c', [0, P + 0.004, 0], NO, ONE, 12),
        cone(0.0018, 0.01, '#cfd6de', [0, P + 0.012, 0], [Math.PI, 0, 0], ONE, 6),
        cyl(0.0034, 0.0034, 0.022, '#9aa0a6', [0, P + 0.028, 0], NO, ONE, 8),
        cyl(0.0018, 0.0018, 0.016, '#3a3a48', [0, P + 0.047, 0], NO, ONE, 6),
        sph(0.011, GOLD, [0, P + 0.064, 0], [1, 1.25, 0.14]),
        sph(0.011, GOLD, [0, P + 0.064, 0], [0.14, 1.25, 1]),
      ]
    case 'bone':
      return [
        cyl(0.0045, 0.0045, 0.03, '#f3e7cf', [0, P + 0.007, 0], [0, 0, Math.PI / 2], ONE, 8),
        ...[-1, 1].flatMap((s) => [-1, 1].map((t) => sph(0.0055, '#f3e7cf', [s * 0.016, P + 0.007, t * 0.004], ONE, NO, 8))),
        sph(0.004, RED, [-0.004, P + 0.0135, 0], [1, 0.7, 0.6], NO, 6),
        sph(0.004, RED, [0.004, P + 0.0135, 0], [1, 0.7, 0.6], NO, 6),
        sph(0.0022, RED, [0, P + 0.0135, 0], ONE, NO, 6),
      ]
    case 'tennis-ball':
      return [
        sph(0.017, '#d6e35a', [0, P + 0.017, 0], ONE, NO, 12),
        tor(0.0172, 0.0012, WHITE, [0, P + 0.017, 0], [1.0, 0, 0.4]),
        tor(0.0172, 0.0012, WHITE, [0, P + 0.017, 0], [-1.0, 0, 0.4]),
        ...[
          [-0.012, P + 0.036],
          [0.014, P + 0.033],
        ].map(([x, y]) => sph(0.0018, GOLD, [x, y, 0.004], ONE, NO, 6)),
      ]
    case 'love-letter':
      return [
        blk(0.04, 0.028, 0.006, CREAM, [0, P + 0.016, 0], [-0.12, 0, 0], 0.4),
        cone(0.02, 0.013, '#efdcbc', [0, P + 0.022, 0.0035], [Math.PI, Math.PI / 4, 0], [1, 1, 0.12], 4),
        sph(0.0032, RED, [-0.0022, P + 0.017, 0.0055], [1, 1, 0.5], NO, 6),
        sph(0.0032, RED, [0.0022, P + 0.017, 0.0055], [1, 1, 0.5], NO, 6),
        cone(0.0052, 0.006, RED, [0, P + 0.0135, 0.0055], [Math.PI, 0, 0], [1, 1, 0.5], 6),
      ]
    case 'bookmark':
      return [
        blk(0.03, 0.006, 0.016, WOOD, [0, P + 0.003, 0]),
        blk(0.018, 0.07, 0.003, '#8e6bbf', [0, P + 0.039, 0], NO, 0.4),
        blk(0.01, 0.008, 0.0015, CREAM, [0, P + 0.05, 0.0018], NO, 0.4),
        sph(0.0028, PINK, [0, P + 0.035, 0.0018], [1, 1, 0.4], NO, 6),
        cyl(0.001, 0.001, 0.014, GOLD, [0.004, P + 0.08, 0], [0, 0, -0.5], ONE, 4),
        sph(0.0034, GOLD, [0.008, P + 0.087, 0], [1, 1.5, 1], NO, 6),
      ]
    case 'easter-egg': {
      const ring = (dy: number, hex: string) => tor(0.016 * Math.sqrt(1 - (dy / 0.0208) ** 2), 0.0017, hex, [0, P + 0.026 + dy, 0], [Math.PI / 2, 0, 0])
      return [cyl(0.011, 0.008, 0.01, RED, [0, P + 0.005, 0]), sph(0.016, '#9fd3c7', [0, P + 0.026, 0], [1, 1.3, 1]), ring(-0.006, PINK), ring(0.002, '#f6d26b'), ring(0.0095, PINK)]
    }
    case 'garland': {
      const flags = [-0.0135, -0.0045, 0.0045, 0.0135]
      const colours = [RED, '#f6d26b', BLUE, GREEN]
      return [
        cyl(0.0022, 0.0022, 0.06, WOOD, [-0.021, P + 0.03, 0], NO, ONE, 6),
        cyl(0.0022, 0.0022, 0.06, WOOD, [0.021, P + 0.03, 0], NO, ONE, 6),
        cyl(0.0008, 0.0008, 0.042, '#6b4a3a', [0, P + 0.057, 0], [0, 0, Math.PI / 2], ONE, 4),
        ...flags.map((x, i) => blk(0.0075, 0.01, 0.0025, colours[i], [x, P + 0.05 - (Math.abs(x) < 0.01 ? 0.001 : 0), 0], [0, 0, x * 6], 0.45)),
        ...flags.map((x) => sph(0.0018, CREAM, [x, P + 0.05 - (Math.abs(x) < 0.01 ? 0.001 : 0), 0.0014], [1, 1.3, 0.4], NO, 4)),
      ]
    }
    case 'ribbon':
      return [
        tor(0.008, 0.003, ORANGE, [-0.009, P + 0.04, 0], NO, Math.PI * 2, [1, 0.7, 1]),
        tor(0.008, 0.003, ORANGE, [0.009, P + 0.04, 0], NO, Math.PI * 2, [1, 0.7, 1]),
        sph(0.0048, '#d97a2a', [0, P + 0.04, 0.001], ONE, NO, 8),
        blk(0.0065, 0.03, 0.003, ORANGE, [-0.0065, P + 0.022, 0], [0, 0, -0.35]),
        blk(0.0065, 0.03, 0.003, ORANGE, [0.0065, P + 0.022, 0], [0, 0, 0.35]),
      ]
    case 'tulip':
      return [
        cyl(0.011, 0.008, 0.012, '#c9774a', [0, P + 0.006, 0]),
        cyl(0.0018, 0.0018, 0.045, GREEN, [0, P + 0.033, 0], NO, ONE, 6),
        sph(0.004, GREEN, [-0.006, P + 0.026, 0], [1, 3.2, 0.4], [0, 0, 0.35], 8),
        sph(0.004, GREEN, [0.006, P + 0.024, 0], [1, 3.2, 0.4], [0, 0, -0.35], 8),
        sph(0.0078, '#e8546a', [-0.0042, P + 0.062, 0.002], [1, 1.6, 1], [0, 0, 0.12], 8),
        sph(0.0078, '#e8546a', [0.0042, P + 0.062, 0.002], [1, 1.6, 1], [0, 0, -0.12], 8),
        sph(0.0078, '#d94a60', [0, P + 0.063, -0.003], [1, 1.6, 1], NO, 8),
      ]
    case 'top-hat':
      return [
        cyl(0.021, 0.021, 0.003, '#2f2a35', [0, P + 0.0015, 0], NO, ONE, 12),
        cyl(0.013, 0.0135, 0.032, '#2f2a35', [0, P + 0.019, 0], NO, ONE, 12),
        cyl(0.0138, 0.0138, 0.006, RED, [0, P + 0.0066, 0], NO, ONE, 12),
        sph(0.0032, CREAM, [0.0105, P + 0.0075, 0.008], ONE, NO, 6),
      ]
    case 'rainbow-pin': {
      const bands = [RED, ORANGE, '#f2d25e', GREEN, BLUE]
      return [
        ...bands.map((hex, i) => tor(0.019 - i * 0.0036, 0.0019, hex, [0, P + 0.012, 0], NO, Math.PI)),
        ...[-1, 1].flatMap((s) => [sph(0.006, WHITE, [s * 0.016, P + 0.011, 0.003], ONE, NO, 8), sph(0.0045, WHITE, [s * 0.0095, P + 0.009, 0.004], ONE, NO, 8)]),
      ]
    }
    case 'sun-hat':
      return [
        sph(0.024, '#e8cf86', [0, P + 0.006, 0], [1, 0.1, 1], NO, 12),
        sph(0.013, '#e8cf86', [0, P + 0.007, 0], [1, 0.95, 1]),
        cyl(0.0131, 0.0131, 0.004, '#e8546a', [0, P + 0.01, 0]),
        sph(0.0032, '#e8546a', [0.009, P + 0.011, 0.0095], [1, 0.8, 0.6], NO, 6),
        sph(0.0032, '#e8546a', [0.0035, P + 0.011, 0.012], [1, 0.8, 0.6], NO, 6),
      ]
    case 'sea-shell': {
      const ribs = [-0.95, -0.63, -0.32, 0, 0.32, 0.63, 0.95]
      return [
        ...ribs.map((a, i) => sph(0.0052, i % 2 ? '#f3b394' : '#f6c7a8', [-Math.sin(a) * 0.014, P + 0.006 + Math.cos(a) * 0.014, 0], [1, 3.1, 0.6], [0, 0, a], 8)),
        sph(0.005, '#e9a98c', [0, P + 0.004, 0.001], [1.5, 0.8, 0.8], NO, 8),
      ]
    }
    case 'kite':
      return [
        cyl(0.0012, 0.0012, 0.042, WOOD, [0, P + 0.021, 0], NO, ONE, 4),
        part(new THREE.OctahedronGeometry(0.016), RED, [0, P + 0.062, 0], NO, [0.85, 1.35, 0.16]),
        part(new THREE.OctahedronGeometry(0.016), '#f2d25e', [0, P + 0.062, 0.0012], NO, [0.42, 0.68, 0.16]),
        cyl(0.0007, 0.0007, 0.024, '#6b4a3a', [0.008, P + 0.03, 0.003], [0, 0, 0.45], ONE, 4),
        ...[0, 1, 2].map((i) => sph(0.0024, i % 2 ? BLUE : '#f2d25e', [0.0045 + i * 0.0045, P + 0.038 - i * 0.008, 0.003], [1.4, 0.7, 0.6], NO, 6)),
      ]
    case 'scarf': {
      // a knitted scarf hung over a little wooden stand: wrapped round its top, both ends down, striped
      const end = (s: number) => [
        blk(0.011, 0.04, 0.005, RED, [s * 0.0095, P + 0.036, 0.004], [0, 0, s * 0.12]),
        blk(0.0115, 0.005, 0.0056, CREAM, [s * 0.008, P + 0.023, 0.004], [0, 0, s * 0.12]),
        ...[-0.003, 0, 0.003].map((x) => cyl(0.0009, 0.0009, 0.006, CREAM, [s * 0.007 + x, P + 0.0125, 0.004], NO, ONE, 4)),
      ]
      return [
        cyl(0.0025, 0.0025, 0.05, WOOD, [0, P + 0.025, -0.004], NO, ONE, 6),
        sph(0.004, WOOD, [0, P + 0.052, -0.004], ONE, NO, 6),
        tor(0.006, 0.0042, RED, [0, P + 0.055, -0.002], [Math.PI / 2, 0, 0]),
        ...end(-1),
        ...end(1),
      ]
    }
    case 'pumpkin':
      return [
        sph(0.012, '#df7d2c', [0, P + 0.016, 0]),
        ...[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2
          return sph(0.0095, ORANGE, [Math.cos(a) * 0.0088, P + 0.016, Math.sin(a) * 0.0088], [1, 1.05, 1], NO, 8)
        }),
        cyl(0.002, 0.0028, 0.008, '#6a8a4a', [0, P + 0.031, 0], [0, 0, 0.2], ONE, 6),
        sph(0.0042, GREEN, [0.005, P + 0.03, 0], [1.6, 0.4, 1], NO, 6),
        ...eyes(0.0052, P + 0.018, 0.0178),
      ]
    case 'choc-letter':
      return [
        blk(0.036, 0.008, 0.0105, RED, [0, P + 0.004, 0]),
        blk(0.01, 0.052, 0.008, '#6b4226', [-0.011, P + 0.03, 0]),
        blk(0.01, 0.052, 0.008, '#6b4226', [0.011, P + 0.03, 0]),
        blk(0.016, 0.009, 0.0075, '#6b4226', [0, P + 0.031, 0]),
        blk(0.03, 0.0025, 0.011, GOLD, [0, P + 0.0085, 0]),
      ]
    case 'marzipan-pig':
      return [
        sph(0.0135, PINK, [0, P + 0.013, -0.002], [1.15, 0.9, 1.05]),
        sph(0.0102, PINK, [0, P + 0.021, 0.0095]),
        cyl(0.0045, 0.0045, 0.004, '#e990a8', [0, P + 0.019, 0.0195], [Math.PI / 2, 0, 0], ONE, 8),
        sph(0.0009, '#8a4a5a', [-0.0016, P + 0.019, 0.0216], ONE, NO, 4),
        sph(0.0009, '#8a4a5a', [0.0016, P + 0.019, 0.0216], ONE, NO, 4),
        cone(0.0035, 0.006, '#e990a8', [-0.0065, P + 0.031, 0.008], [0.3, 0, 0.4], ONE, 6),
        cone(0.0035, 0.006, '#e990a8', [0.0065, P + 0.031, 0.008], [0.3, 0, -0.4], ONE, 6),
        ...eyes(0.0043, P + 0.024, 0.018, 0.0018),
        ...[-1, 1].flatMap((s) => [-1, 1].map((t) => sph(0.0034, PINK, [s * 0.008, P + 0.003, t * 0.007 - 0.001], ONE, NO, 6))),
        tor(0.0025, 0.0009, '#e990a8', [0, P + 0.016, -0.0172]),
      ]
    case 'candle':
      return [
        sph(0.018, '#5f8f5a', [0, P + 0.004, 0], [1, 0.3, 1]),
        sph(0.0028, RED, [-0.012, P + 0.007, 0.009], ONE, NO, 6),
        sph(0.0028, RED, [-0.0085, P + 0.0075, 0.0115], ONE, NO, 6),
        sph(0.0028, RED, [0.013, P + 0.007, 0.008], ONE, NO, 6),
        cyl(0.009, 0.009, 0.045, '#f2e6d0', [0, P + 0.027, 0], NO, ONE, 12),
        sph(0.0028, '#f2e6d0', [0.0072, P + 0.044, 0.005], [1, 1.8, 1], NO, 6),
        cyl(0.0007, 0.0007, 0.004, INK, [0, P + 0.0515, 0], NO, ONE, 4),
        sph(0.0046, '#ffc14d', [0, P + 0.058, 0], [1, 1.7, 1], NO, 8),
        sph(0.0025, '#fff4c8', [0, P + 0.0565, 0.0018], [1, 1.4, 1], NO, 6),
      ]
    case 'snowman':
      return [
        sph(0.014, WHITE, [0, P + 0.013, 0]),
        sph(0.0105, WHITE, [0, P + 0.033, 0]),
        ...eyes(0.0042, P + 0.036, 0.0094, 0.0018),
        cone(0.0022, 0.009, ORANGE, [0, P + 0.033, 0.0138], [Math.PI / 2, 0, 0], ONE, 6),
        tor(0.0088, 0.0028, RED, [0, P + 0.025, 0], [Math.PI / 2, 0, 0]),
        blk(0.005, 0.012, 0.003, RED, [0.0065, P + 0.019, 0.0105], [0.3, 0, 0.15]),
        cyl(0.0105, 0.0105, 0.0018, '#2f2a35', [0, P + 0.0425, 0], NO, ONE, 10),
        cyl(0.0068, 0.0068, 0.01, '#2f2a35', [0, P + 0.048, 0], NO, ONE, 10),
        ...[0.016, 0.009].map((y) => sph(0.0015, INK, [0, P + y, 0.0137], ONE, NO, 4)),
      ]
    case 'oliebol':
      return [
        sph(0.0195, WHITE, [0, P + 0.0015, 0], [1, 0.12, 1], NO, 10),
        sph(0.015, '#c98a3c', [0, P + 0.0155, 0], [1, 0.92, 1], NO, 11),
        ...[
          [0.8, 0.0],
          [2.6, 0.2],
          [4.4, -0.1],
          [-0.3, 0.5],
        ].map(([a, up]) => sph(0.005, '#b8772e', onEgg(0.0135, 0.92, P + 0.0155, a, up), ONE, NO, 6)),
        ...[
          [-0.7, -0.15],
          [0.55, -0.35],
          [1.6, 0.1],
        ].map(([a, up]) => sph(0.002, '#4a2a2a', onEgg(0.0152, 0.92, P + 0.0155, a, up), ONE, NO, 4)),
        sph(0.0125, '#fffaf2', [0, P + 0.0235, 0], [1, 0.42, 1], NO, 10),
        ...eyes(0.0048, P + 0.017, 0.0142, 0.0019),
      ]
    case 'sparkler': {
      const rays = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i / 8) * Math.PI * 2)
      const at = P + 0.064
      return [
        sph(0.0075, WOOD, [0, P + 0.004, 0], [1, 0.6, 1], NO, 8),
        cyl(0.0012, 0.0012, 0.056, '#8a8f96', [0, P + 0.033, 0], NO, ONE, 4),
        sph(0.0042, '#fff4c8', [0, at, 0], ONE, NO, 8),
        ...rays.map((a) => cyl(0.0008, 0.0008, 0.014, '#ffd86a', [-Math.sin(a) * 0.0075, at + Math.cos(a) * 0.0075, 0], [0, 0, a], ONE, 3)),
        ...rays.map((a) => sph(0.0018, '#ffc14d', [-Math.sin(a) * 0.0155, at + Math.cos(a) * 0.0155, 0], ONE, NO, 4)),
      ]
    }
    // ---- her own things (T-0227 part 3): a starter set and things unlocked by reading ----
    case 'thing-plant':
      return [
        cyl(0.013, 0.01, 0.022, '#c9714a', [0, P + 0.011, 0]),
        cyl(0.0135, 0.0135, 0.003, '#b0603d', [0, P + 0.022, 0]),
        ...[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2
          return sph(0.0075, i % 2 ? GREEN : '#5f9152', [Math.sin(a) * 0.008, P + 0.034 + (i % 3) * 0.006, Math.cos(a) * 0.008], [0.7, 1.5, 0.7], [Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4], 7)
        }),
        sph(0.008, '#8cc070', [0, P + 0.046, 0], [0.8, 1.3, 0.8], NO, 7),
      ]
    case 'thing-candle':
      return [
        cyl(0.016, 0.016, 0.003, GOLD, [0, P + 0.0015, 0], NO, ONE, 12),
        cyl(0.0095, 0.0095, 0.04, CREAM, [0, P + 0.023, 0]),
        cyl(0.0008, 0.0008, 0.005, INK, [0, P + 0.0455, 0], NO, ONE, 4),
        sph(0.0035, '#ffcc55', [0, P + 0.051, 0], [1, 1.8, 1], NO, 7),
      ]
    case 'thing-bookends':
      return [
        blk(0.008, 0.042, 0.03, WOOD, [-0.016, P + 0.021, 0]),
        blk(0.008, 0.042, 0.03, WOOD, [0.016, P + 0.021, 0]),
        blk(0.007, 0.034, 0.024, '#5a7fb0', [-0.0075, P + 0.017, 0]),
        blk(0.006, 0.03, 0.024, '#c56b70', [-0.001, P + 0.015, 0]),
        blk(0.007, 0.036, 0.024, '#e0b45c', [0.006, P + 0.018, 0], [0, 0, -0.12]),
      ]
    case 'thing-photo':
      return [
        blk(0.038, 0.046, 0.005, GOLD, [0, P + 0.024, 0], [-0.15, 0, 0]),
        blk(0.03, 0.037, 0.002, '#bcd6ea', [0, P + 0.025, 0.0028], [-0.15, 0, 0], 0.4),
        sph(0.006, PINK, [0, P + 0.026, 0.004], [1, 1.2, 0.3], [-0.15, 0, 0], 7),
        blk(0.004, 0.034, 0.003, WOOD, [0, P + 0.017, -0.009], [0.45, 0, 0]),
      ]
    case 'thing-mug':
      return [
        cyl(0.0125, 0.0115, 0.03, '#7fa7c9', [0, P + 0.015, 0]),
        cyl(0.011, 0.011, 0.001, '#6b4530', [0, P + 0.0285, 0]),
        tor(0.0075, 0.0022, '#7fa7c9', [0.0135, P + 0.015, 0], [0, 0, Math.PI / 2], Math.PI),
        sph(0.0032, WHITE, [0, P + 0.018, 0.012], [1, 1, 0.4], NO, 6),
      ]
    case 'thing-lantern':
      return [
        blk(0.026, 0.004, 0.026, INK, [0, P + 0.002, 0]),
        blk(0.022, 0.034, 0.022, '#ffd98a', [0, P + 0.021, 0], NO, 0.4),
        ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => blk(0.003, 0.036, 0.003, INK, [sx * 0.011, P + 0.021, sz * 0.011]))),
        cone(0.017, 0.012, INK, [0, P + 0.044, 0], NO, ONE, 4),
        sph(0.003, INK, [0, P + 0.052, 0], ONE, NO, 5),
      ]
    case 'thing-teapot':
      return [
        sph(0.016, '#e8a0b4', [0, P + 0.018, 0], [1, 0.85, 1]),
        sph(0.0045, WHITE, [0, P + 0.033, 0], ONE, NO, 7),
        cyl(0.0022, 0.0038, 0.012, '#e8a0b4', [0.0175, P + 0.021, 0], [0, 0, -0.9], ONE, 7),
        tor(0.0055, 0.002, '#e8a0b4', [-0.0165, P + 0.019, 0], [0, 0, 0], Math.PI * 1.3),
        ...[-0.007, 0.007].map((x) => sph(0.0028, WHITE, [x, P + 0.02, 0.0155], [1, 1, 0.4], NO, 6)),
      ]
    case 'thing-fox':
      return [
        sph(0.013, ORANGE, [0, P + 0.014, 0], [1, 0.95, 0.9]),
        sph(0.011, ORANGE, [0, P + 0.035, 0.002]),
        cone(0.005, 0.01, ORANGE, [-0.007, P + 0.047, 0.001], [0, 0, 0.3], ONE, 6),
        cone(0.005, 0.01, ORANGE, [0.007, P + 0.047, 0.001], [0, 0, -0.3], ONE, 6),
        sph(0.0055, CREAM, [0, P + 0.032, 0.0095], [1, 0.8, 0.8], NO, 7),
        sph(0.0018, INK, [0, P + 0.033, 0.0145], ONE, NO, 5),
        ...eyes(0.0045, P + 0.038, 0.0098, 0.0017),
        sph(0.008, ORANGE, [0.012, P + 0.009, -0.012], [0.8, 0.6, 1.6], NO, 7),
        sph(0.004, CREAM, [0.014, P + 0.009, -0.021], ONE, NO, 6),
      ]
    case 'thing-starlamp':
      return [
        cyl(0.012, 0.014, 0.006, WOOD, [0, P + 0.003, 0], NO, ONE, 10),
        cyl(0.002, 0.002, 0.03, GOLD, [0, P + 0.021, 0], NO, ONE, 6),
        ...[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2
          return cone(0.0065, 0.013, '#ffe07a', [Math.sin(a) * 0.009, P + 0.048 + Math.cos(a) * 0.009, 0], [0, 0, -a], [1, 1, 0.5], 6)
        }),
        sph(0.009, '#fff0a8', [0, P + 0.048, 0], [1, 1, 0.55], NO, 8),
      ]
    case 'gift':
      return [
        blk(0.03, 0.024, 0.03, BLUE, [0, P + 0.012, 0], NO, 0.75),
        blk(0.006, 0.0246, 0.0306, '#f2d25e', [0, P + 0.012, 0], NO, 0.75),
        blk(0.0306, 0.0246, 0.006, '#f2d25e', [0, P + 0.012, 0], NO, 0.75),
        sph(0.0055, '#f2d25e', [-0.005, P + 0.027, 0], [1, 0.7, 0.6], NO, 8),
        sph(0.0055, '#f2d25e', [0.005, P + 0.027, 0], [1, 0.7, 0.6], NO, 8),
        sph(0.0025, '#e8b83e', [0, P + 0.027, 0.001], ONE, NO, 6),
      ]
  }
}

const made = new Map<TreasureKind, THREE.BufferGeometry>()

/** A treasure's felt-toy geometry, plinth and all, made once per kind and shared (never disposed). */
export function treasureGeometry(kind: TreasureKind): THREE.BufferGeometry {
  const known = made.get(kind)
  if (known) return known
  const g = mergeGeometries([...plinth(), ...modelOf(kind)])!
  g.computeBoundingBox()
  g.computeBoundingSphere()
  made.set(kind, g)
  return g
}

let feltPicked: THREE.MeshPhysicalMaterial | null = null

/**
 * The felt every treasure wears: the felt creatures' own shared felt (`feltMaterial` in
 * creatures/felt.ts), its colours in the vertices. Shared, never disposed. `picked`: the same felt
 * with a warm glow, for the one she has picked up in Arrange treasures.
 */
export function treasureFelt(picked = false): THREE.MeshPhysicalMaterial {
  const felt = feltMaterial()
  if (!picked) return felt
  if (!feltPicked) {
    feltPicked = felt.clone()
    feltPicked.emissive = new THREE.Color('#ffcf7a')
    feltPicked.emissiveIntensity = 0.35
    feltPicked.name = 'treasure:felt-picked'
  }
  return feltPicked
}
