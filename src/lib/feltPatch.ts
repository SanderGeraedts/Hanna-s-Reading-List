/**
 * Sewn-on felt patches and stitched yarn (T-0230, Hanna 17 Dec 2026): the shapes of the albums'
 * stickers and the month stamps, and the dashed thread on a challenge ring's yarn. Pictures only.
 */

export type PatchShape = 'circle' | 'star' | 'heart' | 'scallop' | 'square'

/** The muted, cosy felt colours (the Valley's palette): sage, oat, dusty rose, slate, mustard. */
export const FELT = {
  sage: '#a7bb9c',
  oat: '#e2d5bd',
  rose: '#d9aaa6',
  slate: '#9fb1c4',
  mustard: '#d8b96a',
} as const
export type FeltColour = keyof typeof FELT
export const FELT_ORDER: readonly FeltColour[] = ['sage', 'rose', 'slate', 'mustard', 'oat']

/** The radius of a shape at angle `t` (radians, 0 = up), as a share of its full size. */
function radius(shape: PatchShape, t: number): number {
  switch (shape) {
    case 'circle':
      return 1
    case 'scallop':
      return 0.9 + 0.1 * Math.cos(8 * t)
    case 'square': {
      // a squircle: a cushion-shaped square with soft corners
      const c = Math.abs(Math.cos(t))
      const s = Math.abs(Math.sin(t))
      return 0.86 / Math.pow(c ** 4 + s ** 4, 1 / 4)
    }
    case 'star': {
      // five points, slightly rounded between them
      const k = (Math.cos(5 * t) + 1) / 2
      return 0.55 + 0.45 * k ** 1.6
    }
    case 'heart':
      return 1
  }
}

/**
 * The outline of a patch in a 40 × 40 box around (20, 20), as an SVG path; `scale` 1 fills most
 * of the box, a smaller scale gives the line its stitches run along, a little inside the edge.
 */
export function patchPath(shape: PatchShape, scale = 1): string {
  const size = 17 * scale
  const points: [number, number][] = []
  if (shape === 'heart') {
    for (let i = 0; i < 48; i++) {
      const t = (i / 48) * 2 * Math.PI
      const x = 16 * Math.sin(t) ** 3
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
      points.push([20 + (x / 17) * size, 21.5 - (y / 17) * size])
    }
  } else {
    const n = shape === 'star' ? 60 : 48
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 2 * Math.PI
      const r = radius(shape, t) * size
      points.push([20 + r * Math.sin(t), 20 - r * Math.cos(t)])
    }
  }
  return `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`
}

/**
 * A running stitch along the first `length` of a circle `total` long: stitches `dash` long with
 * `gap` between them, then nothing for the rest of the way round. For the dashed thread on the
 * filled part of a challenge ring's yarn.
 */
export function threadDashes(length: number, total: number, dash = 2.2, gap = 2.2): string {
  const parts: string[] = []
  let at = 0
  while (at + dash <= length) {
    parts.push(dash.toFixed(2), gap.toFixed(2))
    at += dash + gap
  }
  if (parts.length === 0) return `0 ${total.toFixed(2)}`
  // the last gap runs on round the rest of the circle
  parts[parts.length - 1] = (gap + Math.max(0, total - at)).toFixed(2)
  return parts.join(' ')
}
