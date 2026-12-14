import * as THREE from 'three'
import type { Season } from '#/lib/garden/seasons'
import type { Globe } from '#/lib/snowGlobes'
import { FILL_COLOURS, GROUND_COLOUR, hash01, particleCount, piecePlaces, restingParticles } from '#/lib/globeArt'
import type { Piece, V3 } from '../ChristmasRoom'

/**
 * The 3D snow globe (T-0222), as low-poly pieces painted with vertex colours for `paint()`: one
 * list that is lit (base, scene, pieces, lying fill), one for the glass and one that glows by its
 * colour alone (fireflies, candle flames, fairy lights). Measured in a unit globe: the ball's
 * radius is 1, the base's bottom at 0; `at` and `k` place and size it.
 */

export type Detail = 'shelf' | 'room' | 'tiny' | 'stub'

export interface GlobeParts {
  solid: Piece[]
  glass: Piece[]
  glow: Piece[]
}

/** The ball's middle above the base's bottom, in ball radii. */
export const BALL_Y = 1.25
/** The globe's whole height, in ball radii. */
export const GLOBE_HEIGHT = BALL_Y + 1

const SEG: Record<Detail, { base: number; ball: [number, number]; small: boolean; particles: number }> = {
  shelf: { base: 12, ball: [16, 10], small: true, particles: 24 },
  room: { base: 10, ball: [10, 7], small: true, particles: 10 },
  tiny: { base: 8, ball: [8, 6], small: false, particles: 6 },
  // far shelves of a very full room: base, ground and glass only
  stub: { base: 8, ball: [8, 6], small: false, particles: 0 },
}

const WOOD = '#b07a4a'
const WOOD_DARK = '#8a5a3c'

function mainScene(season: Season, add: (g: THREE.BufferGeometry, c: string, p: V3, s?: V3, r?: V3) => void, y: number) {
  if (season === 'winter') {
    add(new THREE.BoxGeometry(0.34, 0.24, 0.26), '#c98b5a', [-0.18, y + 0.12, -0.05])
    add(new THREE.ConeGeometry(0.27, 0.2, 4), '#ffffff', [-0.18, y + 0.34, -0.05], undefined, [0, Math.PI / 4, 0])
    add(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 8), '#bfe0f2', [0.28, y + 0.006, 0.18])
    add(new THREE.ConeGeometry(0.05, 0.14, 5), '#c0392b', [0.28, y + 0.08, 0.18])
    add(new THREE.IcosahedronGeometry(0.035, 0), '#f2d3b8', [0.28, y + 0.18, 0.18])
  } else if (season === 'spring') {
    add(new THREE.CylinderGeometry(0.5, 0.55, 0.05, 8), '#86c06a', [0, y + 0.025, 0])
    for (const [x, z] of [[-0.25, 0.05], [0.02, -0.1], [0.26, 0.12]] as const) {
      add(new THREE.IcosahedronGeometry(0.09, 0), '#fffaf0', [x, y + 0.13, z], [1.3, 0.9, 1])
      add(new THREE.IcosahedronGeometry(0.04, 0), '#3b3030', [x + 0.11, y + 0.16, z])
    }
  } else if (season === 'summer') {
    add(new THREE.CylinderGeometry(0.5, 0.55, 0.04, 8), '#f2e2b0', [0, y + 0.02, 0])
    add(new THREE.BoxGeometry(0.34, 0.3, 0.26), '#fffaf0', [0, y + 0.19, -0.08])
    add(new THREE.BoxGeometry(0.36, 0.06, 0.27), '#6fa8dc', [0, y + 0.15, -0.08])
    add(new THREE.ConeGeometry(0.28, 0.16, 4), '#e86a6a', [0, y + 0.42, -0.08], undefined, [0, Math.PI / 4, 0])
  } else {
    add(new THREE.CylinderGeometry(0.5, 0.55, 0.04, 8), '#8a6a3a', [0, y + 0.02, 0])
    for (const [x, z, r] of [[-0.24, 0.02, 0.11], [0.02, -0.12, 0.13], [0.24, 0.1, 0.09], [0.05, 0.2, 0.07]] as const) {
      add(new THREE.IcosahedronGeometry(r, 0), '#f28c28', [x, y + r * 0.75, z], [1.25, 0.85, 1.25])
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 4), '#5f8a45', [x, y + r * 1.5, z])
    }
  }
}

/** A globe's pieces, placed at `at` (the base's bottom middle) and sized so the ball's radius is `k`. */
export function globeParts(g: Globe, at: V3, k: number, detail: Detail, opts: { fill?: boolean } = {}): GlobeParts {
  const out: GlobeParts = { solid: [], glass: [], glow: [] }
  const seg = SEG[detail]
  const put = (list: Piece[]) => (geometry: THREE.BufferGeometry, color: string, p: V3, s: V3 = [1, 1, 1], r: V3 = [0, 0, 0]) =>
    list.push({ geometry, color, position: [at[0] + p[0] * k, at[1] + p[1] * k, at[2] + p[2] * k], scale: [s[0] * k, s[1] * k, s[2] * k], rotation: r })
  const add = put(out.solid)
  // the wooden base
  add(new THREE.CylinderGeometry(0.95, 1.05, 0.4, seg.base), WOOD, [0, 0.2, 0])
  if (detail !== 'stub') add(new THREE.CylinderGeometry(1.08, 1.1, 0.06, seg.base), WOOD_DARK, [0, 0.03, 0])
  // the ground inside the ball
  const gy = 0.55
  const snow = g.season === 'winter' ? g.fill : 0
  add(new THREE.CylinderGeometry(0.82, 0.82, 0.06, seg.base), snow > 0.4 ? '#f4f8fc' : GROUND_COLOUR[g.season], [0, gy, 0])
  const top = gy + 0.03
  if (snow > 0) add(new THREE.CylinderGeometry(0.8, 0.82, 0.02 + 0.05 * snow, seg.base), '#ffffff', [0, top + 0.01 + 0.025 * snow, 0])
  const floor = top + 0.025 * snow
  if (detail !== 'stub') mainScene(g.season, add, floor)
  // the pieces
  for (const p of detail === 'stub' ? [] : piecePlaces(g)) {
    const x = p.x * 0.66
    const z = p.d * 0.62
    if (p.size === 'small') {
      if (!seg.small) continue
      add(new THREE.ConeGeometry(0.045, 0.1, 3), p.colour, [x, floor + 0.05, z], undefined, [0, hash01(x, z) * 3, 0])
    } else if (p.size === 'medium') {
      add(new THREE.BoxGeometry(0.16, 0.08, 0.07), p.colour, [x, floor + 0.04, z], undefined, [0, x > 0 ? -0.5 : 0.5, 0])
    } else {
      add(new THREE.BoxGeometry(0.2, 0.36, 0.06), '#c9a27a', [x, floor + 0.18, z], undefined, [0, -x * 0.8, 0])
      put(out.glow)(new THREE.BoxGeometry(0.11, 0.11, 0.02), '#ffe8a8', [x + 0.0, floor + 0.25, z + 0.035], undefined, [0, -x * 0.8, 0])
    }
  }
  // the fill at rest: lying and a still scatter in the water (fireflies glow)
  if (opts.fill !== false) {
    const ps = restingParticles(particleCount(g.fill, seg.particles), g.season)
    const cols = FILL_COLOURS[g.season]
    ps.forEach((q, i) => {
      const y = BALL_Y + q.y
      const z = (hash01(i, 9) - 0.5) * 0.9
      const list = g.season === 'summer' ? out.glow : out.solid
      put(list)(new THREE.TetrahedronGeometry(0.04, 0), cols[i % cols.length], [q.x * 0.9, Math.max(y, floor + 0.02), z])
    })
  }
  // the glass ball
  put(out.glass)(new THREE.SphereGeometry(1, seg.ball[0], seg.ball[1]), '#ffffff', [0, BALL_Y, 0])
  return out
}

/** Triangles in a painted (non-indexed) geometry, or 0. */
export const trianglesOf = (g: THREE.BufferGeometry | null) => (g ? (g.index ? g.index.count : g.getAttribute('position').count) / 3 : 0)
