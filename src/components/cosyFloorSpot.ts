import { SHELF } from '#/lib/shelfLayout'
import { cosyLayout } from './CosyFloor'
import type { CosyLayout, Keep } from './CosyFloor'
import { BUILT_IN_PROPS, DESK_PROPS, basketHome } from './dog/DogInRoom'
import type { BasketProps } from './dog/DogInRoom'
import { plantSpot } from './RoomExtras'
import { buildToys } from './dog/dogProps'
import { TREE_REACH, treeSpot } from './ChristmasRoom'
import { SUITCASE, suitcaseSpot } from './HolidaySuitcase'

/**
 * Her toys at their fullest (five found and the envelope) by their real outline on the floor
 * (T-0239 review): every triangle of the toys sampled at least every centimetre, and one small
 * circle per 1 cm cell it touches, so a toy reads at most 7 mm bigger than it is.
 */
export const TOY_CELL = 0.01
const toyCells = new Map<BasketProps, Keep[]>()
export function toysKeep(props: BasketProps = DESK_PROPS): Keep[] {
  const known = toyCells.get(props)
  if (known) return known
  const mesh = buildToys('low', 3, { found: ['a', 'b', 'c', 'd', 'e'], envelope: true, envelopeAt: props.envelope })
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
  const p = g.attributes.position
  const cells = new Map<string, Keep>()
  const C = TOY_CELL
  const add = (x: number, z: number) => {
    const cx = (Math.floor(x / C) + 0.5) * C
    const cz = (Math.floor(z / C) + 0.5) * C
    cells.set(`${cx.toFixed(3)},${cz.toFixed(3)}`, { x: cx, z: cz, r: (C * Math.SQRT2) / 2 })
  }
  for (let t = 0; t + 2 < p.count; t += 3) {
    const [ax, az, bx, bz, cx, cz] = [p.getX(t), p.getZ(t), p.getX(t + 1), p.getZ(t + 1), p.getX(t + 2), p.getZ(t + 2)]
    const n = Math.max(1, Math.ceil(Math.max(Math.hypot(bx - ax, bz - az), Math.hypot(cx - ax, cz - az), Math.hypot(cx - bx, cz - bz)) / (C / 2)))
    for (let i = 0; i <= n; i++)
      for (let j = 0; i + j <= n; j++) {
        const u = i / n
        const v = j / n
        add(ax + (bx - ax) * u + (cx - ax) * v, az + (bz - az) * u + (cz - az) * v)
      }
  }
  if (g !== mesh.geometry) g.dispose()
  mesh.geometry.dispose()
  const list = [...cells.values()]
  toyCells.set(props, list)
  return list
}

/**
 * What the cosy floor keeps clear of on a computer (T-0239 Design §3), as circles on the floor:
 * her dog's bowl, toys and ball, the season's piece, the Christmas tree, the lemon tree on the
 * floor and the holiday suitcase. All of them at once, whether they show today or not, so the
 * cluster lies in the same place every day. The basket, lamp, bedtime tray and pillow stand
 * further left, beside the case. cosyFloor.test.ts checks the real shapes against it.
 */
export function cosyKeep(caseWidth: number, caseHeight = 2, builtIn = false): Keep[] {
  const side = caseWidth / 2
  const front = SHELF.depth / 2
  const [hx, , hz] = basketHome(side, front, builtIn)
  const at = builtIn ? BUILT_IN_PROPS : DESK_PROPS
  const plant = plantSpot(caseWidth, { fireplace: false, dartsCorner: false, dayRoom: false, builtIn }).at
  const season = { x: side - 0.16, z: front + 0.3 }
  const tree = treeSpot(caseWidth, caseHeight, false, builtIn)
  const suitcase = suitcaseSpot(caseWidth, front)
  return [
    { x: hx + at.bowl[0], z: hz + at.bowl[1], r: 0.08 },
    ...toysKeep(at).map((k) => ({ ...k, x: hx + at.toys[0] + k.x, z: hz + at.toys[1] + k.z })),
    { x: hx + at.ball[0], z: hz + at.ball[1], r: 0.05 },
    // the season's pieces: the pumpkins (the widest), the tree, the flower pots
    { x: season.x - 0.16, z: season.z, r: 0.09 },
    { x: season.x, z: season.z + 0.03, r: 0.11 },
    { x: season.x + 0.16, z: season.z + 0.06, r: 0.06 },
    { x: season.x - 0.14, z: season.z + 0.02, r: 0.06 },
    { x: tree.x, z: tree.z, r: TREE_REACH * tree.k },
    { x: plant[0], z: plant[2], r: 0.17 },
    { x: suitcase.x, z: suitcase.z, r: Math.hypot(SUITCASE.w, SUITCASE.d) / 2 },
  ]
}

/** Where the cosy floor lies on a computer, for this case (cosyLayout). */
export function cosyFloorLayout(caseWidth: number, builtIn = false): CosyLayout {
  const side = caseWidth / 2
  const [hx] = basketHome(side, SHELF.depth / 2, builtIn)
  return cosyLayout(cosyKeep(caseWidth, 2, builtIn), hx + (builtIn ? BUILT_IN_PROPS : DESK_PROPS).bowl[0])
}
